import { StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

const blocks = [
  [10, 12, 22, 15], [39, 7, 19, 19], [65, 13, 21, 13], [14, 39, 18, 17],
  [40, 37, 25, 14], [73, 35, 15, 19], [9, 68, 25, 15], [44, 65, 18, 17], [70, 69, 22, 13],
];

export function MapPreview() {
  return <View style={styles.map} accessibilityLabel="Illustrative neighborhood map">
    <View style={styles.roadVerticalOne} /><View style={styles.roadVerticalTwo} /><View style={styles.roadHorizontalOne} /><View style={styles.roadHorizontalTwo} />
    {blocks.map(([left, top, width, height], index) => <View key={index} style={[styles.block, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }]} />)}
    <View style={styles.roadName}><Text style={styles.roadText}>MARKET ROAD</Text></View>
    <View style={[styles.pin, { left: '28%', top: '45%' }]}><Text style={styles.pinGlyph}>B</Text></View>
    <View style={[styles.pin, styles.pinSecond, { left: '72%', top: '27%' }]}><Text style={styles.pinGlyph}>2</Text></View>
    <View style={styles.you}><View style={styles.youCore} /><View style={styles.youHalo} /></View>
    <View style={styles.mapFooter}><Text style={styles.mapFooterText}>ILLUSTRATIVE DEMAND · LOCATION NOT ACTIVE</Text></View>
  </View>;
}

const styles = StyleSheet.create({
  map: { height: 218, backgroundColor: '#E7F0E9', borderRadius: 18, overflow: 'hidden', position: 'relative' },
  block: { position: 'absolute', borderRadius: 5, backgroundColor: '#D6E5D9' },
  roadVerticalOne: { position: 'absolute', left: '33%', top: '-15%', width: 13, height: '130%', backgroundColor: '#F8FAF7', transform: [{ rotate: '18deg' }] },
  roadVerticalTwo: { position: 'absolute', left: '67%', top: '-15%', width: 10, height: '130%', backgroundColor: '#F8FAF7', transform: [{ rotate: '-12deg' }] },
  roadHorizontalOne: { position: 'absolute', top: '32%', left: '-10%', width: '120%', height: 13, backgroundColor: '#F8FAF7', transform: [{ rotate: '-7deg' }] },
  roadHorizontalTwo: { position: 'absolute', top: '63%', left: '-10%', width: '120%', height: 10, backgroundColor: '#F8FAF7', transform: [{ rotate: '5deg' }] },
  roadName: { position: 'absolute', left: '41%', top: '49%', paddingHorizontal: 6, paddingVertical: 3, backgroundColor: '#F8FAF7E8', borderRadius: 4, transform: [{ rotate: '-7deg' }] },
  roadText: { fontSize: 8, fontWeight: '800', letterSpacing: 1, color: '#718477' },
  pin: { position: 'absolute', width: 27, height: 27, borderRadius: 10, borderWidth: 2, borderColor: '#fff', backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', shadowColor: '#0F172A', shadowOpacity: 0.18, shadowRadius: 6, elevation: 3 },
  pinSecond: { backgroundColor: colors.emeraldDark }, pinGlyph: { color: '#fff', fontSize: 11, fontWeight: '900' },
  you: { position: 'absolute', left: '54%', top: '50%', width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  youCore: { width: 12, height: 12, zIndex: 2, borderRadius: 8, borderWidth: 3, borderColor: '#fff', backgroundColor: '#3182F6' },
  youHalo: { position: 'absolute', width: 26, height: 26, borderRadius: 14, backgroundColor: '#3182F633' },
  mapFooter: { position: 'absolute', left: 9, bottom: 8, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7, backgroundColor: '#FFFFFFE8' },
  mapFooterText: { color: '#516477', fontSize: 8, fontWeight: '800', letterSpacing: 0.45 },
});
