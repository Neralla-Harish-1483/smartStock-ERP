import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Action, Field, Page, Panel, Tag, Topline } from '../../shared/components';
import { getActiveDelivery, updateDelivery, type PartnerDelivery } from '../../shared/delivery-api';
import { colors } from '../../shared/theme';

const nextByState: Record<string, string> = {
  ASSIGNED: 'TO_PICKUP', TO_PICKUP: 'AT_PICKUP', AT_PICKUP: 'PICKUP_VERIFIED',
  PICKUP_VERIFIED: 'PICKED_UP', PICKED_UP: 'OUT_FOR_DELIVERY', OUT_FOR_DELIVERY: 'AT_DROPOFF',
  AT_DROPOFF: 'DELIVERY_VERIFIED', DELIVERY_VERIFIED: 'DELIVERED',
};
const actionByState: Record<string, string> = {
  ASSIGNED: 'Start to pickup', TO_PICKUP: 'I arrived at pickup', AT_PICKUP: 'Verify pickup code',
  PICKUP_VERIFIED: 'Confirm package collected', PICKED_UP: 'Start delivery', OUT_FOR_DELIVERY: 'I arrived at drop-off',
  AT_DROPOFF: 'Verify customer code', DELIVERY_VERIFIED: 'Complete delivery',
};

export default function DeliveryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [delivery, setDelivery] = useState<PartnerDelivery | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getActiveDelivery().then((value) => {
      if (value.id !== id) throw new Error('This delivery is no longer assigned to your account.');
      setDelivery(value);
    }).catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load delivery.'));
  }, [id]);

  const next = delivery ? nextByState[delivery.state] : undefined;
  const needsCode = delivery?.state === 'AT_PICKUP' || delivery?.state === 'AT_DROPOFF';
  const steps = useMemo(() => ['ASSIGNED', 'TO_PICKUP', 'AT_PICKUP', 'PICKUP_VERIFIED', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'AT_DROPOFF', 'DELIVERY_VERIFIED', 'DELIVERED'], []);
  const progress = delivery ? Math.max(0, steps.indexOf(delivery.state)) : 0;

  async function advance() {
    if (!delivery || !next) return;
    setBusy(true); setError('');
    try {
      const updated = await updateDelivery(delivery.id, next, needsCode ? code.trim() : undefined);
      setDelivery(updated); setCode('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update delivery status.'); }
    finally { setBusy(false); }
  }

  return <Page>
    <View style={styles.top}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹  Orders</Text></Pressable><Tag tone={delivery?.state === 'DELIVERED' ? 'green' : 'amber'}>{delivery?.state.replaceAll('_', ' ') || 'LOADING'}</Tag></View>
    {delivery ? <>
      <View style={styles.progress}><Text style={styles.progressCount}>{String(progress + 1).padStart(2, '0')} / 09</Text><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${((progress + 1) / steps.length) * 100}%` }]} /></View></View>
      <Topline eyebrow={`Order ${delivery.external_order_id}`} title={delivery.state === 'DELIVERED' ? 'Delivery complete' : delivery.state.replaceAll('_', ' ')} detail="Update each step as the parcel moves from the store to the customer." />
      <Panel style={styles.route}><Text style={styles.label}>PICKUP STORE</Text><Text style={styles.store}>{delivery.store_display_name}</Text><Text style={styles.address}>{delivery.pickup_address}</Text><View style={styles.divider} /><Text style={styles.label}>CUSTOMER DROP-OFF</Text><Text style={styles.address}>{delivery.dropoff_address}</Text><Text style={styles.address}>{delivery.dropoff_area}</Text></Panel>
      <Panel style={styles.earning}><Text style={styles.label}>PARTNER EARNING AFTER DELIVERY</Text><Text style={styles.amount}>{delivery.currency} {Number(delivery.partner_earnings).toFixed(2)}</Text><Text style={styles.address}>This amount is recorded in your delivery wallet after the customer code is verified.</Text></Panel>
      {needsCode ? <Field label={delivery.state === 'AT_PICKUP' ? 'Store pickup code' : 'Customer delivery code'} placeholder="Enter the code provided at hand-off" keyboardType="numeric" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 8))} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {delivery.state === 'DELIVERED' ? <Action title="Back to deliveries" onPress={() => router.replace('/(partner)/orders')} /> : <Action title={busy ? 'Updating…' : actionByState[delivery.state] || 'Continue delivery'} onPress={() => void advance()} disabled={busy || Boolean(needsCode && code.length < 4)} />}
    </> : error ? <Text style={styles.error}>{error}</Text> : <Text style={styles.address}>Loading delivery…</Text>}
  </Page>;
}

const styles = StyleSheet.create({ top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, back: { color: colors.emeraldDark, fontSize: 14, fontWeight: '800' }, progress: { flexDirection: 'row', alignItems: 'center', gap: 10 }, progressCount: { color: colors.muted, fontSize: 10, fontWeight: '800' }, progressTrack: { flex: 1, height: 5, borderRadius: 5, backgroundColor: '#E2E8F0', overflow: 'hidden' }, progressFill: { height: 5, borderRadius: 5, backgroundColor: colors.emerald }, route: { gap: 7 }, label: { color: colors.muted, fontSize: 9, letterSpacing: 0.8, fontWeight: '800' }, store: { color: colors.navy, fontSize: 13, fontWeight: '800' }, address: { color: colors.muted, fontSize: 11, lineHeight: 16 }, divider: { height: 1, backgroundColor: '#EEF2F5', marginVertical: 5 }, earning: { gap: 7, backgroundColor: '#F3FBF6', borderColor: '#D6F1E1' }, amount: { color: colors.navy, fontSize: 23, fontWeight: '900' }, error: { color: colors.error, fontSize: 11 }, });
