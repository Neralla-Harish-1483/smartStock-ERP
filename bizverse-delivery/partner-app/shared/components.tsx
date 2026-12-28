import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from './theme';

export function Page({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const content = <View style={styles.pageContent}>{children}</View>;
  return scroll ? <ScrollView style={styles.page} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">{content}</ScrollView> : <View style={styles.page}>{content}</View>;
}

export function Topline({ eyebrow, title, detail }: { eyebrow: string; title: string; detail?: string }) {
  return <View style={styles.topline}><Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text><Text style={styles.title}>{title}</Text>{detail ? <Text style={styles.detail}>{detail}</Text> : null}</View>;
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Action({ title, onPress, kind = 'primary', disabled = false }: { title: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.action, kind === 'quiet' && styles.quietAction, kind === 'danger' && styles.dangerAction, disabled && styles.disabledAction, pressed && !disabled && styles.pressed]}><Text style={[styles.actionText, kind === 'quiet' && styles.quietText, kind === 'danger' && styles.dangerText]}>{title}</Text></Pressable>;
}

export function Field({ label, placeholder, value, onChangeText, keyboardType, secureTextEntry, multiline = false }: { label: string; placeholder?: string; value?: string; onChangeText?: (value: string) => void; keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric'; secureTextEntry?: boolean; multiline?: boolean }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#94A3B8" keyboardType={keyboardType} secureTextEntry={secureTextEntry} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} style={[styles.input, multiline && styles.multiline]} /></View>;
}

export function Tag({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'dark' | 'amber' | 'muted' }) {
  return <View style={[styles.tag, tone === 'dark' && styles.tagDark, tone === 'amber' && styles.tagAmber, tone === 'muted' && styles.tagMuted]}><Text style={[styles.tagText, tone === 'dark' && styles.tagTextDark, tone === 'amber' && styles.tagTextAmber, tone === 'muted' && styles.tagTextMuted]}>{children}</Text></View>;
}

export function SectionTitle({ title, action }: { title: string; action?: string }) {
  return <View style={styles.sectionTitle}><Text style={styles.sectionText}>{title}</Text>{action ? <Text style={styles.sectionAction}>{action}</Text> : null}</View>;
}

export const ui = styles;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { paddingBottom: 34 },
  pageContent: { paddingHorizontal: 20, paddingTop: 22, gap: 18 },
  topline: { gap: 7, marginBottom: 2 },
  eyebrow: { color: colors.emeraldDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.9 },
  title: { color: colors.navy, fontSize: 29, lineHeight: 35, fontWeight: '800', letterSpacing: -0.8 },
  detail: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 1 },
  panel: { padding: 17, backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: '#E8EEF2' },
  action: { minHeight: 52, paddingHorizontal: 20, borderRadius: 16, backgroundColor: colors.emerald, alignItems: 'center', justifyContent: 'center' },
  quietAction: { backgroundColor: '#EAF7F0' },
  dangerAction: { backgroundColor: '#FEECEC' },
  disabledAction: { opacity: 0.5 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  actionText: { color: colors.navy, fontSize: 15, fontWeight: '800' },
  quietText: { color: colors.emeraldDark },
  dangerText: { color: '#B42318' },
  field: { gap: 7 },
  label: { color: '#334155', fontSize: 12, fontWeight: '700' },
  input: { minHeight: 51, borderWidth: 1, borderColor: '#DCE4EB', borderRadius: 14, paddingHorizontal: 14, color: colors.navy, backgroundColor: '#fff', fontSize: 15 },
  multiline: { minHeight: 86, paddingTop: 13 },
  tag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, alignSelf: 'flex-start', backgroundColor: '#E7F7EF' },
  tagDark: { backgroundColor: colors.navy },
  tagAmber: { backgroundColor: '#FFF4D6' },
  tagMuted: { backgroundColor: '#EDF1F5' },
  tagText: { color: colors.emeraldDark, fontSize: 11, fontWeight: '800' },
  tagTextDark: { color: '#fff' },
  tagTextAmber: { color: '#9A6700' },
  tagTextMuted: { color: '#475569' },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  sectionText: { color: colors.navy, fontSize: 16, fontWeight: '800' },
  sectionAction: { color: colors.emeraldDark, fontSize: 12, fontWeight: '800' },
});
