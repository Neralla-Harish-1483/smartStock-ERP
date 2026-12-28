import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Action, Page, Panel, Topline } from '../../shared/components';
import { getWallet, requestSettlement } from '../../shared/delivery-api';
import { colors } from '../../shared/theme';

type Wallet = { currency?: string; balance?: number | string; reserved?: number | string; available?: number | string; transactions?: Array<{ id: string; kind: string; amount: number | string; description: string; created_at: string }>; settlements?: Array<{ id: string; amount: number | string; status: string; requested_at: string }> };

export default function EarningsScreen() {
  const [wallet, setWallet] = useState<Wallet>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try { setWallet(await getWallet() as Wallet); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load delivery wallet.'); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  async function askSettlement() {
    const amount = Number(wallet.available || 0);
    if (amount <= 0) return;
    setBusy(true); setError('');
    try { await requestSettlement(amount); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not request settlement.'); }
    finally { setBusy(false); }
  }

  return <Page>
    <Topline eyebrow="Partner wallet" title="Earnings" detail="Completed deliveries are credited to your wallet after delivery verification." />
    <Panel style={styles.balance}><Text style={styles.label}>AVAILABLE TO REQUEST</Text><Text style={styles.amount}>{wallet.currency || 'INR'} {Number(wallet.available || 0).toFixed(2)}</Text><Text style={styles.sub}>Earned {Number(wallet.balance || 0).toFixed(2)} · Reserved {Number(wallet.reserved || 0).toFixed(2)}</Text></Panel>
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <Action title={busy ? 'Sending request…' : 'Request payout review'} onPress={() => void askSettlement()} disabled={busy || Number(wallet.available || 0) <= 0} />
    <Text style={styles.note}>Settlement requests are reviewed in the delivery workspace. A bank or UPI transfer provider is not connected.</Text>
    <Text style={styles.section}>Recent earnings</Text>
    {wallet.transactions?.filter((row) => row.kind === 'EARNING').map((row) => <Panel key={row.id} style={styles.row}><View style={{ flex: 1 }}><Text style={styles.title}>{row.description}</Text><Text style={styles.date}>{new Date(row.created_at).toLocaleDateString()}</Text></View><Text style={styles.value}>+{Number(row.amount).toFixed(2)}</Text></Panel>)}
    {wallet.settlements?.map((row) => <Panel key={row.id} style={styles.row}><View style={{ flex: 1 }}><Text style={styles.title}>Payout request</Text><Text style={styles.date}>{row.status} · {new Date(row.requested_at).toLocaleDateString()}</Text></View><Text style={styles.value}>{Number(row.amount).toFixed(2)}</Text></Panel>)}
    {(!wallet.transactions?.length && !wallet.settlements?.length) ? <Text style={styles.note}>Your first earning appears here after a delivery is completed.</Text> : null}
  </Page>;
}

const styles = StyleSheet.create({ balance: { backgroundColor: colors.navy, borderColor: colors.navy, gap: 7 }, label: { color: '#B8C7D5', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 }, amount: { color: '#fff', fontSize: 31, fontWeight: '900' }, sub: { color: '#D5DFE8', fontSize: 10 }, section: { color: colors.navy, fontSize: 14, fontWeight: '800' }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, title: { color: colors.navy, fontSize: 11, fontWeight: '700' }, date: { color: colors.muted, fontSize: 9, marginTop: 3 }, value: { color: colors.emeraldDark, fontSize: 12, fontWeight: '800' }, note: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' }, error: { color: colors.error, fontSize: 11 }, });
