import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Action } from '../shared/components';
import { colors } from '../shared/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  return (
    <View style={styles.screen}>
      <View style={styles.mark}><Text style={styles.markText}>B</Text></View>
      <Text style={styles.eyebrow}>BIZVERSE GO</Text>
      <Text style={styles.title}>Every Business.{"\n"}Every Doorstep.</Text>
      <Text style={styles.body}>Your delivery partner experience starts here.</Text>
      <View style={styles.status}><View style={styles.dot} /><Text style={styles.statusText}>Partner delivery network</Text></View>
      <View style={styles.cta}><Action title="Apply to deliver  â†’" onPress={() => router.push('/onboarding')} /></View>
      <View style={styles.login}><Action title="Already a partner? Sign in" kind="quiet" onPress={() => router.push('/login')} /></View>
      <Text style={styles.preview}>Delivery requests appear after your application is approved.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, backgroundColor: colors.canvas },
  mark: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.emerald, marginBottom: 28 },
  markText: { color: colors.navy, fontWeight: '900', fontSize: 28 },
  eyebrow: { color: colors.emeraldDark, letterSpacing: 2.4, fontSize: 12, fontWeight: '800', marginBottom: 12 },
  title: { color: colors.navy, fontSize: 38, lineHeight: 44, letterSpacing: -1.2, fontWeight: '800' },
  body: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 14, maxWidth: 300 },
  status: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 42, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 99, backgroundColor: '#E9F8F1' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.emeraldDark },
  statusText: { color: colors.navy, fontSize: 12, fontWeight: '700' },
  cta: { marginTop: 18 }, login: { marginTop: 9 },
  preview: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 12 },
});
