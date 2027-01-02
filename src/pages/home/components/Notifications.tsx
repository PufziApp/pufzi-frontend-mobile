import { useEffect, useState } from 'react'
import { AppState, Modal, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ActivityIndicator, Badge, Button, IconButton, Text, useTheme } from 'react-native-paper'
import { useTranslation } from 'react-i18next'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HubConnectionBuilder, HttpTransportType, LogLevel } from '@microsoft/signalr'
import { api } from '../../../api/api'
import { authSessionManager } from '../../../services/auth/authSessionManager'

type Notice = { id: string; title: string; message: string; createdAt: string; isRead: boolean }
type Page = { items: Notice[]; totalCount: number; page: number; pageSize: number }
export function Notifications() {
  const { colors } = useTheme()
  const { t, i18n } = useTranslation('Home')
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const language = i18n.language.split('-')[0]
  const count = useQuery({
    queryKey: ['home', 'notifications', 'count'],
    queryFn: async ({ signal }) =>
      (await api.get<{ count: number }>('/notifications/unread-count', { signal })).data.count,
    gcTime: 0,
    refetchInterval: 60000,
    retry: 1,
  })
  const inbox = useInfiniteQuery({
    queryKey: ['home', 'notifications', language],
    enabled: open,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) =>
      (await api.get<Page>('/notifications', { params: { page: pageParam, language }, signal }))
        .data,
    getNextPageParam: p => (p.page * p.pageSize < p.totalCount ? p.page + 1 : undefined),
    gcTime: 0,
    retry: 1,
  })
  const read = useMutation({
    mutationFn: (id: string) => api.put('/notifications/' + id + '/read'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['home', 'notifications'] }),
  })
  useEffect(() => {
    const refresh = () => {
      client.invalidateQueries({ queryKey: ['home', 'notifications'] })
      client.invalidateQueries({ queryKey: ['home', 'bookings'] })
    }
    const connection = new HubConnectionBuilder()
      .withUrl(api.defaults.baseURL!.replace(/\/api$/, '') + '/hubs/notifications', {
        accessTokenFactory: () => authSessionManager.getAccessToken() ?? '',
        transport: HttpTransportType.WebSockets,
        skipNegotiation: true,
      })
      .configureLogging(LogLevel.None)
      .withAutomaticReconnect()
      .build()
    connection.on('NotificationReceived', refresh)
    connection.on('UnreadCountChanged', refresh)
    connection.onreconnected(refresh)
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    const retry = () => {
      if (!disposed) {
        clearTimeout(timer)
        timer = setTimeout(connect, 30000)
      }
    }
    function connect() {
      if (!disposed) connection.start().then(refresh).catch(retry)
    }
    connection.onclose(retry)
    connect()
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') refresh()
    })
    return () => {
      disposed = true
      clearTimeout(timer)
      listener.remove()
      connection.stop()
    }
  }, [client])
  return (
    <View>
      <IconButton
        icon="bell-outline"
        size={23}
        accessibilityLabel={t('notifications') + ' ' + (count.data ?? '')}
        onPress={() => setOpen(true)}
        style={{ margin: 0, marginRight: 6 }}
      />
      {!!count.data && (
        <View pointerEvents="none" style={{ position: 'absolute', right: 4, top: 0 }}>
          <Badge style={{ backgroundColor: colors.primary, color: colors.surface }}>
            {count.data > 99 ? '99+' : count.data}
          </Badge>
        </View>
      )}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: colors.background, paddingHorizontal: 18 }}
        >
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text variant="headlineSmall" style={{ fontWeight: '800' }}>
              {t('notifications')}
            </Text>
            <IconButton
              icon="close"
              accessibilityLabel={t('close')}
              onPress={() => setOpen(false)}
            />
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingVertical: 14 }}>
            {inbox.isPending && <ActivityIndicator />}
            {inbox.isError && <Button onPress={() => inbox.refetch()}>{t('retry')}</Button>}
            {inbox.data?.pages[0].totalCount === 0 && <Text>{t('noNotifications')}</Text>}
            {inbox.data?.pages
              .flatMap(p => p.items)
              .map(n => (
                <View
                  key={n.id}
                  style={{
                    padding: 16,
                    borderRadius: 20,
                    gap: 6,
                    backgroundColor: n.isRead ? colors.surface : colors.primaryContainer,
                  }}
                >
                  <Text variant="titleMedium" style={{ fontWeight: '700' }}>
                    {n.title}
                  </Text>
                  <Text>{n.message}</Text>
                  <Text variant="bodySmall">{new Date(n.createdAt).toLocaleString(language)}</Text>
                  {!n.isRead && (
                    <Button disabled={read.isPending} onPress={() => read.mutate(n.id)}>
                      {read.isError && read.variables === n.id ? t('retry') : t('read')}
                    </Button>
                  )}
                </View>
              ))}
            {inbox.hasNextPage && (
              <Button loading={inbox.isFetchingNextPage} onPress={() => inbox.fetchNextPage()}>
                {t('more')}
              </Button>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  )
}
