import { supabase } from './supabase';

/**
 * Supabase Free Tier sering belum mengaktifkan provider Phone (butuh Twilio/SMS).
 * Helper ini mencoba login/daftar native lewat nomor telepon, lalu otomatis
 * jatuh ke email sintetis `hp.<digits>@phone.nihongotracker.my.id` bila provider
 * Phone dinonaktifkan. Dengan cara ini login nomor telepon tetap berfungsi
 * tanpa biaya SMS dan tanpa membuka celah email palsu.
 */

export interface PhoneAuthInput {
  e164: string;
  syntheticEmail: string;
  password: string;
  fullName?: string;
}

export function isPhoneProviderUnavailable(message: string): boolean {
  const lower = (message || '').toLowerCase();
  if (!lower.includes('phone')) return false;
  return (
    lower.includes('disabled') ||
    lower.includes('not enabled') ||
    lower.includes('unsupported') ||
    lower.includes('provider') ||
    lower.includes('phone_provider_disabled')
  );
}

function toError(err: unknown, fallback: string): Error {
  if (err instanceof Error) return err;
  if (typeof err === 'string' && err.trim()) return new Error(err);
  return new Error(fallback);
}

export async function signInWithPhoneOrFallback(
  input: PhoneAuthInput
): Promise<{ usedFallback: boolean; error: Error | null }> {
  const native = await supabase.auth.signInWithPassword({
    phone: input.e164,
    password: input.password,
  });

  if (!native.error) {
    await syncProfilePhone(input.e164);
    return { usedFallback: false, error: null };
  }

  if (!isPhoneProviderUnavailable(native.error.message)) {
    return { usedFallback: false, error: toError(native.error, 'Gagal masuk.') };
  }

  const fallback = await supabase.auth.signInWithPassword({
    email: input.syntheticEmail,
    password: input.password,
  });

  if (fallback.error) {
    const raw = fallback.error.message;
    if (/invalid login credentials/i.test(raw)) {
      return {
        usedFallback: true,
        error: new Error(
          'Nomor telepon atau password belum terdaftar. Daftar dulu dengan nomor yang sama.'
        ),
      };
    }
    return { usedFallback: true, error: toError(fallback.error, 'Gagal masuk.') };
  }

  await syncProfilePhone(input.e164);
  return { usedFallback: true, error: null };
}

export async function signUpWithPhoneOrFallback(input: PhoneAuthInput): Promise<{
  usedFallback: boolean;
  hasSession: boolean;
  error: Error | null;
}> {
  const metadata = {
    full_name: (input.fullName || '').trim() || undefined,
    phone: input.e164,
    auth_method: 'phone',
  };

  const native = await supabase.auth.signUp({
    phone: input.e164,
    password: input.password,
    options: { data: metadata },
  });

  if (!native.error) {
    if (native.data.session) await syncProfilePhone(input.e164);
    return {
      usedFallback: false,
      hasSession: Boolean(native.data.session),
      error: null,
    };
  }

  if (!isPhoneProviderUnavailable(native.error.message)) {
    return {
      usedFallback: false,
      hasSession: false,
      error: toError(native.error, 'Gagal membuat akun.'),
    };
  }

  const fallback = await supabase.auth.signUp({
    email: input.syntheticEmail,
    password: input.password,
    options: {
      data: {
        ...metadata,
        username:
          (input.fullName || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '') ||
          undefined,
      },
    },
  });

  if (fallback.error) {
    const raw = fallback.error.message;
    if (/already registered|already exists/i.test(raw)) {
      return {
        usedFallback: true,
        hasSession: false,
        error: new Error(
          'Nomor telepon ini sudah terdaftar. Silakan masuk dengan password Anda.'
        ),
      };
    }
    return {
      usedFallback: true,
      hasSession: false,
      error: toError(fallback.error, 'Gagal membuat akun.'),
    };
  }

  if (fallback.data.session) await syncProfilePhone(input.e164);
  return {
    usedFallback: true,
    hasSession: Boolean(fallback.data.session),
    error: null,
  };
}

export async function syncProfilePhone(e164: string): Promise<void> {
  try {
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) return;
    await supabase
      .from('profiles')
      .update({ phone: e164.slice(0, 24) })
      .eq('id', uid);
  } catch {
    // Non-fatal: phone tetap tersimpan di user_metadata & kolom profiles
  }
}
