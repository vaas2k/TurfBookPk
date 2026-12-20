import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { createGroundPitch, listGroundPitches, updateGroundPitch, type Pitch } from '@/lib/api/vendors';
import { goBackOrReplace } from '@/lib/navigation';
import { Toast } from '@/components/ui/toast';

export default function GroundPitches() {
  const { id, title, setup } = useLocalSearchParams<{ id: string; title?: string; setup?: string }>();
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [name, setName] = useState('');
  const [side, setSide] = useState<7 | 9 | 11>(7);
  const [combined, setCombined] = useState(false);
  const [sources, setSources] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const load = useCallback(async () => { if (id) setPitches(await listGroundPitches(id)); }, [id]);
  useEffect(() => { void load().catch(() => setToast('Could not load pitches.')); }, [load]);
  const availableSources = pitches.filter((pitch) => pitch.side === 7 && pitch.kind === 'independent' && pitch.is_active !== false);
  const save = async () => {
    if (!id || busy) return;
    if (!name.trim()) return setToast('Give this pitch a name, such as Pitch A.');
    if (combined && sources.length !== 2) return setToast('Choose exactly two 7 a-side pitches to combine.');
    setBusy(true);
    try {
      const created = await createGroundPitch(id, { name: name.trim(), side, kind: combined ? 'combined' : 'independent', component_pitch_ids: combined ? sources : [] });
      setName(''); setSources([]); setCombined(false); await load();
      router.push({ pathname: '/(vendor)/setup-schedule', params: { id, pitchId: created.id, title: `${created.name} · ${title || ''}` } });
    } catch (error: any) { setToast(error?.message || 'Could not add pitch.'); }
    finally { setBusy(false); }
  };
  const changeInitialPitch = async (pitch: Pitch, nextSide: 7 | 9 | 11) => {
    if (!id) return;
    try { await updateGroundPitch(id, pitch.id, { side: nextSide }); await load(); }
    catch (error: any) { setToast(error?.message || 'Could not change pitch size.'); }
  };
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} className="flex-1 bg-[#10120F]">
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView className="flex-1 px-6" contentContainerStyle={{ paddingBottom: 36 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <View className="flex-row items-center pt-5 pb-5"><TouchableOpacity accessibilityLabel="Go back" onPress={() => goBackOrReplace('/(vendor)/grounds')} className="w-11 h-11 justify-center"><Ionicons name="chevron-back" color="#F5F5F0" size={26} /></TouchableOpacity><Text className="text-[#F5F5F0] text-2xl font-bold flex-1">Pitches</Text></View>
      <Text className="text-[#AFAFA9] text-base mb-6">Add each playing area at {title || 'your ground'}. Every pitch gets its own booking times and price.</Text>
      {pitches.map((pitch, index) => <View key={pitch.id} className="bg-[#1B1F19] border border-[#30372B] rounded-2xl p-5 mb-3">
        <Text className="text-[#F5F5F0] text-xl font-bold">{pitch.name} · {pitch.side} a-side</Text>
        <Text className="text-[#AFAFA9] mt-1">{pitch.kind === 'combined' ? 'Uses two 7 a-side pitches' : 'Separate playing area'}</Text>
        {index === 0 && pitch.kind === 'independent' && <View className="flex-row mt-3">{([7,9,11] as const).map((value) => <TouchableOpacity key={value} onPress={() => void changeInitialPitch(pitch, value)} className={`px-3 py-2 rounded-full border mr-2 ${pitch.side === value ? 'border-[#57CC63]' : 'border-[#454B42]'}`}><Text className="text-[#E5E7E0]">{value} a-side</Text></TouchableOpacity>)}</View>}
        <TouchableOpacity accessibilityRole="button" onPress={() => router.push({ pathname: '/(vendor)/setup-schedule', params: { id, pitchId: pitch.id, title: `${pitch.name} · ${title || ''}` } })} className="bg-[#23432A] rounded-full px-5 py-3 mt-4 self-start"><Text className="text-[#75D67E] font-bold">Set booking times</Text></TouchableOpacity>
      </View>)}
      <View className="bg-[#1B251B] border border-[#315536] rounded-2xl p-5 mt-4">
        <Text className="text-[#F5F5F0] text-xl font-bold">Add a playing pitch</Text>
        <Text className="text-[#A8C9AC] text-sm mt-1 mb-4">Choose its size and setup. You will set its booking times after adding it.</Text>
        <Text className="text-[#75D67E] font-bold mb-2">1  NAME THIS PITCH</Text>
        <TextInput accessibilityLabel="Pitch name" value={name} onChangeText={setName} placeholder="For example, Pitch B" placeholderTextColor="#858B80" className="bg-[#101510] border border-[#455A43] rounded-xl px-4 py-3 text-[#F5F5F0] text-base" />
        <Text className="text-[#75D67E] font-bold mt-5 mb-2">2  CHOOSE PITCH SIZE</Text>
        <View className="flex-row flex-wrap">{([7,9,11] as const).map((value) => <TouchableOpacity key={value} accessibilityRole="radio" accessibilityState={{ selected: side === value }} onPress={() => { setSide(value); if (value === 7) { setCombined(false); setSources([]); } }} className={`min-h-[54px] min-w-[90px] px-4 py-3 rounded-xl mr-2 mb-2 border items-center justify-center ${side === value ? 'border-[#57CC63] bg-[#42B84F]' : 'border-[#596257] bg-[#101510]'}`}><Text className={side === value ? 'text-[#102110] font-bold' : 'text-[#F5F5F0] font-bold'}>{value} a-side</Text></TouchableOpacity>)}</View>
        {side !== 7 && <View className="mt-3"><Text className="text-[#75D67E] font-bold mb-2">3  HOW IS THIS PITCH MADE?</Text>{[false,true].map((value) => <TouchableOpacity key={String(value)} accessibilityRole="radio" accessibilityState={{ selected: combined === value }} onPress={() => { setCombined(value); setSources([]); }} className={`rounded-xl border p-4 mb-2 flex-row items-center ${combined === value ? 'border-[#57CC63] bg-[#17301B]' : 'border-[#596257] bg-[#101510]'}`}><Ionicons name={combined === value ? 'radio-button-on' : 'radio-button-off'} size={22} color={combined === value ? '#75D67E' : '#92978F'} /><View className="flex-1 ml-3"><Text className="text-[#F5F5F0] font-bold">{value ? 'Combine two 7 a-side pitches' : 'Separate large pitch'}</Text><Text className="text-[#AFAFA9] text-xs mt-1">{value ? 'Booking this pitch blocks both smaller pitches at the same time.' : 'This pitch has its own space and does not block other pitches.'}</Text></View></TouchableOpacity>)}</View>}
        {combined && <View className="mt-2"><Text className="text-[#75D67E] font-bold mb-1">4  CHOOSE TWO SMALLER PITCHES</Text><Text className="text-[#AFAFA9] text-xs mb-3">Selected {sources.length} of 2</Text>{availableSources.map((pitch) => <TouchableOpacity key={pitch.id} accessibilityRole="checkbox" accessibilityState={{ checked: sources.includes(pitch.id) }} onPress={() => setSources((current) => current.includes(pitch.id) ? current.filter((id) => id !== pitch.id) : current.length < 2 ? [...current, pitch.id] : current)} className={`rounded-xl border p-4 mb-2 flex-row items-center ${sources.includes(pitch.id) ? 'border-[#57CC63] bg-[#17301B]' : 'border-[#596257] bg-[#101510]'}`}><Ionicons name={sources.includes(pitch.id) ? 'checkbox' : 'square-outline'} size={22} color={sources.includes(pitch.id) ? '#75D67E' : '#92978F'} /><Text className="text-[#F5F5F0] font-bold ml-3">{pitch.name}</Text></TouchableOpacity>)}{availableSources.length < 2 && <Text className="text-[#F4BA69] text-xs">Add two separate 7 a-side pitches first.</Text>}</View>}
        <View className="rounded-xl bg-[#101510] border border-[#455A43] p-4 mt-4"><Text className="text-[#F5F5F0] font-bold">Next: set booking times</Text><Text className="text-[#AFAFA9] text-xs mt-1">After adding {name.trim() || 'this pitch'}, you will choose its hours, booking slots and price.</Text></View>
        <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void save()} className="bg-[#42B84F] rounded-full py-4 items-center mt-4"><Text className="text-[#102110] font-bold">{busy ? 'Saving…' : 'Add pitch and continue'}</Text></TouchableOpacity>
      </View>
      {setup === '1' && <TouchableOpacity accessibilityRole="button" onPress={() => router.replace({ pathname: '/(vendor)/ground-verification', params: { id } })} className="border border-[#57CC63] rounded-full py-4 items-center mt-6"><Text className="text-[#75D67E] font-bold">Continue to ground verification</Text></TouchableOpacity>}
    </ScrollView></KeyboardAvoidingView><Toast message={toast} tone="error" onHide={() => setToast(null)} />
  </SafeAreaView>;
}
