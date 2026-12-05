import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPushPreferences, updatePushPreferences } from '@/lib/api/notifications';
import { clearAllBookingReminders, type NotificationPreferences } from '@/lib/notifications';

const rows: { key: keyof NotificationPreferences; title: string; detail: string }[] = [
  { key: 'bookingUpdates', title: 'Booking updates', detail: 'Confirmations, cancellations and payment status' },
  { key: 'matchReminders', title: 'Match reminders', detail: 'Alerts before your match and when it starts' },
  { key: 'vendorAlerts', title: 'Vendor booking alerts', detail: 'New bookings and paid reserved slots' },
  { key: 'promotions', title: 'Promotions', detail: 'Optional offers and announcements' },
];

export default function NotificationSettingsScreen() {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setPreferences(await getPushPreferences()); }
    catch { setError('Could not load notification settings. Check your connection and try again.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function update(key: keyof NotificationPreferences, value: boolean) {
    if (!preferences || saving) return;
    setSaving(true);
    setError(null);
    try {
      setPreferences(await updatePushPreferences({ ...preferences, [key]: value }));
      if (key === 'matchReminders' && !value) void clearAllBookingReminders().catch(() => undefined);
    } catch { setError('Could not save this setting. Please try again.'); }
    finally { setSaving(false); }
  }

  return <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[#10120F]">
    <View className="flex-row items-center px-5 py-3 border-b border-[#30372B]">
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} className="h-11 w-11 rounded-xl bg-[#242A22] items-center justify-center"><Ionicons name="arrow-back" size={21} color="#F5F5F0" /></Pressable>
      <Text className="text-[#F5F5F0] text-lg font-bold ml-3">Notification settings</Text>
    </View>
    {loading ? <ActivityIndicator className="mt-16" color="#50C15B" /> : <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text className="text-[#AEB5AA] text-sm leading-5 mb-5">Choose which alerts your account receives. Booking and payment records remain available inside the app.</Text>
      {error && <Pressable accessibilityRole="button" onPress={() => void load()} className="bg-[#352321] border border-[#79413C] rounded-xl p-4 mb-4"><Text className="text-[#FFB9B1] text-sm">{error} Tap to retry.</Text></Pressable>}
      {preferences && <View className="rounded-2xl border border-[#30372B] bg-[#1B1F19] overflow-hidden">{rows.map((row, index) => <View key={row.key} className={`min-h-[78px] px-4 py-3 flex-row items-center ${index < rows.length - 1 ? 'border-b border-[#30372B]' : ''}`}><View className="flex-1 pr-3"><Text className="text-[#F5F5F0] text-[15px] font-semibold">{row.title}</Text><Text className="text-[#AEB5AA] text-xs mt-1 leading-4">{row.detail}</Text></View><Switch accessibilityLabel={row.title} accessibilityHint={row.detail} disabled={saving} value={preferences[row.key]} onValueChange={(value) => void update(row.key, value)} trackColor={{ false: '#4A5047', true: '#42B84F' }} thumbColor="#F8FAF5" /></View>)}</View>}
      <Text className="text-[#8E948B] text-xs leading-5 mt-5">You can also change the app’s notification permission in your phone settings.</Text>
    </ScrollView>}
  </SafeAreaView>;
}
