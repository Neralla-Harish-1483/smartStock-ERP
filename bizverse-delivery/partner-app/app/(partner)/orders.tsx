import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Action, Page, Panel, Tag, Topline } from '../../shared/components';
import { acceptOffer, getActiveDelivery, getOffers, type DeliveryOffer, type PartnerDelivery } from '../../shared/delivery-api';
import { colors } from '../../shared/theme';

export default function OrdersScreen() {
  const router = useRouter();
  const [offers, setOffers] = useState<DeliveryOffer[]>([]);
  const [active, setActive] = useState<PartnerDelivery | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const [nextOffers, current] = await Promise.all([getOffers(), getActiveDelivery().catch(() => null)]);
      setOffers(nextOffers); setActive(current); setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load deliveries.'); }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => { void load(); }, 8000);
    return () => clearInterval(timer);
  }, [load]));

  async function takeOffer(offer: DeliveryOffer) {
    setBusy(offer.assignment_id); setError('');
    try { await acceptOffer(offer.assignment_id); await load(); router.push(`/delivery/${offer.request_id}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'This offer is no longer available.'); await load(); }
    finally { setBusy(''); }
  }

  return <Page>
    <Topline eyebrow="Your work" title="Delivery offers" detail="Retail orders are offered to nearby approved partners who are online." />
    {error ? <Text style={styles.error}>{error}</Text> : null}
    {active ? <Panel style={styles.card}><View style={styles.cardTop}><View style={{ flex: 1 }}><Text style={styles.store}>{active.store_display_name}</Text><Text style={styles.order}>Order {active.external_order_id}</Text></View><Tag tone="green">{active.state.replaceAll('_', ' ')}</Tag></View><Text style={styles.address}>{active.pickup_address}</Text><Text style={styles.address}>Drop-off: {active.dropoff_area}</Text><Action title="Continue delivery" onPress={() => router.push(`/delivery/${active.id}`)} /></Panel> : null}
    {offers.length ? offers.map((offer) => <Panel key={offer.assignment_id} style={styles.card}><View style={styles.cardTop}><View style={{ flex: 1 }}><Text style={styles.store}>{offer.store_display_name}</Text><Text style={styles.order}>{offer.package_count} package · {offer.package_type}</Text></View><Tag tone="amber">NEW OFFER</Tag></View><View style={styles.earning}><Text style={styles.earningLabel}>EST. EARNING</Text><Text style={styles.earningValue}>{offer.currency} {Number(offer.estimated_partner_earnings).toFixed(2)}</Text></View><Text style={styles.address}>Pickup: {Number(offer.pickup_distance_km).toFixed(1)} km away</Text><Text style={styles.address}>Drop-off area: {offer.approximate_dropoff_area} · {Number(offer.delivery_distance_km).toFixed(1)} km</Text><Text style={styles.address}>Estimated time: {offer.estimated_duration_minutes} minutes</Text><Action title={busy === offer.assignment_id ? 'Accepting…' : 'Accept delivery'} onPress={() => void takeOffer(offer)} disabled={Boolean(busy)} /><Text style={styles.expires}>Offer expires {new Date(offer.expires_at).toLocaleTimeString()}</Text></Panel>) : !active ? <Panel style={styles.empty}><Text style={styles.emptyTitle}>No offers right now</Text><Text style={styles.address}>Go online and keep location access enabled. New store orders will appear here.</Text></Panel> : null}
  </Page>;
}

const styles = StyleSheet.create({ card: { gap: 12 }, cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 }, store: { color: colors.navy, fontSize: 13, fontWeight: '800' }, order: { color: colors.muted, fontSize: 10, marginTop: 4 }, address: { color: colors.muted, fontSize: 11, lineHeight: 16 }, earning: { padding: 12, borderRadius: 13, backgroundColor: '#F7FAFC', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, earningLabel: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }, earningValue: { color: colors.navy, fontSize: 16, fontWeight: '900' }, expires: { color: colors.muted, fontSize: 9, textAlign: 'center' }, empty: { alignItems: 'center', gap: 7 }, emptyTitle: { color: colors.navy, fontSize: 13, fontWeight: '800' }, error: { color: colors.error, fontSize: 11 },
});
