import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';

const API_ROOT = (process.env.EXPO_PUBLIC_DELIVERY_API_URL || 'http://127.0.0.1:8001/api/v1/delivery').replace(/\/+$/, '');
const TOKEN_KEY = 'bizverse-go-partner-access-token';
const PROFILE_KEY = 'bizverse-go-partner-profile';

export type PartnerSession = {
  access_token: string;
  expires_at: string;
  partner_id: string;
  display_name: string;
  mobile: string;
  verification_status: string;
};

export type DeliveryOffer = {
  assignment_id: string;
  request_id: string;
  store_display_name: string;
  pickup_latitude: number;
  pickup_longitude: number;
  approximate_dropoff_area: string;
  pickup_distance_km: number | string;
  delivery_distance_km: number | string;
  estimated_duration_minutes: number | string;
  estimated_partner_earnings: number | string;
  currency: string;
  package_type: string;
  package_count: number;
  payment_mode: string;
  expires_at: string;
};

export type PartnerDelivery = {
  id: string;
  external_order_id: string;
  store_display_name: string;
  pickup_address: string;
  dropoff_address: string;
  dropoff_area: string;
  state: string;
  package_count: number;
  package_weight_kg: number;
  package_type: string;
  payment_mode: string;
  partner_earnings: number;
  currency: string;
};

let accessToken: string | null = null;

export async function getPartnerToken() {
  if (accessToken) return accessToken;
  accessToken = await SecureStore.getItemAsync(TOKEN_KEY);
  return accessToken;
}

export async function savePartnerSession(session: PartnerSession) {
  accessToken = session.access_token;
  await SecureStore.setItemAsync(TOKEN_KEY, session.access_token);
  await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify({ display_name: session.display_name, mobile: session.mobile, verification_status: session.verification_status }));
}

export async function getPartnerProfile() {
  const profile = await SecureStore.getItemAsync(PROFILE_KEY);
  return profile ? JSON.parse(profile) as Pick<PartnerSession, 'display_name' | 'mobile' | 'verification_status'> : null;
}

export async function clearPartnerSession() {
  accessToken = null;
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(PROFILE_KEY);
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getPartnerToken();
  const response = await fetch(`${API_ROOT}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = body?.detail;
    const message = typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((item) => item.msg).join(', ') : 'Delivery service is unavailable.';
    throw new Error(message);
  }
  return body as T;
}

export async function loginPartner(mobile: string, password: string) {
  const session = await api<PartnerSession>('/auth/partner/login', { method: 'POST', body: JSON.stringify({ mobile, password }) });
  await savePartnerSession(session);
  return session;
}

export async function applyPartner(input: { display_name: string; mobile: string; password: string; vehicle_type: string }) {
  const session = await api<PartnerSession>('/auth/partner/apply', { method: 'POST', body: JSON.stringify(input) });
  await savePartnerSession(session);
  return session;
}

export const getOffers = () => api<DeliveryOffer[]>('/partners/me/offers');
export const acceptOffer = (assignmentId: string) => api<PartnerDelivery>(`/offers/${encodeURIComponent(assignmentId)}/accept`, { method: 'POST' });
export const rejectOffer = (assignmentId: string) => api<void>(`/offers/${encodeURIComponent(assignmentId)}/reject`, { method: 'POST' });
export const getActiveDelivery = () => api<PartnerDelivery>('/partners/me/delivery');
export const updateDelivery = (requestId: string, state: string, verificationCode?: string) => api<PartnerDelivery>(`/requests/${encodeURIComponent(requestId)}/status`, { method: 'POST', body: JSON.stringify({ state, verification_code: verificationCode }) });
export const getWallet = () => api<Record<string, unknown>>('/partners/me/wallet');
export const getEarnings = (days = 7) => api<Record<string, unknown>>(`/partners/me/earnings?days=${days}`);
export const requestSettlement = (amount: number) => api<Record<string, unknown>>('/partners/me/settlements', {
  method: 'POST',
  headers: { 'Idempotency-Key': `partner-settlement:${Date.now()}` },
  body: JSON.stringify({ amount }),
});

export async function setPartnerOnline(isOnline: boolean) {
  if (!isOnline) return api('/partners/me/availability', { method: 'PUT', body: JSON.stringify({ is_online: false }) });
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') throw new Error('Allow location access to go online and receive nearby deliveries.');
  const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  await api('/partners/me/availability', { method: 'PUT', body: JSON.stringify({ is_online: true }) });
  try {
    return await updatePartnerLocation(location.coords.latitude, location.coords.longitude, location.coords.accuracy ?? 50);
  } catch (error) {
    await api('/partners/me/availability', { method: 'PUT', body: JSON.stringify({ is_online: false }) }).catch(() => undefined);
    throw error;
  }
}

export async function updatePartnerLocation(latitude: number, longitude: number, accuracyMeters: number) {
  return api('/partners/me/location', {
    method: 'POST',
    body: JSON.stringify({ latitude, longitude, accuracy_meters: Math.max(1, Math.round(accuracyMeters)), recorded_at: new Date().toISOString() }),
  });
}

export function watchPartnerLocation(onError: (error: Error) => void) {
  let subscription: Location.LocationSubscription | null = null;
  let cancelled = false;
  void (async () => {
    try {
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 45_000, distanceInterval: 75 },
        (position) => {
          void updatePartnerLocation(position.coords.latitude, position.coords.longitude, position.coords.accuracy ?? 50).catch(onError);
        },
      );
      if (cancelled) subscription.remove();
    } catch (error) {
      onError(error instanceof Error ? error : new Error('Location updates are unavailable.'));
    }
  })();
  return () => {
    cancelled = true;
    subscription?.remove();
  };
}
