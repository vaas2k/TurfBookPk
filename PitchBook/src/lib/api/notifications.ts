import { apiRequest } from './client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NotificationPreferences } from '@/lib/notifications';

const REGISTERED_PUSH_TOKEN_KEY = 'turfbookpk.registered-push-token';
const PREFERENCES_KEY = 'pitchbook.notification-preferences';
let registrationInFlight: Promise<void> | null = null;
let signingOut = false;

type ServerNotificationPreferences = { booking_updates: boolean; match_reminders: boolean; vendor_alerts: boolean; promotions: boolean };
function toMobilePreferences(value: ServerNotificationPreferences): NotificationPreferences {
  return { bookingUpdates: value.booking_updates, matchReminders: value.match_reminders, vendorAlerts: value.vendor_alerts, promotions: value.promotions };
}
function toServerPreferences(value: NotificationPreferences): ServerNotificationPreferences {
  return { booking_updates: value.bookingUpdates, match_reminders: value.matchReminders, vendor_alerts: value.vendorAlerts, promotions: value.promotions };
}

export async function getPushPreferences(): Promise<NotificationPreferences> {
  const response = await apiRequest<{ preferences: ServerNotificationPreferences }>('/notifications/preferences');
  const preferences = toMobilePreferences(response.preferences);
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  return preferences;
}

export async function updatePushPreferences(value: NotificationPreferences): Promise<NotificationPreferences> {
  const response = await apiRequest<{ preferences: ServerNotificationPreferences }>('/notifications/preferences', { method: 'PUT', data: toServerPreferences(value) });
  const preferences = toMobilePreferences(response.preferences);
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  return preferences;
}

export interface AppNotification { id: string; type: string; audience?: 'player' | 'vendor' | 'admin'; title: string; message: string; data?: { bookingId?: string; booking_id?: string; paymentId?: string; orderId?: string; order_id?: string; groundId?: string; ground_id?: string; destination?: 'vendor_verification' | 'ground_verification' | 'manager_booking'; area?: string; action?: string } | null; isRead: boolean; createdAt: string; }

export function notificationBookingId(item: AppNotification): string | null {
  const value = item.data?.bookingId ?? item.data?.booking_id;
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export interface NotificationList {
  notifications: AppNotification[];
  unread_count: number;
  pagination: { page: number; limit: number; total: number; has_more: boolean };
}

export async function getNotifications(page = 1, limit = 50, audience?: 'player' | 'vendor'): Promise<NotificationList> {
  return apiRequest<NotificationList>(`/notifications?page=${page}&limit=${limit}${audience ? `&audience=${audience}` : ''}`);
}

export async function listNotifications(): Promise<AppNotification[]> {
  return (await getNotifications()).notifications;
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiRequest(`/notifications/${id}/read`, { method: 'PATCH', data: {} });
}

export async function markAllNotificationsRead(audience?: 'player' | 'vendor'): Promise<void> {
  await apiRequest(`/notifications/read-all${audience ? `?audience=${audience}` : ''}`, { method: 'PATCH', data: {} });
}

export async function registerPushToken(token: string, platform: string): Promise<void> {
  if (signingOut) return;
  const registration = (async () => {
    await apiRequest('/notifications/push-token', { method: 'POST', data: { token, platform } });
    await AsyncStorage.setItem(REGISTERED_PUSH_TOKEN_KEY, token);
  })();
  registrationInFlight = registration;
  try { await registration; }
  finally { if (registrationInFlight === registration) registrationInFlight = null; }
}

export function resumePushRegistration(): void {
  signingOut = false;
}

export async function preparePushTokenForSignOut(): Promise<string | null> {
  signingOut = true;
  await registrationInFlight?.catch(() => undefined);
  return AsyncStorage.getItem(REGISTERED_PUSH_TOKEN_KEY);
}

export async function clearRegisteredPushToken(): Promise<void> {
  await AsyncStorage.removeItem(REGISTERED_PUSH_TOKEN_KEY);
}
