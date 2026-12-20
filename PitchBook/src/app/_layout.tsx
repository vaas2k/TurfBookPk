import { Slot , useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, ActivityIndicator, Text , Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import {useVendorStore} from '@/store/vendorStore';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black } from '@expo-google-fonts/inter';
import { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { BigShouldersDisplay_700Bold, BigShouldersDisplay_800ExtraBold } from '@expo-google-fonts/big-shoulders-display';
import { getApiConfigurationError } from '@/lib/api/client';
import { AppDialogHost, appDialog } from '@/components/ui/app-dialog';
import { useAppearanceStore } from '@/store/appearanceStore';
import { colorScheme } from 'nativewind';
import { listenForNotificationResponses, registerForPushNotifications } from '@/lib/notifications';
import { getPushPreferences, registerPushToken } from '@/lib/api/notifications';
import { preloadHomeFeedCache } from '@/lib/home-feed-cache';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { DarkTheme, ThemeProvider } from 'expo-router/react-navigation';

//@ts-ignore
import '../global.css';

const TextWithDefaults = Text as typeof Text & { defaultProps?: { style?: unknown } };
TextWithDefaults.defaultProps = {
  ...TextWithDefaults.defaultProps,
  style: [{ fontFamily: 'SpaceGrotesk_400Regular' }, TextWithDefaults.defaultProps?.style],
};

const turfBookNavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#3DB54A',
    background: '#10120F',
    card: '#181C16',
    text: '#F8F7F0',
    border: '#30372B',
    notification: '#DC2626',
  },
};

export default function RootLayout() {
  const configurationError = getApiConfigurationError();
  const { checkAuth } = useAuthStore();
  const currentUser = useAuthStore((state) => state.user);
  const currentRole = useAuthStore((state) => state.role);
  const router = useRouter();
  const { checkVendorStatus } = useVendorStore();
  const [isReady, setIsReady] = useState(false);
  const appearance = useAppearanceStore((state) => state.appearance);

  useEffect(() => {
    colorScheme.set(appearance);
  }, [appearance]);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    BigShouldersDisplay_700Bold,
    BigShouldersDisplay_800ExtraBold,
  });

  useEffect(() => {
    if (configurationError) {
      setIsReady(true);
      return;
    }
    const init = async () => {
      try {
        await checkAuth();
        const currentUser = useAuthStore.getState().user;
        if (currentUser) {
          await Promise.all([
            checkVendorStatus(currentUser.id),
            preloadHomeFeedCache(),
          ]);
        }
      } finally {
        setIsReady(true);
      }
    };
    init();
  }, [checkAuth, checkVendorStatus, configurationError]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    void getPushPreferences().catch(() => undefined);
    void registerForPushNotifications().then(async (token) => {
      if (active && useAuthStore.getState().isAuthenticated && token) await registerPushToken(token, Platform.OS);
    }).catch(() => undefined);
    const stopListening = listenForNotificationResponses((data) => { void (async () => {
      const targetMode = data.destination === 'ground_verification' ? 'vendor'
        : data.destination === 'vendor_verification' || data.destination === 'manager_booking' ? 'player'
        : data.audience === 'vendor' || data.audience === 'player' ? data.audience : currentRole;
      if (targetMode && targetMode !== currentRole) {
        const result = targetMode === 'vendor'
          ? await useAuthStore.getState().switchToVendor()
          : await useAuthStore.getState().switchToPlayer();
        if (result.error) { appDialog.alert('Unable to open notification', result.error.message); return; }
      }
      if (data.paymentId && targetMode !== 'vendor') {
        router.push({ pathname: '/(player)/payment-instructions', params: { paymentId: data.paymentId } } as never);
        return;
      }
      if (data.destination === 'vendor_verification') {
        router.push('/(player)/profile?openVendorVerification=1' as never);
        return;
      }
      if (data.destination === 'ground_verification') {
        router.push({ pathname: '/(vendor)/ground-verification', params: { id: data.groundId || data.ground_id || '' } } as never);
        return;
      }
      const bookingId = data.bookingId;
      if (!bookingId) return;
      if (data.destination === 'manager_booking') {
        router.push({ pathname: '/(player)/manager-booking', params: { id: bookingId } } as never);
        return;
      }
      if (data.destination === 'match_hub' && targetMode !== 'vendor') {
        router.push({ pathname: '/(player)/match-hub/[id]', params: { id: bookingId } } as never);
        return;
      }
      const group = targetMode === 'vendor' ? 'vendor' : 'player';
      router.push(`/(${group})/booking/${bookingId}` as never);
    })(); });
    return () => { active = false; stopListening(); };
  }, [currentRole, currentUser, router]);

  if (configurationError) {
    return (
      <SafeAreaProvider>
        <View className="flex-1 items-center justify-center bg-white px-8" accessibilityRole="alert">
          <Text className="text-xl font-bold text-[#1A1A2E] text-center">App configuration required</Text>
          <Text className="text-[#737373] text-center mt-3 leading-6">{configurationError}</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!fontsLoaded || !isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-[#10120F]">
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#10120F' }}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: '#10120F' }}>
        <ThemeProvider value={turfBookNavigationTheme}>
          <BottomSheetModalProvider>
            <StatusBar style="light" />
            <Slot />
            <AppDialogHost />
          </BottomSheetModalProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
