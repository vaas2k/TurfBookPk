import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

interface ToastProps {
  message: string | null;
  tone?: 'error' | 'success' | 'info';
  onHide: () => void;
}

export function Toast({ message, tone = 'info', onHide }: ToastProps) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onHide, 3200);
    return () => clearTimeout(timer);
  }, [message, onHide]);

  if (!message) return null;
  const background = tone === 'error' ? '#B42318' : tone === 'success' ? '#16794A' : '#1A1A2E';
  return <View accessibilityRole="alert" className="absolute left-4 right-4 z-50 rounded-2xl px-4 py-3 flex-row items-center" style={{ top: Math.max(insets.top, 12) + 8, backgroundColor: background, elevation: 12, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10 }}><Ionicons name={tone === 'error' ? 'alert-circle-outline' : tone === 'success' ? 'checkmark-circle-outline' : 'information-circle-outline'} size={20} color="#FFFFFF" /><Text className="text-white text-sm font-medium flex-1 ml-3">{message}</Text></View>;
}
