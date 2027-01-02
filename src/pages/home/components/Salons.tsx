import { useEffect, useState } from 'react'
import { Image, Modal, Platform, Pressable, ScrollView, View } from 'react-native'
import {
  ActivityIndicator,
  Button,
  Icon,
  IconButton,
  Searchbar,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '../../../api/api'

type Salon = {
  id: string
  name: string
  city: string | null
  county: string | null
  coverImageUrl: string | null
  logoUrl: string | null
  description: string | null
}
type Page = { items: Salon[]; totalPages: number }
type Details = Salon & {
  addressLine: string | null
  phoneNumber: string | null
  contactEmail: string | null
}

function Rating({ id }: { id: string }) {
  const { t, i18n } = useTranslation('Home')
  const { data } = useQuery({
    queryKey: ['rating', id],
    queryFn: async ({ signal }) =>
      (
        await api.get<{ totalReviews: number; averageRating: number }>(
          '/reviews/business/' + id + '/summary',
          { signal },
        )
      ).data,
    staleTime: 300000,
    retry: 1,
  })
  if (!data) return null
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon source={data.totalReviews ? 'star' : 'star-outline'} color="white" size={16} />
      <Text variant="labelMedium" style={{ color: 'white' }}>
        {data.totalReviews
          ? data.averageRating.toLocaleString(i18n.language, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 2,
            }) +
            ' (' +
            data.totalReviews +
            ')'
          : t('noReviews')}
      </Text>
    </View>
  )
}
function Cover({ salon }: { salon: Salon }) {
  const { colors } = useTheme()
  const [failed, setFailed] = useState(false)
  const url = salon.coverImageUrl || salon.logoUrl
  const uri =
    Platform.OS === 'android' ? url?.replace(/^http:\/\/localhost:/, 'http://10.0.2.2:') : url
  return (
    <Image
      style={{ width: '100%', height: 196, backgroundColor: colors.primaryContainer }}
      resizeMode={uri && !failed && salon.coverImageUrl ? 'cover' : 'contain'}
      source={uri && !failed ? { uri } : require('../../../assets/onboarding/salon.png')}
      onError={() => setFailed(true)}
    />
  )
}

function Profile({ salon, close }: { salon: Salon; close: () => void }) {
  const { colors } = useTheme()
  const { t } = useTranslation('Home')
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['salon', salon.id],
    queryFn: async ({ signal }) => (await api.get<Details>('/salons/' + salon.id, { signal })).data,
  })
  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.backdrop }}>
        <Pressable accessibilityLabel={t('close')} onPress={close} style={{ flex: 1 }} />
        <ScrollView
          style={{
            maxHeight: '85%',
            flexGrow: 0,
            backgroundColor: colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
          }}
          contentContainerStyle={{ paddingBottom: 42 }}
        >
          <Cover salon={salon} />
          <IconButton
            icon="close"
            accessibilityLabel={t('close')}
            containerColor={colors.surface}
            onPress={close}
            style={{ position: 'absolute', top: 6, right: 8 }}
          />
          <View style={{ padding: 22, gap: 12 }}>
            <Text variant="headlineSmall" style={{ fontWeight: '800' }}>
              {salon.name}
            </Text>
            <Text selectable>
              {[data?.addressLine, salon.city, salon.county].filter(Boolean).join(', ')}
            </Text>
            {!!salon.description && <Text>{salon.description}</Text>}
            {isPending && <ActivityIndicator />}
            {isError && <Button onPress={() => refetch()}>{t('retry')}</Button>}
            {[data?.phoneNumber, data?.contactEmail].map((value, i) =>
              value ? (
                <View key={value} style={{ flexDirection: 'row', gap: 10 }}>
                  <Icon
                    source={i ? 'email-outline' : 'phone-outline'}
                    color={colors.primary}
                    size={20}
                  />
                  <Text selectable style={{ flex: 1 }}>
                    {value}
                  </Text>
                </View>
              ) : null,
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  )
}

