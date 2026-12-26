import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { getVendorBookings } from '@/lib/api/bookings';
import { formatTimeRange12 } from '@/lib/time';
import { splitVendorSchedule } from '@/lib/vendor-schedule';
import type { BookingProfile } from '@/types/booking';
import { Toast } from '@/components/ui/toast';

export default function VendorUpcoming() {
  const [bookings, setBookings] = useState<BookingProfile[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getVendorBookings(1);
      setBookings(result.bookings);
      setPage(1);
      setHasMore(result.pagination.has_more);
      setNow(Date.now());
    } catch (error: any) { setToast(error?.message || 'Unable to load bookings.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [load]));
  const loadMore = async () => {
    if (!hasMore || loading || moreLoading) return;
    setMoreLoading(true);
    try {
      const result = await getVendorBookings(page + 1);
      setBookings((current) => [...current, ...result.bookings]);
      setPage(result.pagination.page);
      setHasMore(result.pagination.has_more);
    } catch (error: any) { setToast(error?.message || 'Unable to load more bookings.'); }
    finally { setMoreLoading(false); }
  };
  const { active, ended } = splitVendorSchedule(bookings, now);
  const rows: ({ kind: 'header'; title: string; id: string } | { kind: 'booking'; booking: BookingProfile; id: string })[] = [
    { kind: 'header', title: `Current & upcoming · ${active.length}`, id: 'active' },
    ...active.map((booking) => ({ kind: 'booking' as const, booking, id: booking.id })),
    { kind: 'header', title: `Ended · needs completion · ${ended.length}`, id: 'ended' },
    ...ended.map((booking) => ({ kind: 'booking' as const, booking, id: booking.id })),
  ];
  return <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[#10120F]">
    <View className="px-5 pt-3 pb-4 flex-row items-center"><TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to dashboard" onPress={() => router.back()} className="h-11 w-11 items-center justify-center"><Ionicons name="chevron-back" size={26} color="#F5F5F0" /></TouchableOpacity><Text className="ml-2 text-[#F5F5F0] text-xl font-bold">Booking schedule</Text></View>
    <FlatList data={rows} keyExtractor={(item) => item.id} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor="#57CC63" />} onEndReached={() => void loadMore()} onEndReachedThreshold={0.4} ListFooterComponent={moreLoading ? <ActivityIndicator color="#57CC63" /> : undefined} renderItem={({ item }) => item.kind === 'header' ? <Text className="text-[#A8C9AC] font-bold text-sm mt-5 mb-3">{item.title}</Text> : <TouchableOpacity accessibilityRole="button" accessibilityLabel={`View booking at ${item.booking.ground_title}`} onPress={() => router.push({ pathname: '/(vendor)/booking/[id]', params: { id: item.booking.id } })} className="bg-[#1B1F19] border border-[#30372B] rounded-2xl p-4 mb-3"><View className="flex-row justify-between"><Text className="text-[#F5F5F0] font-bold flex-1" numberOfLines={1}>{item.booking.ground_title}</Text><Ionicons name="chevron-forward" size={19} color="#92978F" /></View><Text className="text-[#75D67E] mt-2">{item.booking.date} · {formatTimeRange12(item.booking.start_time, item.booking.end_time)}</Text><Text className="text-[#AFAFA9] text-xs mt-1">{item.booking.pitch_name || 'Pitch'} · {item.booking.player_name || 'Player'}</Text></TouchableOpacity>} />
    <Toast message={toast} tone="error" onHide={() => setToast(null)} />
  </SafeAreaView>;
}
