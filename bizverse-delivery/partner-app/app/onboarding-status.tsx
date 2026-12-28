import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Action, Page, Panel, Tag, Topline } from '../shared/components';
import { colors } from '../shared/theme';

export default function ApplicationStatusScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ verification_status?: string; partner_name?: string }>();
  const approved = params.verification_status === 'APPROVED';
  const status = params.verification_status || 'SUBMITTED';
  return <Page>
    <View style={styles.hero}><View style={styles.icon}><Text style={styles.iconText}>{approved ? '✓' : '…'}</Text></View><Tag tone={approved ? 'green' : 'amber'}>{status.replaceAll('_', ' ')}</Tag></View>
    <Topline eyebrow="Application status" title={approved ? `Welcome, ${params.partner_name || 'partner'}.` : 'Your application is under review.'} detail={approved ? 'You can go online and receive nearby retail delivery requests.' : 'Your profile is saved. A delivery administrator must approve it before you can go online.'} />
    <Panel style={styles.card}><Text style={styles.cardTitle}>What happens next</Text>{[['01', 'Profile review', 'A delivery administrator reviews your partner application.'], ['02', 'Go online', 'Once approved, share your location to receive nearby retail orders.'], ['03', 'Complete deliveries', 'Verify pickup and delivery with the store and customer codes.']].map(([number, title, body]) => <View key={number} style={styles.timeline}><Text style={styles.number}>{number}</Text><View style={{ flex: 1, gap: 3 }}><Text style={styles.stepTitle}>{title}</Text><Text style={styles.stepBody}>{body}</Text></View></View>)}</Panel>
    {approved ? <Action title="Go to partner home" onPress={() => router.replace('/(partner)/home')} /> : <Action title="Back to sign in" kind="quiet" onPress={() => router.replace('/login')} />}
    <Text style={styles.note}>Partner accounts and review status are stored in the SmartStock delivery service.</Text>
  </Page>;
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 13, paddingTop: 7, paddingBottom: 3 }, icon: { width: 74, height: 74, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5F7ED' }, iconText: { color: colors.emeraldDark, fontSize: 32, fontWeight: '900' },
  card: { gap: 18 }, cardTitle: { color: colors.navy, fontSize: 15, fontWeight: '800' }, timeline: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' }, number: { width: 29, height: 29, textAlign: 'center', textAlignVertical: 'center', overflow: 'hidden', borderRadius: 10, backgroundColor: '#F0F4F7', color: '#64748B', fontSize: 10, fontWeight: '800', paddingTop: 8 }, stepTitle: { color: colors.navy, fontSize: 12, fontWeight: '800' }, stepBody: { color: colors.muted, fontSize: 11, lineHeight: 16 }, note: { color: colors.muted, fontSize: 10, textAlign: 'center', lineHeight: 15 },
});