export function Salons({ openSearch }: { openSearch?: () => void }) {
  const { colors } = useTheme()
  const { t } = useTranslation('Home')
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [filters, setFilters] = useState({ search: '', city: '', page: 1 })
  const [selected, select] = useState<Salon>()
  useEffect(() => {
    const timer = setTimeout(
      () => setFilters({ search: name.trim(), city: city.trim(), page: 1 }),
      350,
    )
    return () => clearTimeout(timer)
  }, [name, city])
  const pageSize = openSearch ? 5 : 12
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['salons', filters, pageSize],
    queryFn: async ({ signal }) =>
      (await api.get<Page>('/salons', { params: { ...filters, pageSize }, signal })).data,
    retry: 1,
  })
  const horizontal = !!openSearch && (data?.items.length ?? 0) > 1
  const Container = horizontal ? ScrollView : View
  return (
    <View style={{ gap: 12 }}>
      {openSearch ? (
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text variant="titleLarge" style={{ fontWeight: '800', flex: 1 }}>
            {t('salons')}
          </Text>
          <Button compact onPress={openSearch}>
            {t('all')} →
          </Button>
        </View>
      ) : (
        <>
          <Searchbar
            placeholder={t('salonName')}
            value={name}
            onChangeText={setName}
            style={{ backgroundColor: colors.surface }}
          />
          <TextInput
            mode="outlined"
            label={t('city')}
            left={<TextInput.Icon icon="map-marker-outline" />}
            value={city}
            onChangeText={setCity}
            outlineStyle={{ borderRadius: 18 }}
          />
        </>
      )}
      {isPending && <ActivityIndicator />}
      {isError && (
        <Button onPress={() => refetch()}>
          {t('salonError')} · {t('retry')}
        </Button>
      )}
      {data && !data.items.length && <Text>{t('noSalons')}</Text>}
      <Container
        horizontal={horizontal}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 14 }}
        style={{ gap: 14 }}
      >
        {data?.items.map(s => (
          <Pressable
            accessibilityRole="button"
            key={s.id}
            onPress={() => select(s)}
            style={({ pressed }) => ({
              width: horizontal ? 286 : undefined,
              borderRadius: 24,
              overflow: 'hidden',
              backgroundColor: colors.surface,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Cover salon={s} />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                padding: 17,
                paddingTop: 52,
                backgroundImage: 'linear-gradient(180deg, transparent, rgba(16,19,15,0.84) 85%)',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <View style={{ flex: 1, gap: 5 }}>
                <Text
                  variant="titleLarge"
                  numberOfLines={2}
                  style={{ fontWeight: '800', color: 'white', letterSpacing: -0.55 }}
                >
                  {s.name}
                </Text>
                {!!s.city && (
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <Icon source="map-marker-outline" size={17} color="white" />
                    <Text variant="bodySmall" style={{ color: 'white' }}>
                      {[s.city, s.county].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                )}
                <Rating id={s.id} />
              </View>
              <View
                style={{
                  padding: 9,
                  borderRadius: 24,
                  backgroundColor: '#FFFFFF36',
                  borderColor: '#FFFFFF94',
                  borderWidth: 1,
                }}
              >
                <Icon source="arrow-top-right" size={20} color="white" />
              </View>
            </View>
          </Pressable>
        ))}
      </Container>
      {!openSearch && data && data.totalPages > 1 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <IconButton
            accessibilityLabel={t('prev')}
            icon="chevron-left"
            disabled={filters.page === 1}
            onPress={() => setFilters({ ...filters, page: filters.page - 1 })}
          />
          <Text>
            {filters.page} / {data.totalPages}
          </Text>
          <IconButton
            accessibilityLabel={t('next')}
            icon="chevron-right"
            disabled={filters.page >= data.totalPages}
            onPress={() => setFilters({ ...filters, page: filters.page + 1 })}
          />
        </View>
      )}
      {selected && <Profile salon={selected} close={() => select(undefined)} />}
    </View>
  )
}
