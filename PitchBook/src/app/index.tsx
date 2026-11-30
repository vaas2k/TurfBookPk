import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { useVendorStore } from '@/store/vendorStore';
import { hasSeenOnboarding } from '@/lib/onboarding';

export default function SplashScreen() {
  const { isAuthenticated, isNewUser, isLoading, user, lastMode } = useAuthStore();
  const { isVendor } = useVendorStore();
  const [onboardingReady, setOnboardingReady] = useState(false);
  const [onboardingSeen, setOnboardingSeen] = useState(false);
  const [fade] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.94));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 8, tension: 45, useNativeDriver: true }),
    ]).start();
    hasSeenOnboarding().then(seen => { setOnboardingSeen(seen); setOnboardingReady(true); });
  }, [fade, scale]);

  useEffect(() => {
    if (isLoading || !onboardingReady) return;
    const timer = setTimeout(() => {
      if (!isAuthenticated && !onboardingSeen) router.replace('/(auth)/onboarding');
      else if (isAuthenticated && user) {
        if (lastMode === 'vendor' && isVendor) router.replace('/(vendor)');
        else if (isNewUser) router.replace('/(auth)/profile-setup');
        else router.replace('/(player)');
      } else router.replace('/(auth)/phone-input');
    }, 2000);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isNewUser, isLoading, isVendor, lastMode, user, onboardingReady, onboardingSeen]);

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <StatusBar style="light" />
    <View style={styles.lineOne}/><View style={styles.lineTwo}/><View style={styles.circle}/>
    <Animated.View style={[styles.content, { opacity: fade, transform: [{ scale }] }]}>
      <Image source={require('../../assets/images/turfbook-logo.png')} style={styles.logo} resizeMode="contain" />
      <View style={styles.wordmark}><Text style={[styles.title, styles.green]}>TURF</Text><Text style={styles.title}>BOOKPK</Text></View>
      <Text style={styles.subtitle}>Find your ground. Book your game.</Text>
    </Animated.View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#11130F',justifyContent:'center',alignItems:'center',overflow:'hidden'},
  content:{alignItems:'center',marginTop:-12,zIndex:1},
  logo:{width:120,height:120,marginBottom:10},
  wordmark:{flexDirection:'row',alignItems:'center'},
  title:{color:'#FFFFFF',fontSize:50,lineHeight:55,fontFamily:'BigShouldersDisplay_800ExtraBold'},
  green:{color:'#38AF4A'},
  subtitle:{color:'#A5A7A1',fontSize:14,fontFamily:'SpaceGrotesk_500Medium',marginTop:12},
  lineOne:{position:'absolute',height:1,width:'140%',backgroundColor:'#1C281B',transform:[{rotate:'24deg'}],top:'35%'},
  lineTwo:{position:'absolute',height:1,width:'120%',backgroundColor:'#192419',transform:[{rotate:'-62deg'}],bottom:'28%'},
  circle:{position:'absolute',width:124,height:124,borderRadius:62,borderWidth:1,borderColor:'#1C281B',right:-32,top:'8%'},
});
