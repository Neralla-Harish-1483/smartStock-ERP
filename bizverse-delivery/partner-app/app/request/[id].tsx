import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, Page, Panel, Tag, Topline } from '../../shared/components';
import { colors } from '../../shared/theme';

export default function RequestScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sample = id === 'preview';
  const [secondsLeft, setSecondsLeft] = useState(60);
  useEffect(() => {
    const timer = setInterval(() => setSecondsLeft((current) => {
      if (current <= 1) {
        clearInterval(timer);
        return 0;
      }
      return current - 1;
    }), 1000);
    return () => clearInterval(timer);
  }, []);
  return <Page>
    <View style={styles.top}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹  Close</Text></Pressable><Tag tone="amber">Sample request</Tag></View>
    <View style={styles.expiry}><Text style={styles.expiryDot}>●</Text><Text style={styles.expiryLabel}>Offer window</Text><Text style={styles.expiryTime}>{secondsLeft ? `0:${String(secondsLeft).padStart(2, '0')}` : 'Expired'}</Text></View>
    <View style={styles.offer}><Text style={styles.offerLabel}>ESTIMATED PARTNER EARNING</Text><Text style={styles.amount}>₹ 86</Text><Text style={styles.estimate}>Estimated total · preview calculation</Text></View>
    <Topline eyebrow="Delivery offer" title={sample ? 'Fresh Basket' : 'Delivery request'} detail="Retail · 2 packages · prepaid order" />
    <Panel style={styles.route}><View style={styles.routeLine}><View style={styles.pickupDot} /><View style={{ flex: 1 }}><Text style={styles.routeLabel}>PICKUP</Text><Text style={styles.routeTitle}>Fresh Basket Market</Text><Text style={styles.routeDetail}>12 Market Road · near City Square</Text></View><Text style={styles.distance}>1.2 km</Text></View><View style={styles.connector} /><View style={styles.routeLine}><View style={styles.dropDot} /><View style={{ flex: 1 }}><Text style={styles.routeLabel}>DROP-OFF AREA</Text><Text style={styles.routeTitle}>Lakeview Apartments</Text><Text style={styles.routeDetail}>Exact address after acceptance</Text></View><Text style={styles.distance}>3.8 km</Text></View></Panel>
    <View style={styles.facts}>{[['TRIP', '3.8 km'], ['TIME', '~ 24 min'], ['PAYMENT', 'Prepaid']].map(([label, value]) => <Panel key={label} style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text style={styles.factValue}>{value}</Text></Panel>)}</View>
    <Panel style={styles.instruction}><Text style={styles.infoMark}>i</Text><View style={{ flex: 1, gap: 4 }}><Text style={styles.infoTitle}>Pickup note</Text><Text style={styles.infoBody}>Ask the store team for a sealed grocery order. Keep packages upright.</Text></View></Panel>
    <View style={styles.footer}><Action title="Accept sample delivery  →" onPress={() => router.replace('/delivery/preview')} disabled={secondsLeft === 0} /><Action title="Pass on this request" kind="quiet" onPress={() => router.back()} /><Text style={styles.note}>Demo only · acceptance does not reserve a real order</Text></View>
  </Page>;
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, back: { color: colors.emeraldDark, fontSize: 14, fontWeight: '800' },
  expiry: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 99, backgroundColor: '#FFF5DB' }, expiryDot: { color: '#D18A00', fontSize: 7 }, expiryLabel: { color: '#805B13', fontSize: 9, fontWeight: '700' }, expiryTime: { color: '#805B13', fontSize: 10, fontWeight: '900', fontVariant: ['tabular-nums'] },
  offer: { alignItems: 'center', paddingVertical: 19, borderRadius: 21, backgroundColor: colors.navy, gap: 4 }, offerLabel: { color: '#AFC2D3', fontSize: 9, fontWeight: '800', letterSpacing: 1.1 }, amount: { color: '#fff', fontSize: 37, fontWeight: '900', letterSpacing: -1 }, estimate: { color: '#C9D5DF', fontSize: 10 },
  route: { gap: 4 }, routeLine: { flexDirection: 'row', alignItems: 'center', gap: 10 }, pickupDot: { width: 11, height: 11, borderRadius: 7, backgroundColor: colors.emerald, marginHorizontal: 3 }, dropDot: { width: 11, height: 11, borderWidth: 3, borderColor: '#64748B', borderRadius: 7, marginHorizontal: 3 }, connector: { height: 18, borderLeftWidth: 1, borderStyle: 'dashed', borderColor: '#AAB7C3', marginLeft: 8, marginVertical: 2 }, routeLabel: { color: colors.muted, fontSize: 8, letterSpacing: 0.8, fontWeight: '800' }, routeTitle: { color: colors.navy, fontSize: 12, fontWeight: '800', marginTop: 3 }, routeDetail: { color: colors.muted, fontSize: 10, marginTop: 2 }, distance: { color: colors.navy, fontSize: 10, fontWeight: '800', alignSelf: 'center' },
  facts: { flexDirection: 'row', gap: 8 }, fact: { flex: 1, padding: 12, borderRadius: 14, gap: 5 }, factLabel: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 0.6 }, factValue: { color: colors.navy, fontSize: 11, fontWeight: '800' },
  instruction: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: '#F5F8FB' }, infoMark: { color: colors.emeraldDark, fontWeight: '900', fontSize: 13 }, infoTitle: { color: colors.navy, fontSize: 11, fontWeight: '800' }, infoBody: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  footer: { gap: 8, marginTop: 1 }, note: { color: colors.muted, fontSize: 9, textAlign: 'center' },
});
