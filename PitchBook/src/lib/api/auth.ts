import { apiRequest, clearRefreshToken, getRefreshToken, refreshStoredSession, setAccessToken, setRefreshToken } from './client';
import { AuthResult, AuthSession, AuthUser, UserProfile } from '@/types/auth';

interface AuthPayload {
  user: AuthUser;
  profile: UserProfile;
  session: AuthSession;
}

export async function requestOtp(phone: string, email?: string): Promise<void> {
  await apiRequest('/auth/otp/request', {
    method: 'POST',
    data: { phone, ...(email ? { email } : {}) },
  });
}

export async function verifyOtp(phone: string, code: string): Promise<AuthPayload> {
  const result = await apiRequest<AuthPayload>('/auth/otp/verify', {
    method: 'POST',
    data: { phone, code },
  });
  await saveSession(result.session);
  return result;
}

export async function refreshSession(): Promise<AuthPayload> {
  return refreshStoredSession<AuthPayload>();
}

export async function getCurrentUser(): Promise<Pick<AuthPayload, 'user' | 'profile'>> {
  return apiRequest('/auth/me');
}

export async function updateProfile(data: Partial<UserProfile>): Promise<Pick<AuthPayload, 'user' | 'profile'>> {
  return apiRequest('/auth/me', { method: 'PATCH', data });
}

export async function getAccountDeletionRequest(): Promise<{ status: string | null; requested_at: string | null }> {
  return apiRequest('/auth/me/deletion-request');
}

export async function requestAccountDeletion(): Promise<{ status: string; message: string }> {
  return apiRequest('/auth/me/deletion-request', { method: 'POST', data: {} });
}

export async function signOut(pushToken: string | null = null): Promise<void> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) throw { code: 'unauthorized', message: 'Your saved session is missing. Please restart the app and try again.' };
  await apiRequest('/auth/logout', {
    method: 'POST',
    data: { refreshToken, ...(pushToken ? { pushToken } : {}) },
  }, false);
  await clearRefreshToken();
  setAccessToken(null);
}

async function saveSession(session: AuthSession): Promise<void> {
  setAccessToken(session.accessToken);
  await setRefreshToken(session.refreshToken);
}

export type { AuthResult };
