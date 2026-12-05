import { createHash, timingSafeEqual } from 'node:crypto';

export function isClinkCallbackAuthorized(supplied: string | undefined, secret: string): boolean {
  if (!secret || !supplied) return false;
  const expectedHash = createHash('sha256').update(secret).digest();
  const suppliedHash = createHash('sha256').update(supplied).digest();
  return timingSafeEqual(expectedHash, suppliedHash);
}
