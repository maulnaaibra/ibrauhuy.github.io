import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_MODE_KEY } from '../lib/demoData';
import { sanitizeSafeImageUrl, sanitizeUsername } from '../lib/profileMeta';
import type { Profile } from '../types';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  passwordRecoveryMode: boolean;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const [loading, setLoading] = useState<boolean>(() => isSupabaseConfigured);

  useEffect(() => {
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchOrInitProfile = useCallback(async (authUser: User) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) return;

    const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
    const rawName =
      (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta.name === 'string' && meta.name.trim()) ||
      authUser.email?.split('@')[0] ||
      'Pelajar Immersion';
    const fallbackName = rawName.slice(0, 100);
    const fallbackUsername = sanitizeUsername(
      (typeof meta.username === 'string' && meta.username) ||
        authUser.email?.split('@')[0] ||
        fallbackName,
      fallbackName
    );
    const rawAvatar =
      (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
      (typeof meta.picture === 'string' && meta.picture.trim()) ||
      null;
    const fallbackAvatar = sanitizeSafeImageUrl(rawAvatar);

    if (data) {
      const existing = data as Profile & {
        username?: string | null;
        is_public?: boolean | null;
      };
      const patch: Record<string, unknown> = {};
      if (!existing.full_name && fallbackName) {
        patch.full_name = fallbackName;
      }
      if (!existing.avatar_url && fallbackAvatar) {
        patch.avatar_url = fallbackAvatar;
      }
      if (!existing.username && fallbackUsername) {
        patch.username = fallbackUsername;
      }
      if (Object.keys(patch).length > 0) {
        const { data: updated } = await supabase
          .from('profiles')
          .update(patch)
          .eq('id', authUser.id)
          .select()
          .maybeSingle();
        if (updated) {
          setProfile(updated as Profile);
          return;
        }
      }
      setProfile(existing);
      return;
    }

    const { data: created } = await supabase
      .from('profiles')
      .upsert({
        id: authUser.id,
        full_name: fallbackName,
        username: fallbackUsername,
        avatar_url: fallbackAvatar,
        is_public: true,
      })
      .select()
      .single();

    if (created) {
      setProfile(created as Profile);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession } }) => {
        if (!active) return;
        if (currentSession?.user) {
          setSession(currentSession);
          void fetchOrInitProfile(currentSession.user).finally(() => {
            if (active) setLoading(false);
          });
        } else {
          setSession(null);
          setProfile(null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setPasswordRecoveryMode(false);
      }

      setSession(newSession);

      if (newSession?.user) {
        void fetchOrInitProfile(newSession.user);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchOrInitProfile]);

  const refreshProfile = async () => {
    if (session?.user) {
      await fetchOrInitProfile(session.user);
    }
  };

  const signOut = async () => {
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // ignore storage errors
    }
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setPasswordRecoveryMode(false);
    setSession(null);
    setProfile(null);
  };

  const clearPasswordRecovery = () => setPasswordRecoveryMode(false);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        passwordRecoveryMode,
        clearPasswordRecovery,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
