import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { markOnboardingSeen } from '@/lib/onboarding';

const slides = [
  { title: 'GROUNDS NEAR YOU, LIVE', body: 'See real-time availability at verified grounds in your city — no more calling around.', image: require('../../../assets/images/onboarding-discovery.png'), crop: { x: 24, y: 110, width: 342, height: 340 } },
  { title: 'BOOK IN SECONDS', body: 'Pick your ground, choose a slot, pay via JazzCash or Easypaisa — done.', image: require('../../../assets/images/onboarding-booking.png'), crop: { x: 35, y: 133, width: 320, height: 295 } },
  { title: 'RALLY YOUR SQUAD', body: 'Create teams, invite friends, and split costs — all inside the app.', image: require('../../../assets/images/onboarding-community.png'), crop: { x: 24, y: 110, width: 342, height: 340 } },
] as const;

export default function Onboarding() {
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const { width, height } = useWindowDimensions();
  const slide = slides[index];
  const compact = height < 730;
  const scale = Math.min(1, (width - (index === 1 ? 70 : 48)) / slide.crop.width, compact ? 0.82 : 1);
  async function change(next: number) {
    if (next >= slides.length) {
      await markOnboardingSeen();
      router.replace('/(auth)/phone-input');
      return;
    }
    Animated.timing(fade, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
      setIndex(next);
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    });
  }
  return <SafeAreaView style={s.safe} edges={['top','bottom']}>
    <View style={s.header}><View style={s.brandRow}><Image source={require('../../../assets/images/logo/trufbookPK-resize.png')} style={s.brandLogo} resizeMode="contain" accessibilityLabel="TurfBookPK logo" /><Text style={s.brand}><Text style={s.green}>TURF</Text>BOOKPK</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Skip onboarding" onPress={() => void change(3)} style={s.skipButton}><Text style={s.skip}>Skip</Text></Pressable></View>
    <Animated.View style={[s.content,{opacity:fade}]}>
      <View style={s.artArea}><View style={[s.artCrop,{width:slide.crop.width*scale,height:slide.crop.height*scale,borderRadius:index===1?21:26}]}><Image source={slide.image} resizeMode="stretch" accessibilityLabel={index===0?'Floodlit football ground':index===1?'Example ground booking and available slot':'Football team celebrating together'} style={{position:'absolute',width:390*scale,height:844*scale,left:-slide.crop.x*scale,top:-slide.crop.y*scale}} /></View></View>
      <View style={[s.panel,compact&&s.compactPanel]}>
        <Text style={s.heading} adjustsFontSizeToFit numberOfLines={1}>{slide.title}</Text><Text style={s.body}>{slide.body}</Text>
        {index===2?<View style={s.lastControls}><View style={s.dots}>{slides.map((_,i)=><View key={i} style={[s.dot,i===index&&s.dotActive]}/>)}</View><Pressable accessibilityRole="button" accessibilityLabel="Get started" onPress={() => void change(3)} style={s.fullButton}><Text style={s.buttonText}>Get Started</Text></Pressable></View>:<View style={s.controls}><View style={s.dots}>{slides.map((_,i)=><View key={i} style={[s.dot,i===index&&s.dotActive]}/>)}</View><Pressable accessibilityRole="button" accessibilityLabel="Next onboarding screen" onPress={() => void change(index+1)} style={s.nextButton}><Text style={s.buttonText}>Next</Text><Ionicons name="chevron-forward" size={17} color="#FFFFFF"/></Pressable></View>}
      </View>
    </Animated.View>
  </SafeAreaView>;
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:'#11130F'},header:{height:48,paddingHorizontal:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#11130F'},brandRow:{flexDirection:'row',alignItems:'center'},brandLogo:{width:27,height:27,marginRight:6},brand:{color:'#FFFFFF',fontSize:19,fontFamily:'BigShouldersDisplay_800ExtraBold'},green:{color:'#3AAE4A'},skipButton:{minWidth:44,minHeight:44,alignItems:'flex-end',justifyContent:'center'},skip:{color:'#A4A7A1',fontFamily:'SpaceGrotesk_500Medium',fontSize:14},content:{flex:1,justifyContent:'space-between'},artArea:{flex:1,justifyContent:'flex-start',alignItems:'center',paddingTop:30,overflow:'hidden'},artCrop:{overflow:'hidden'},panel:{minHeight:250,backgroundColor:'#1A1D17',borderTopLeftRadius:32,borderTopRightRadius:32,borderTopWidth:1,borderColor:'#242A21',paddingHorizontal:24,paddingTop:25,paddingBottom:18},compactPanel:{minHeight:226,paddingTop:18},heading:{color:'#F8F8F4',fontFamily:'BigShouldersDisplay_800ExtraBold',fontSize:35,lineHeight:40},body:{color:'#A4A7A1',fontFamily:'SpaceGrotesk_400Regular',fontSize:14,lineHeight:23,marginTop:10,minHeight:52},controls:{marginTop:22,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},lastControls:{marginTop:13,alignItems:'center',gap:26},dots:{flexDirection:'row',alignItems:'center',gap:8},dot:{width:8,height:8,borderRadius:4,backgroundColor:'#51564D'},dotActive:{width:24,backgroundColor:'#38AF4A'},nextButton:{minWidth:110,minHeight:48,paddingHorizontal:22,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,borderRadius:30,backgroundColor:'#39AF4A'},fullButton:{width:'100%',minHeight:49,alignItems:'center',justifyContent:'center',borderRadius:28,backgroundColor:'#39AF4A'},buttonText:{color:'#FFFFFF',fontFamily:'SpaceGrotesk_700Bold',fontSize:14}
});
