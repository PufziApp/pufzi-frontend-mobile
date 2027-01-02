import { useQuery } from '@tanstack/react-query'
import { View } from 'react-native'
import { Text, Button, Icon, ActivityIndicator, useTheme } from 'react-native-paper'
import { useTranslation } from 'react-i18next'
import { api } from '../../../api/api'

type Booking = {
  id: string
  salonName: string
  status: number
  startAtUtc: string
  endAtUtc: string
  totalPrice: number | null
  hasPriceOnRequest: boolean
}
type Page = { items: Booking[]; totalPages: number }

async function upcoming(signal: AbortSignal) {
  const dateFrom = new Date().toISOString().slice(0, 10)
  const items: Booking[] = []
  let page = 1
  while (true) {
    const { data } = await api.get<Page>('/bookings/my', {
      params: { page, pageSize: 100, dateFrom, sortDirection: 1 },
      signal,
    })
    items.push(
      ...data.items.filter(b => [1, 2].includes(b.status) && Date.parse(b.startAtUtc) > Date.now()),
    )
    if (page >= data.totalPages) return items
    page++
  }
}

export function Bookings({ preview }: { preview?: () => void }) {
  const { colors } = useTheme()
  const { t, i18n } = useTranslation('Home')
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['home', 'bookings'],
    queryFn: ({ signal }) => upcoming(signal),
    gcTime: 0,
    retry: 1,
    refetchInterval: 60000,
  })
  if (preview && !data?.length && !isError) return null
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text
          style={{ flex: 1, fontWeight: '800' }}
          variant={preview ? 'titleMedium' : 'headlineSmall'}
        >
          {t(preview ? 'upNext' : 'bookings')}
        </Text>
        {preview && (
          <Button compact onPress={preview}>
            {t('all')} →
          </Button>
        )}
      </View>
      {isPending && <ActivityIndicator />}
      {isError && <Button onPress={() => refetch()}>{t('retry')}</Button>}
      {data?.length === 0 && <Text>{t('noBookings')}</Text>}
      {data?.slice(0, preview ? 1 : undefined).map(b => {
        const start = new Date(b.startAtUtc)
        const time = (date: Date) =>
          date.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })
        return (
          <View
            key={b.id}
            style={{ padding: 16, backgroundColor: colors.surface, borderRadius: 24, gap: 12 }}
          >
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <View
                style={{ padding: 10, borderRadius: 16, backgroundColor: colors.primaryContainer }}
              >
                <Icon source="calendar-clock-outline" color={colors.primary} size={26} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="titleMedium" style={{ fontWeight: '800' }}>
                  {b.salonName}
                </Text>
                <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
                  {t(b.status === 1 ? 'pending' : 'confirmed')}
                </Text>
              </View>
              {!b.hasPriceOnRequest && b.totalPrice != null && (
                <Text variant="labelLarge">{b.totalPrice.toLocaleString(i18n.language)} RON</Text>
              )}
            </View>
            <Text variant="labelLarge">
              {start.toLocaleDateString(i18n.language, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              · {time(start)} – {time(new Date(b.endAtUtc))}
            </Text>
          </View>
        )
      })}
    </View>
  )
}
