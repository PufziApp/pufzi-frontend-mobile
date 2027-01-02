import { Bookings } from '../components/Bookings'
import { Notifications } from '../components/Notifications'
import { Salons } from '../components/Salons'
import { Image, ScrollView, StatusBar, View } from 'react-native'
import { useState } from 'react'

import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Text, useTheme } from 'react-native-paper'
import { useTranslation } from 'react-i18next'
import { AppControls } from '../../../components/AppControls/AppControls'
import { PufziTabBar } from '../../../components/PufziTabBar/PufziTabBar'
import { HomeOverview } from '../components/HomeOverview'
const tabs = [
  { key: 'home', icon: 'home-outline' },
  { key: 'bookings', icon: 'calendar-month-outline' },
  { key: 'search', icon: 'magnify' },
  { key: 'animals', icon: 'paw' },
  { key: 'profile', icon: 'account-outline' },
] as const
type Tab = (typeof tabs)[number]['key']
export const HomeScreen = ({ onLogout }: { onLogout: () => void }) => {
  const [active, setActive] = useState<Tab>('home')
  const { colors, dark } = useTheme()
  const { t } = useTranslation('Home')
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 8,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <View
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 6 }}
        >
          <Image
            source={require('../../../assets/LogoPufziColor.png')}
            resizeMode="contain"
            style={{ width: 50, height: 46, marginLeft: -8, marginRight: -6 }}
          />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            variant="headlineLarge"
            style={{ flexShrink: 1, fontWeight: '900', letterSpacing: -1.6, color: colors.primary }}
          >
            {t('brand')}
          </Text>
        </View>
        <Notifications />
        <AppControls compact />
      </View>
      <View style={{ flex: 1, display: active === 'home' ? 'flex' : 'none' }}>
        <HomeOverview
          openPets={() => setActive('animals')}
          openBookings={() => setActive('bookings')}
          openSearch={() => setActive('search')}
        />
      </View>
      {active === 'bookings' && (
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <Bookings />
        </ScrollView>
      )}
      {active === 'search' && (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
          <Salons />
        </ScrollView>
      )}
      {active === 'animals' && <HomeOverview />}
      {active === 'profile' && (
        <View style={{ flex: 1, padding: 24, gap: 24 }}>
          <Text accessibilityRole="header" variant="headlineMedium">
            {t(active)}
          </Text>
          <Button mode="contained" onPress={onLogout}>
            {t('logout')}
          </Button>
        </View>
      )}
      <PufziTabBar<Tab>
        items={tabs.map(item => ({ ...item, label: t(item.key) }))}
        value={active}
        onChange={setActive}
      />
    </SafeAreaView>
  )
}
