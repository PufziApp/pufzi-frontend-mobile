import { useState } from 'react'
import { Image, Platform, ScrollView, View } from 'react-native'
import { Text, Icon, useTheme } from 'react-native-paper'
import { useTranslation } from 'react-i18next'
import type { PetPage } from '../types/homeTypes'
type Pet = PetPage['items'][number]
function PetCard({ pet, compact }: { pet: Pet; compact: boolean }) {
  const { colors } = useTheme()
  const { t, i18n } = useTranslation('Home')
  const [failed, setFailed] = useState(false)
  const url = pet.profileImageUrl || pet.images?.[0]?.url
  const uri =
    Platform.OS === 'android' ? url?.replace(/^http:\/\/localhost:/, 'http://10.0.2.2:') : url
  const breed = pet.animalBreedCode?.replace(/[_-]/g, ' ').toLowerCase()
  return (
    <View
      style={{
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        width: compact ? 158 : undefined,
        flexDirection: compact ? 'column' : 'row',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          height: compact ? 110 : 98,
          width: compact ? '100%' : 98,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {uri && !failed ? (
          <Image
            source={{ uri }}
            style={{ width: '100%', height: '100%' }}
            onError={() => setFailed(true)}
          />
        ) : (
          <>
            <Icon
              source={
                pet.animalSpeciesCode?.toLowerCase() === 'cat'
                  ? 'cat'
                  : pet.animalSpeciesCode?.toLowerCase() === 'dog'
                  ? 'dog-side'
                  : 'paw'
              }
              size={54}
              color={colors.primary}
            />
            <View
              style={{ position: 'absolute', right: 8, top: 8, transform: [{ rotate: '20deg' }] }}
            >
              <Icon source="paw" size={18} color={colors.primary + '66'} />
            </View>
          </>
        )}
      </View>
      <View
        style={{
          padding: 13,
          gap: 3,
          alignSelf: 'stretch',
          flex: compact ? undefined : 1,
          justifyContent: 'center',
        }}
      >
        <Text variant="titleMedium" style={{ fontWeight: '800' }}>
          {pet.name}
        </Text>
        {!!breed && (
          <Text
            variant="bodySmall"
            style={{ textTransform: 'capitalize', color: colors.onSurfaceVariant }}
          >
            {breed}
          </Text>
        )}
        {pet.birthDate && (
          <Text variant="bodySmall">
            {t('born', {
              date: new Date(pet.birthDate + 'T00:00:00').toLocaleDateString(i18n.language),
            })}
          </Text>
        )}
        {pet.weightKg != null && (
          <Text variant="labelMedium">
            {t('weight', { value: pet.weightKg.toLocaleString(i18n.language) })}
          </Text>
        )}
      </View>
    </View>
  )
}
export function PetCards({ pets, preview }: { pets: Pet[]; preview: boolean }) {
  const compact = preview && pets.length > 1
  const cards = pets.map(pet => <PetCard key={pet.id} pet={pet} compact={compact} />)
  return compact ? (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 12 }}
    >
      {cards}
    </ScrollView>
  ) : (
    <>{cards}</>
  )
}
