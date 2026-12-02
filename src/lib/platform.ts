export type DevicePlatform = 'android' | 'ios' | 'desktop';

/**
 * Detects the current platform from userAgent for showing the matching UPI guide.
 */
export function detectPlatform(userAgent?: string): DevicePlatform {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}
