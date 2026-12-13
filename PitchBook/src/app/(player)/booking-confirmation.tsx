import { View, Text, TouchableOpacity, ScrollView, StatusBar, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatTimeRange12 } from '@/lib/time';
import { useAppearanceStore } from '@/store/appearanceStore';
import { playerThemes } from '@/theme/playerTheme';
import { formatPitchSide } from '@/lib/pitch';
import { shortBookingReference } from '@/lib/booking-reference';

export default function BookingConfirmation() {
  const appearance = useAppearanceStore((state) => state.appearance);
  const theme = playerThemes[appearance];
  const params = useLocalSearchParams<{
    bookingId?: string;
    ground?: string;
    address?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    amount?: string;
    bookingNumber?: string;
    pitchSide?: string;
  }>();

  const hasValidBooking = Boolean(params.bookingId || params.bookingNumber);

  if (!hasValidBooking) {
    return (
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} className="flex-1 justify-center items-center px-6" style={{ backgroundColor: theme.canvas }}>
        <StatusBar barStyle={appearance === 'dark' ? 'light-content' : 'dark-content'} />
        <View className="w-20 h-20 rounded-full items-center justify-center mb-4" style={{ backgroundColor: theme.surface }}>
          <Ionicons name="alert-circle-outline" size={48} color={theme.muted} />
        </View>
        <Text style={{ fontFamily: 'BigShouldersDisplay_800ExtraBold', fontSize: 30, color: theme.text }} className="text-center">
          No Booking Details Found
        </Text>
        <Text style={{ color: theme.subtle }} className="text-center mt-2 text-sm leading-5">
          We could not find an active confirmed booking for this session. You can check all your active and past reservations in your bookings tab.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.replace('/(player)/bookings')}
          className="mt-6 rounded-full px-8 py-3.5" style={{ backgroundColor: theme.green }}
        >
          <Text className="text-white font-bold">Go to My Bookings</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const bookingDetails = {
    bookingNumber: shortBookingReference(params.bookingNumber),
    ground: params.ground || 'Ground',
    location: params.address || 'Address unavailable',
    date: params.date || 'Date unavailable',
    time: formatTimeRange12(params.startTime, params.endTime),
    type: formatPitchSide(params.pitchSide ? Number(params.pitchSide) : null),
    amount: `PKR ${params.amount || '0'}`,
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true'
          ? `TurfBookPK test booking at ${bookingDetails.ground} on ${bookingDetails.date} at ${bookingDetails.time}. No real ground access is reserved. (Test booking #${bookingDetails.bookingNumber})`
          : `I've booked ${bookingDetails.ground} on ${bookingDetails.date} at ${bookingDetails.time}! Join me! ⚽ (Booking #${bookingDetails.bookingNumber})`,
      });
    } catch {
      // Ignore user dismissal
    }
  };

  const handleBackHome = () => {
    router.replace('/(player)');
  };

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} className="flex-1" style={{ backgroundColor: theme.canvas }}>
      <StatusBar barStyle={appearance === 'dark' ? 'light-content' : 'dark-content'} />
      {process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' && <Text className="mx-5 mt-3 rounded-xl bg-[#3B3017] px-4 py-3 text-center text-[#F8D889]">Closed-test reservation only. No money was collected and this does not grant ground access.</Text>}

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Success Header */}
        <View className="items-center pt-16 px-6">
          <View
            className="w-28 h-28 rounded-full border-[3px] border-[#3DB54A] bg-[#142017] items-center justify-center mb-8"
            style={{ shadowColor: '#3DB54A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 18, elevation: 4 }}
          >
            <Ionicons name="checkmark-circle" size={58} color="#3DB54A" />
          </View>
          <Text style={{ fontFamily: 'BigShouldersDisplay_800ExtraBold', fontSize: 30, letterSpacing: 0.3, color: theme.text }}>{process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' ? 'TEST BOOKING SAVED' : "YOU'RE BOOKED!"}</Text>
          <Text style={{ color: theme.subtle }} className="text-center mt-3 text-[15px]">
            {process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' ? 'This tests the booking flow. No money moved and the ground is not reserved for real play.' : 'Your booking details are saved in My Bookings.'}
          </Text>
        </View>

        {/* Booking Details Card */}
        <View
          className="bg-[#181C16] mx-6 mt-2 rounded-[26px] p-5 border border-[#244A29]"
        >
          <Text style={{ fontFamily: 'SpaceGrotesk_700Bold' }} className="text-[#F8F7F0] text-[18px]">{bookingDetails.ground}</Text>
          <Text className="text-[#AFAFA9] text-base mt-1">{bookingDetails.location} • {bookingDetails.type}</Text>

          <View className="mt-5 pt-5 border-t border-[#30372C] space-y-3">
            <View className="flex-row"><Text className="text-[#AFAFA9] text-base w-20">Date</Text><Text className="text-[#F8F7F0] text-base font-bold flex-1">{bookingDetails.date}</Text></View>
            <View className="flex-row"><Text className="text-[#AFAFA9] text-base w-20">Time</Text><Text className="text-[#F8F7F0] text-base font-bold flex-1">{bookingDetails.time}</Text></View>
            <View className="flex-row"><Text className="text-[#AFAFA9] text-base w-20">Type</Text><Text className="text-[#3DB54A] text-base font-bold flex-1">{bookingDetails.type}</Text></View>
            <View className="flex-row"><Text className="text-[#AFAFA9] text-base w-20">Amount</Text><Text className="text-[#F5A623] text-base font-bold flex-1">{bookingDetails.amount}</Text></View>
          </View>
        </View>

        {/* Action Buttons */}
        <View className="px-6 mt-12 mb-8">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Share booking with squad"
            className="flex-row items-center justify-center bg-[#3DB54A] py-5 rounded-full mb-4"
            style={{ shadowColor: '#3DB54A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 3 }}
            onPress={handleShare}
          >
            <Ionicons name="share-social-outline" size={20} color="white" />
            <Text className="text-white font-bold text-xl ml-2">Share with Squad</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            className="flex-row items-center justify-center py-4 rounded-full"
            onPress={handleBackHome}
          >
            <Text className="text-[#AFAFA9] font-medium text-lg">Back to Home</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
