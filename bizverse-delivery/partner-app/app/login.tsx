import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Field, Page, Topline } from '../shared/components';
import { colors } from '../shared/theme';
import { loginPartner } from '../shared/delivery-api';

export default function PartnerLoginScreen() {
  const router = useRouter();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    setBusy(true);
    setError('');
    try {
      const session = await loginPartner(mobile, password);
      router.replace(session.verification_status === 'APPROVED' ? '/(partner)/home' : { pathname: '/onboarding-status', params: { verification_status: session.verification_status, partner_name: session.display_name } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return <Page>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>‹  Back</Text></Pressable>
    <Topline eyebrow="Partner account" title="Sign in" detail="Sign in to receive nearby retail delivery offers and manage your deliveries." />
    <Field label="Mobile number" placeholder="Your registered mobile number" keyboardType="phone-pad" value={mobile} onChangeText={setMobile} />
    <Field label="Password" placeholder="Your password" secureTextEntry value={password} onChangeText={setPassword} />
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <View style={styles.actions}><Action title={busy ? 'Signing in…' : 'Sign in'} onPress={() => void signIn()} disabled={busy || !mobile.trim() || !password} /><Text style={styles.note}>The delivery service is configured by the app.</Text></View>
  </Page>;
}

const styles = StyleSheet.create({ back: { color: colors.emeraldDark, fontSize: 14, fontWeight: '800' }, actions: { gap: 12, marginTop: 6 }, error: { color: colors.error, fontSize: 12 }, note: { color: colors.muted, textAlign: 'center', fontSize: 10, lineHeight: 15 }, });
