export type NotificationPreferences = {
  booking_updates: boolean;
  match_reminders: boolean;
  vendor_alerts: boolean;
  promotions: boolean;
};

export const defaultNotificationPreferences: NotificationPreferences = {
  booking_updates: true,
  match_reminders: true,
  vendor_alerts: true,
  promotions: false,
};

export function parseNotificationPreferences(value: unknown): NotificationPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Notification preferences must be an object');
  const input = value as Record<string, unknown>;
  const keys = Object.keys(defaultNotificationPreferences) as (keyof NotificationPreferences)[];
  if (Object.keys(input).some((key) => !keys.includes(key as keyof NotificationPreferences))) throw new Error('Unknown notification preference');
  for (const key of keys) if (typeof input[key] !== 'boolean') throw new Error(`${key} must be true or false`);
  return input as NotificationPreferences;
}

export function pushPreferenceFor(type: string, title: string): keyof NotificationPreferences | null {
  if (type === 'promotion') return 'promotions';
  if (type === 'booking') {
    if (title === 'Your match is starting now' || title === 'Match reminder' || title === 'Your slot is starting now') return 'match_reminders';
    if (title === 'New booking' || title === 'Recurring slot paid') return 'vendor_alerts';
    return 'booking_updates';
  }
  if (type === 'payment') return 'booking_updates';
  return null;
}
