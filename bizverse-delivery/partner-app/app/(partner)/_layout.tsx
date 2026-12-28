import { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { getPartnerToken } from '../../shared/delivery-api';
import { colors } from '../../shared/theme';

const labels: Record<string, string> = { home: 'Home', orders: 'Orders', earnings: 'Earnings', activity: 'Activity', profile: 'Profile' };
const marks: Record<string, string> = { home: '⌂', orders: '▤', earnings: '₹', activity: '◷', profile: '◉' };

export default function PartnerTabs() {
  const router = useRouter();
  useEffect(() => {
    void getPartnerToken().then((token) => { if (!token) router.replace('/login'); });
  }, [router]);
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false,
    tabBarActiveTintColor: colors.emeraldDark,
    tabBarInactiveTintColor: '#94A3B8',
    tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 4 },
    tabBarStyle: { height: 68, paddingTop: 8, borderTopColor: '#E7EDF1', backgroundColor: '#FFFFFF' },
    tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 21, fontWeight: '700', lineHeight: 25 }}>{marks[route.name] ?? '•'}</Text>,
    title: labels[route.name] ?? route.name,
  })}>
    <Tabs.Screen name="home" options={{ title: 'Home' }} />
    <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
    <Tabs.Screen name="earnings" options={{ title: 'Earnings' }} />
    <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
  </Tabs>;
}
