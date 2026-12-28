import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Page, Panel, Tag, Topline } from '../../shared/components';
import { clearPartnerSession, getPartnerProfile } from '../../shared/delivery-api';
import { colors } from '../../shared/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<{ display_name: string; mobile: string; verification_status: string } | null>(null);
  useEffect(() => { void getPartnerProfile().then(setProfile); }, []);
  async function signOut() { await clearPartnerSession(); router.replace('/'); }
  return <Page>
    <Topline eyebrow="Your account" title="Profile" detail="Your delivery partner account and approval status." />
    <Panel style={styles.profile}><View style={styles.avatar}><Text style={styles.avatarText}>{profile?.display_name?.[0]?.toUpperCase() || 'P'}</Text></View><View style={{ flex: 1, gap: 4 }}><Text style={styles.name}>{profile?.display_name || 'Delivery partner'}</Text><Text style={styles.mobile}>{profile?.mobile || 'Partner account'}</Text></View><Tag tone={profile?.verification_status === 'APPROVED' ? 'green' : 'amber'}>{profile?.verification_status?.replaceAll('_', ' ') || 'LOADING'}</Tag></Panel>
    <Panel style={styles.rows}><View style={styles.row}><Text style={styles.label}>Application</Text><Text style={styles.value}>{profile?.verification_status?.replaceAll('_', ' ') || 'Loading'}</Text></View><View style={styles.row}><Text style={styles.label}>Payout</Text><Text style={styles.value}>Settlement review</Text></View><View style={styles.row}><Text style={styles.label}>Location</Text><Text style={styles.value}>Shared while online</Text></View></Panel>
    <View style={styles.section}><Text style={styles.sectionTitle}>Safety and privacy</Text><Text style={styles.sectionBody}>Your location is sent only while online. Store and customer addresses appear after you accept a delivery.</Text></View>
    <Action title="View earnings and settlement requests" kind="quiet" onPress={() => router.push('/(partner)/earnings')} />
    <Pressable style={styles.signOut} onPress={() => void signOut()}><Text style={styles.signOutText}>Sign out</Text></Pressable>
    <Text style={styles.version}>BIZVERSE GO · PARTNER</Text>
  </Page>;
}

const styles = StyleSheet.create({ profile: { flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { height: 46, width: 46, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF7F0' }, avatarText: { color: colors.emeraldDark, fontSize: 20, fontWeight: '900' }, name: { color: colors.navy, fontSize: 13, fontWeight: '800' }, mobile: { color: colors.muted, fontSize: 10 }, rows: { paddingVertical: 3 }, row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#EEF2F5' }, label: { color: '#475569', fontSize: 11 }, value: { color: colors.muted, fontSize: 10 }, section: { gap: 6 }, sectionTitle: { color: colors.navy, fontSize: 13, fontWeight: '800' }, sectionBody: { color: colors.muted, fontSize: 11, lineHeight: 16 }, signOut: { paddingVertical: 6, alignItems: 'center' }, signOutText: { color: '#B42318', fontSize: 11, fontWeight: '800' }, version: { color: '#94A3B8', fontSize: 8, letterSpacing: 1, textAlign: 'center' }, });
