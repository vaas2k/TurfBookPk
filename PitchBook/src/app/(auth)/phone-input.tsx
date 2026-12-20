import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, StyleSheet, ScrollView, Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { appDialog } from '@/components/ui/app-dialog';

export default function PhoneInputScreen() {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { sendOTP, error, clearError } = useAuthStore();

  useEffect(() => {
    if (error) clearError();
  }, [phone, error, clearError]);

  const formatPhone = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 7) return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
    if (cleaned.length <= 10) {
      return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 7)} ${cleaned.slice(7, 10)}`;
    }
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 7)} ${cleaned.slice(7, 10)}`;
  };

  const handlePhoneChange = (text: string) => {
    // iOS may offer a saved number as +92 3xx... or 03xx....
    const digits = text.replace(/\D/g, '');
    const numericOnly = digits.startsWith('0092') && digits.length > 10 ? digits.slice(4)
      : digits.startsWith('92') && digits.length > 10
      ? digits.slice(2)
      : digits.startsWith('0') && digits.length > 10 ? digits.slice(1) : digits;
    if (numericOnly.length <= 10) {
      setPhone(formatPhone(numericOnly));
    }
  };

  const handleSendCode = async () => {
    const cleanPhone = phone.replace(/\s/g, '');

    if (cleanPhone.length < 10) {
      appDialog.alert('Invalid Number', 'Please enter a valid 10-digit phone number');
      return;
    }
    const closedTest = process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true';
    const normalizedEmail = email.trim().toLowerCase();
    if (closedTest && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      appDialog.alert('Invalid Email', 'Enter an email address to receive your test login code.');
      return;
    }

    setIsLoading(true);
    const { error: sendError } = await sendOTP(`92${cleanPhone}`, closedTest ? normalizedEmail : undefined);
    setIsLoading(false);

    if (sendError) {
      appDialog.alert('Error', sendError.message);
    } else {
      router.push({
        pathname: '/(auth)/otp-verification',
        params: { phone: cleanPhone, ...(closedTest ? { email: normalizedEmail } : {}) }
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Image source={require('../../../assets/images/logo/trufbookPK-resize.png')} style={{ width: 48, height: 48 }} resizeMode="contain" accessibilityLabel="TurfBookPK logo" />
            </View>
            <Text style={styles.title}>Welcome to TurfBookPK</Text>
            <Text style={styles.subtitle}>
              Enter your phone number to continue
            </Text>
            {process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' && <Text style={styles.subtitle}>Closed test: enter your phone and email. We will lock them together after you verify the code.</Text>}
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.inputWrapper}>
              <View style={styles.prefixContainer}>
                <Text style={styles.prefixText}>+92</Text>
              </View>
              <View style={styles.divider} />
              <TextInput
                accessibilityLabel="Pakistani phone number"
                accessibilityHint="Enter your 10 digit mobile number without the country code"
                style={styles.input}
                placeholder="331 5139044"
                placeholderTextColor="#64748B"
                value={phone}
                onChangeText={handlePhoneChange}
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                maxLength={13}
                autoFocus={Platform.OS === 'ios'}
                editable={!isLoading}
                keyboardAppearance="dark"
              />
            </View>
            {process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' && <View style={{ marginTop: 20 }}><Text style={styles.label}>Email for test code</Text><View style={styles.inputWrapper}><TextInput accessibilityLabel="Email for test login code" style={styles.input} placeholder="you@example.com" placeholderTextColor="#64748B" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" value={email} onChangeText={setEmail} editable={!isLoading} /></View></View>}
            
            {error && (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Ionicons name="alert-circle-outline" size={16} color="#F43F5E" />
                <Text style={styles.errorText}>{error.message}</Text>
              </View>
            )}

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Continue with phone number"
              accessibilityState={{ disabled: isLoading, busy: isLoading }}
              style={styles.primaryButton}
              onPress={handleSendCode}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>{process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' ? 'Email My Code' : 'Continue with Phone'}</Text>
              )}
            </TouchableOpacity>

            {/* Google/Apple login deliberately deferred: TurfBookPK uses verified
                phone OTP as its only account sign-in method for the MVP. */}
          </View>
          
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#12130F' },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 28 },
  
  header: { alignItems: 'center', marginBottom: 30 },
  iconContainer: { width: 60, height: 60, borderRadius: 20, backgroundColor: 'rgba(62,175,76,.12)', borderWidth: 1, borderColor: 'rgba(62,175,76,.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { fontSize: 27, lineHeight: 29, fontFamily: 'BigShouldersDisplay_800ExtraBold', color: '#F5F5F0', letterSpacing: 0.2, marginBottom: 6, textTransform: 'uppercase' },
  subtitle: { fontSize: 14, color: '#A1A39D', fontFamily: 'SpaceGrotesk_400Regular' },
  
  formContainer: { flex: 1 },
  label: { fontSize: 13, fontFamily: 'SpaceGrotesk_700Bold', color: '#F5F5F0', marginBottom: 10, paddingLeft: 4 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1C16', borderWidth: 1, borderColor: '#34382E', borderRadius: 14, height: 60, paddingHorizontal: 16 },
  prefixContainer: { justifyContent: 'center' },
  prefixText: { color: '#F5F5F0', fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' },
  divider: { width: 1, height: 24, backgroundColor: '#34382E', marginHorizontal: 12 },
  input: { flex: 1, color: '#F5F5F0', fontSize: 16, fontFamily: 'SpaceGrotesk_500Medium', height: '100%' },
  
  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(244, 63, 94, 0.1)', padding: 12, borderRadius: 12, marginTop: 12, borderWidth: 1, borderColor: 'rgba(244, 63, 94, 0.2)' },
  errorText: { color: '#F43F5E', fontSize: 13, fontWeight: '500', marginLeft: 8 },

  primaryButton: { backgroundColor: '#3EAF4C', height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontFamily: 'SpaceGrotesk_700Bold' },
  
});
