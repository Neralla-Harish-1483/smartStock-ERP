import { StyleSheet, Text, View } from 'react-native';
import { Page, Panel, Tag, Topline } from '../../shared/components';
import { colors } from '../../shared/theme';

const events = [
  { time: 'Just now', title: 'Partner app opened', detail: 'Demo session · no account signed in', mark: '•', color: colors.emeraldDark },
  { time: 'Today', title: 'Sample delivery available', detail: 'Fresh Basket Market · preview request', mark: '↗', color: '#4979AE' },
  { time: 'Today', title: 'Application preview', detail: 'Local steps are available to explore', mark: '○', color: '#9A6700' },
];

export default function ActivityScreen() {
  return <Page>
    <Topline eyebrow="Your timeline" title="Activity" detail="A simple record of partner activity." />
    <Panel style={styles.card}><View style={styles.head}><Text style={styles.cardTitle}>Recent activity</Text><Tag tone="muted">Preview</Tag></View>{events.map((event, index) => <View key={event.title} style={styles.event}><View style={styles.track}>{index < events.length - 1 && <View style={styles.line} />}<View style={[styles.bullet, { borderColor: event.color }]}><Text style={[styles.bulletText, { color: event.color }]}>{event.mark}</Text></View></View><View style={styles.eventCopy}><Text style={styles.time}>{event.time}</Text><Text style={styles.title}>{event.title}</Text><Text style={styles.detail}>{event.detail}</Text></View></View>)}</Panel>
    <View style={styles.info}><Text style={styles.infoGlyph}>↻</Text><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoTitle}>Your real activity will appear here</Text><Text style={styles.infoBody}>Delivery history connects after partner sign-in and API setup.</Text></View></View>
  </Page>;
}

const styles = StyleSheet.create({
  card: { gap: 18 }, head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, cardTitle: { color: colors.navy, fontSize: 14, fontWeight: '800' }, event: { minHeight: 65, flexDirection: 'row', gap: 12 }, track: { width: 27, alignItems: 'center', position: 'relative' }, line: { position: 'absolute', top: 20, bottom: -18, width: 1, backgroundColor: '#E2E8F0' }, bullet: { width: 25, height: 25, borderWidth: 1.5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', zIndex: 1 }, bulletText: { fontSize: 11, fontWeight: '900' }, eventCopy: { flex: 1, gap: 3 }, time: { color: colors.muted, fontSize: 9 }, title: { color: colors.navy, fontSize: 11, fontWeight: '800' }, detail: { color: colors.muted, fontSize: 10, lineHeight: 14 },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 15, borderRadius: 16, backgroundColor: '#F0F6FA' }, infoGlyph: { color: colors.emeraldDark, fontWeight: '900', fontSize: 18 }, infoTitle: { color: colors.navy, fontSize: 11, fontWeight: '800' }, infoBody: { color: colors.muted, fontSize: 10, lineHeight: 15 },
});
