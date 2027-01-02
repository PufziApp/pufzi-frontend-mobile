import { Bookings } from './Bookings'
import { PetCards } from './PetCards'
import { Salons } from './Salons'

import { useQueryClient } from '@tanstack/react-query'
import { Image, Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { ActivityIndicator, Button, Icon, Text, useTheme } from 'react-native-paper'
import { useTranslation } from 'react-i18next'
import { useHomePets } from '../hooks/useHomePets'
export const HomeOverview = ({
  openSearch,
  openPets,
  openBookings,
}: {
  openSearch?: () => void
  openPets?: () => void
  openBookings?: () => void
}) => {
  const client = useQueryClient()
  const { colors } = useTheme()
  const { t } = useTranslation('Home')
  const {
    data,
    isPending,
    isError,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useHomePets()
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['salons'] })
    client.invalidateQueries({ queryKey: ['home', 'bookings'] })
    refetch()
  }
  return (
    <ScrollView
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refresh} tintColor={colors.primary} />
      }
      contentContainerStyle={{ padding: 20, gap: 14 }}
    >
      {openSearch && (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={openSearch}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 30,
              padding: 7,
              paddingLeft: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              borderWidth: 1,
              borderColor: colors.outline,
            }}
          >
            <Icon source="magnify" color={colors.primary} size={23} />
            <Text style={{ flex: 1, color: colors.onSurfaceVariant }}>{t('discover')}</Text>
            <View
              style={{ padding: 9, borderRadius: 24, backgroundColor: colors.primaryContainer }}
            >
              <Icon source="tune-variant" size={19} color={colors.onSurface} />
            </View>
          </Pressable>
          <Bookings preview={openBookings} />
          <View
            style={{
              backgroundColor: colors.primaryContainer,
              borderRadius: 28,
              backgroundImage:
                'linear-gradient(120deg, ' +
                colors.primaryContainer +
                ' 35%, ' +
                colors.primary +
                '88 100%)',
              overflow: 'hidden',
              justifyContent: 'center',
              minHeight: 158,
            }}
          >
            <View
              style={{
                position: 'absolute',
                right: -36,
                top: -22,
                width: 210,
                height: 210,
                borderRadius: 110,
                borderWidth: 1,
                borderColor: colors.surface + '77',
                backgroundColor: colors.surface + '2B',
              }}
            />
            <View style={{ position: 'absolute', right: 14, top: 14 }}>
              <Icon source="star-four-points" size={22} color={colors.surface} />
            </View>
            <Image
              resizeMode="contain"
              source={require('../../../assets/onboarding/grooming.png')}
              style={{ position: 'absolute', right: 0, width: '49%', height: '100%' }}
            />
            <View
              style={{
                width: '56%',
                paddingLeft: 18,
                paddingVertical: 18,
                gap: 12,
                alignItems: 'flex-start',
              }}
            >
              <Text
                variant="headlineSmall"
                style={{ fontWeight: '900', letterSpacing: -0.8, color: colors.onSurface }}
              >
                {data?.pages[0].totalCount === 1 && data.pages[0].items[0]
                  ? t('personal', { name: data.pages[0].items[0].name })
                  : t('hero')}
              </Text>
              <Button
                mode="contained"
                icon="arrow-right"
                contentStyle={{ flexDirection: 'row-reverse' }}
                compact
                onPress={openSearch}
              >
                {t('browse')}
              </Button>
            </View>
          </View>
          <Salons openSearch={openSearch} />
        </>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text variant="titleLarge" style={{ fontWeight: '800' }}>
          {t('pets')}
        </Text>
        {data && (
          <Text
            variant="labelLarge"
            style={{
              backgroundColor: colors.primaryContainer,
              borderRadius: 16,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            {data.pages[0].totalCount}
          </Text>
        )}
        {openPets && (
          <Button compact style={{ marginLeft: 'auto' }} onPress={openPets}>
            {t('all')} →
          </Button>
        )}
      </View>
      {isPending && <ActivityIndicator />}
      {isError && (
        <View accessibilityLiveRegion="polite">
          <Text>{t('error')}</Text>
          <Button onPress={refresh}>{t('retry')}</Button>
        </View>
      )}
      {data?.pages[0].totalCount === 0 && <Text>{t('empty')}</Text>}
      {data && (
        <PetCards
          preview={!!openPets}
          pets={openPets ? data.pages[0].items.slice(0, 5) : data.pages.flatMap(p => p.items)}
        />
      )}
      {!openPets && hasNextPage && (
        <Button loading={isFetchingNextPage} onPress={() => fetchNextPage()}>
          {t('more')}
        </Button>
      )}
    </ScrollView>
  )
}
