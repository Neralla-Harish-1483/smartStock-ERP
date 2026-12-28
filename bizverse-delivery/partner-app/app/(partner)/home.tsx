import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Panel, SectionTitle, Tag } from '../../shared/components';
import { getOffers, setPartnerOnline, watchPartnerLocation, type DeliveryOffer } from '../../shared/delivery-api';
import { colors } from '../../shared/theme';

export default function PartnerHomeScreen() {
  const router = useRouter();
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [offers, setOffers] = useState<DeliveryOffer[]>([]);
  const [error, setError] = useState('');

  async function refreshOffers() {
    try { setOffers(await getOffers()); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load delivery requests.'); }
  }

  useEffect(() => {
    void refreshOffers();
    const timer = setInterval(() => { if (online) void refreshOffers(); }, 10000);
    return () => clearInterval(timer);
  }, [online]);

  useEffect(() => {
    if (!online) return;
    return watchPartnerLocation((cause) => setError(cause.message));
  }, [online]);

  async function changeAvailability(value: boolean) {
    setBusy(true); setError('');
    try { await setPartnerOnline(value); setOnline(value); if (value) await refreshOffers(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update availability.'); }
    finally { setBusy(false); }
  }

  return <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
    <View style={styles.header}><View><Text style={styles.brand}>BizVerse <Text style={styles.brandGo}>Go</Text></Text><Text style={styles.greeting}>Delivery partner</Text></View><Tag tone={online ? 'green' : 'muted'}>{online ? 'ONLINE' : 'OFFLINE'}</Tag></View>
    <View style={[styles.availability, online && styles.availabilityOnline]}><View style={styles.availabilityCopy}><View style={styles.availabilityTitleRow}><View style={[styles.stateDot, online && styles.stateDotOnline]} /><Text style={styles.availabilityTitle}>{online ? 'Ready for nearby orders' : 'You are offline'}</Text></View><Text style={styles.availabilitySub}>{online ? 'Your location is shared while you are online.' : 'Go online to receive retail delivery offers.'}</Text></View><Switch value={online} disabled={busy} onValueChange={(value) => void changeAvailability(value)} trackColor={{ false: '#CBD5E1', true: '#9DE2BB' }} thumbColor={online ? colors.emeraldDark : '#fff'} accessibilityLabel="Partner availability" /></View>
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <View style={styles.mapHead}><View><Text style={styles.mapTitle}>Available deliveries</Text><Text style={styles.mapSub}>Offers from nearby SmartStock stores</Text></View><Tag tone={offers.length ? 'green' : 'muted'}>{offers.length} OFFERS</Tag></View>
    <Panel style={styles.summary}><Text style={styles.summaryValue}>{offers.length}</Text><View style={{ flex: 1 }}><Text style={styles.summaryTitle}>{offers.length === 1 ? 'delivery offer waiting' : 'delivery offers waiting'}</Text><Text style={styles.summaryDetail}>Accept an offer to reserve the delivery.</Text></View></Panel>
    <SectionTitle title="Your work" action="Live" />
    <Action title="View delivery offers" onPress={() => router.push('/(partner)/orders')} />
    <Text style={styles.disclaimer}>Partner earnings are recorded after verified delivery. Settlement is reviewed through the delivery workspace.</Text>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, backgroundColor: colors.canvas, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, brand: { color: colors.navy, fontSize: 17, fontWeight: '900', letterSpacing: -0.4 }, brandGo: { color: colors.emeraldDark }, greeting: { marginTop: 4, color: colors.muted, fontSize: 11 },
  availability: { minHeight: 69, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 17, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#fff' }, availabilityOnline: { borderColor: '#BCE8CE', backgroundColor: '#F3FBF6' }, availabilityCopy: { flex: 1, gap: 5 }, availabilityTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 }, availabilityTitle: { color: colors.navy, fontSize: 13, fontWeight: '800' }, availabilitySub: { color: colors.muted, fontSize: 10 }, stateDot: { width: 8, height: 8, borderRadius: 5, backgroundColor: '#94A3B8' }, stateDotOnline: { backgroundColor: colors.emerald },
  mapHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, mapTitle: { color: colors.navy, fontSize: 16, fontWeight: '800' }, mapSub: { color: colors.muted, fontSize: 10, marginTop: 3 }, summary: { flexDirection: 'row', alignItems: 'center', gap: 13 }, summaryValue: { color: colors.emeraldDark, fontSize: 28, fontWeight: '900' }, summaryTitle: { color: colors.navy, fontSize: 12, fontWeight: '800' }, summaryDetail: { color: colors.muted, fontSize: 10, marginTop: 4 }, error: { color: colors.error, fontSize: 11 }, disclaimer: { color: colors.muted, fontSize: 9, textAlign: 'center', lineHeight: 14 },
});
