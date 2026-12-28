import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Field, Page, Panel, Tag, Topline } from '../shared/components';
import { colors } from '../shared/theme';
import { applyPartner } from '../shared/delivery-api';

const steps = ['Your details', 'Identity', 'Vehicle', 'Payout'];

export default function OnboardingScreen() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [vehicle, setVehicle] = useState('Motorcycle');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const set = (key: string) => (value: string) => setFields((current) => ({ ...current, [key]: value }));

  async function next() {
    if (step < steps.length - 1) setStep((current) => current + 1);
    else {
      if (!fields.name?.trim() || !fields.mobile?.trim() || !fields.password) {
        setSubmitError('Enter your name, mobile number, and a password on the first step.');
        return;
      }
      setSubmitting(true);
      setSubmitError('');
      try {
        const vehicleTypes: Record<string, string> = { Bicycle: 'BICYCLE', 'E-bike': 'E_BICYCLE', Motorcycle: 'MOTORCYCLE', Scooter: 'SCOOTER', Auto: 'AUTO', 'Mini truck': 'MINI_TRUCK', Commercial: 'COMMERCIAL' };
        const session = await applyPartner({ display_name: fields.name.trim(), mobile: fields.mobile.trim(), password: fields.password, vehicle_type: vehicleTypes[vehicle] ?? 'MOTORCYCLE' });
        router.replace({ pathname: '/onboarding-status', params: { verification_status: session.verification_status, partner_name: session.display_name } });
      } catch (cause) {
        setSubmitError(cause instanceof Error ? cause.message : 'Could not submit your application. Try again.');
      } finally {
        setSubmitting(false);
      }
    }
  }

  return <Page>
    <View style={styles.nav}><Pressable accessibilityRole="button" onPress={() => step ? setStep((current) => current - 1) : router.back()}><Text style={styles.back}>â€¹  Back</Text></Pressable><Text style={styles.counter}>{String(step + 1).padStart(2, '0')} / 04</Text></View>
    <Topline eyebrow="Partner application" title={steps[step]} detail={step === 0 ? 'A few details to get your delivery profile started.' : 'Your information is shown only in this local preview.'} />
    <View style={styles.progress}>{steps.map((item, index) => <View key={item} style={[styles.progressLine, index <= step && styles.progressActive]} />)}</View>

    {step === 0 && <>
      <Pressable accessibilityRole="button" onPress={() => setFields((current) => ({ ...current, photo: current.photo ? '' : 'Sample photo selected' }))} style={[styles.photoPanel, styles.photoPanelSurface]}><View style={styles.avatar}><Text style={styles.avatarText}>{fields.photo ? 'âœ“' : fields.name?.trim()?.[0]?.toUpperCase() ?? '+'}</Text></View><View style={{ flex: 1, gap: 5 }}><Text style={styles.panelTitle}>Profile photo</Text><Text style={styles.helper}>{fields.photo || 'Tap to mark a sample photo'}</Text></View><Tag tone="muted">Preview</Tag></Pressable>
      <Field label="Full name" placeholder="As shown on your ID" value={fields.name} onChangeText={set('name')} />
      <Field label="Mobile number" placeholder="10 digit mobile number" keyboardType="phone-pad" value={fields.mobile} onChangeText={set('mobile')} />
      <Field label="Create password" placeholder="At least 8 characters" secureTextEntry value={fields.password} onChangeText={set('password')} />
      <Field label="Email address Â· optional" placeholder="you@example.com" keyboardType="email-address" value={fields.email} onChangeText={set('email')} />
      <Field label="Preferred delivery area" placeholder="Area, city" value={fields.area} onChangeText={set('area')} />
    </>}

    {step === 1 && <>
      <Panel style={styles.notice}><Text style={styles.noticeIcon}>âŒ‘</Text><View style={{ flex: 1, gap: 4 }}><Text style={styles.panelTitle}>Private by design</Text><Text style={styles.helper}>This preview does not upload or store identity files. Secure document upload is connected in a later phase.</Text></View></Panel>
      <Field label="Government ID type" placeholder="Aadhaar / PAN / other" value={fields.idType} onChangeText={set('idType')} />
      <Field label="ID number" placeholder="Enter ID number" value={fields.idNumber} onChangeText={set('idNumber')} />
      <Pressable style={styles.upload} onPress={() => setFields((current) => ({ ...current, idFile: 'Selected in preview' }))}><Text style={styles.uploadIcon}>ï¼‹</Text><View style={{ flex: 1 }}><Text style={styles.panelTitle}>Identity document</Text><Text style={styles.helper}>{fields.idFile ?? 'Tap to mark a sample document'}</Text></View><Text style={styles.uploadArrow}>â€º</Text></Pressable>
      <Field label="Driving licence Â· if applicable" placeholder="Licence number" value={fields.licence} onChangeText={set('licence')} />
      <Pressable style={styles.upload} onPress={() => setFields((current) => ({ ...current, licenceFile: 'Selected in preview' }))}><Text style={styles.uploadIcon}>ï¼‹</Text><View style={{ flex: 1 }}><Text style={styles.panelTitle}>Licence document</Text><Text style={styles.helper}>{fields.licenceFile ?? 'Optional for bicycle delivery'}</Text></View><Text style={styles.uploadArrow}>â€º</Text></Pressable>
    </>}

    {step === 2 && <>
      <Text style={styles.label}>Choose your vehicle</Text>
      <View style={styles.vehicleGrid}>{['Bicycle', 'E-bike', 'Motorcycle', 'Scooter', 'Auto', 'Mini truck', 'Commercial'].map((option) => <Pressable key={option} onPress={() => setVehicle(option)} style={[styles.vehicle, vehicle === option && styles.vehicleSelected]}><Text style={styles.vehicleGlyph}>{option === 'Bicycle' || option === 'E-bike' ? 'â—‰' : option === 'Mini truck' || option === 'Commercial' ? 'â–°' : 'â—’'}</Text><Text style={[styles.vehicleText, vehicle === option && styles.vehicleTextSelected]}>{option}</Text></Pressable>)}</View>
      <Field label="Registration number Â· if applicable" placeholder="e.g. AP 00 AB 1234" value={fields.registration} onChangeText={set('registration')} />
      <Field label="Emergency contact name" placeholder="Contact person" value={fields.emergencyName} onChangeText={set('emergencyName')} />
      <Field label="Emergency contact number" placeholder="10 digit mobile number" keyboardType="phone-pad" value={fields.emergencyPhone} onChangeText={set('emergencyPhone')} />
      <Panel><View style={styles.rowBetween}><Text style={styles.panelTitle}>Insurance details</Text><Tag tone="muted">Later</Tag></View><Text style={[styles.helper, { marginTop: 7 }]}>Applicable vehicle documents can be added during secure verification.</Text></Panel>
    </>}

    {step === 3 && <>
      <Field label="UPI ID" placeholder="name@bank" value={fields.upi} onChangeText={set('upi')} />
      <Panel style={styles.payoutNote}><Text style={styles.noticeIcon}>â‚¹</Text><View style={{ flex: 1, gap: 4 }}><Text style={styles.panelTitle}>Your earnings, clearly tracked</Text><Text style={styles.helper}>Bank and UPI details are not submitted or saved in this preview. Secure payout setup will be part of verification.</Text></View></Panel>
      <Panel style={styles.review}><Text style={styles.eyebrow}>APPLICATION SUMMARY</Text><View style={styles.reviewRow}><Text style={styles.reviewLabel}>Name</Text><Text style={styles.reviewValue}>{fields.name || 'Not entered'}</Text></View><View style={styles.reviewRow}><Text style={styles.reviewLabel}>Area</Text><Text style={styles.reviewValue}>{fields.area || 'Not entered'}</Text></View><View style={styles.reviewRow}><Text style={styles.reviewLabel}>Vehicle</Text><Text style={styles.reviewValue}>{vehicle}</Text></View><View style={styles.reviewRow}><Text style={styles.reviewLabel}>Mobile</Text><Text style={styles.reviewValue}>{fields.mobile || 'Not entered'}</Text></View></Panel>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: acceptedTerms }} onPress={() => setAcceptedTerms((value) => !value)} style={styles.terms}><View style={[styles.checkbox, acceptedTerms && styles.checked]}><Text style={styles.checkmark}>{acceptedTerms ? 'âœ“' : ''}</Text></View><Text style={styles.termsText}>I agree to the partner terms and consent to application review.</Text></Pressable>
    </>}

    <View style={styles.footer}><Action title={step === 3 ? (submitting ? 'Submitting…' : 'Submit application') : 'Continue'} onPress={() => void next()} disabled={submitting || (step === 3 && !acceptedTerms)} />{submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}<Text style={styles.footerNote}>Your account is submitted for partner review.</Text></View>
  </Page>;
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  back: { color: colors.emeraldDark, fontSize: 14, fontWeight: '800' }, counter: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  progress: { flexDirection: 'row', gap: 5, marginTop: -6, marginBottom: 2 }, progressLine: { flex: 1, height: 4, borderRadius: 4, backgroundColor: '#E2E8F0' }, progressActive: { backgroundColor: colors.emerald },
  photoPanel: { flexDirection: 'row', alignItems: 'center', gap: 12 }, photoPanelSurface: { padding: 15, borderRadius: 18, borderWidth: 1, borderColor: '#E8EEF2', backgroundColor: '#fff' }, avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: '#EAF7F0' }, avatarText: { fontSize: 22, fontWeight: '800', color: colors.emeraldDark },
  panelTitle: { fontSize: 13, color: colors.navy, fontWeight: '800' }, helper: { color: colors.muted, fontSize: 11, lineHeight: 16 }, label: { color: '#334155', fontSize: 12, fontWeight: '700' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#F0FAF5', borderColor: '#D6F1E1' }, noticeIcon: { color: colors.emeraldDark, fontSize: 23, fontWeight: '800' },
  upload: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: '#DCE4EB', borderStyle: 'dashed', backgroundColor: '#fff' }, uploadIcon: { color: colors.emeraldDark, fontSize: 25, width: 30, textAlign: 'center' }, uploadArrow: { color: colors.muted, fontSize: 24 },
  vehicleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, vehicle: { width: '31.5%', minHeight: 84, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#fff', alignItems: 'flex-start', justifyContent: 'space-between' }, vehicleSelected: { borderColor: colors.emerald, backgroundColor: '#EAF7F0' }, vehicleGlyph: { color: colors.emeraldDark, fontSize: 20, fontWeight: '800' }, vehicleText: { color: '#475569', fontSize: 11, fontWeight: '700' }, vehicleTextSelected: { color: colors.emeraldDark },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, payoutNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#F8FAFC' }, review: { gap: 13 }, reviewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 }, reviewLabel: { color: colors.muted, fontSize: 12 }, reviewValue: { color: colors.navy, fontSize: 12, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
  terms: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 }, checkbox: { width: 21, height: 21, borderWidth: 1.5, borderColor: '#CBD5E1', borderRadius: 6, alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: colors.emerald, borderColor: colors.emerald }, checkmark: { color: colors.navy, fontSize: 13, fontWeight: '900' }, termsText: { flex: 1, color: '#475569', fontSize: 12, lineHeight: 18 },
  footer: { gap: 9, marginTop: 4 }, submitError: { color: colors.error, fontSize: 12, textAlign: 'center' }, footerNote: { textAlign: 'center', color: colors.muted, fontSize: 10 },
});
