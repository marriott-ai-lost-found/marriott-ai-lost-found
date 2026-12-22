import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { api, ApiError, setTokenProvider } from '../lib/api';
import type { User } from '../types';

interface SignUpResult {
  needsConfirmation: boolean;
  message: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const mounted = useRef(true);
  // Simpan sesi di ref agar tokenProvider tidak perlu memanggil supabase.auth.getSession()
  // (getSession memakai navigator lock yang bisa deadlock bila dipanggil dari dalam callback auth).
  const sessionRef = useRef<Session | null>(null);

  useEffect(() => {
    mounted.current = true;
    setTokenProvider(async () => sessionRef.current?.access_token ?? null);
    return () => {
      mounted.current = false;
    };
  }, []);

  const inflightMe = useRef<Promise<void> | null>(null);

  const loadMe = useCallback(async () => {
    // Dedupe: onAuthStateChange dan signIn bisa memicu pemuatan profil bersamaan.
    if (inflightMe.current) return inflightMe.current;
    const task = (async () => {
      try {
        const data = await api.get<{ user: User }>('/me');
        if (mounted.current) {
          setUser(data.user);
          setAuthError(null);
        }
      } catch (err) {
        if (mounted.current) {
          setUser(null);
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            setAuthError('Sesi tidak valid. Silakan masuk kembali.');
          } else if (err instanceof ApiError) {
            setAuthError(err.message);
          }
        }
      } finally {
        inflightMe.current = null;
      }
    })();
    inflightMe.current = task;
    return task;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      sessionRef.current = data.session;
      setSession(data.session);
      if (data.session) await loadMe();
      if (!cancelled) setLoading(false);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      sessionRef.current = newSession;
      setSession(newSession);
      if (event === 'SIGNED_OUT' || !newSession) {
        setUser(null);
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        // Tunda keluar dari callback auth agar lock internal supabase-js sudah dilepas.
        window.setTimeout(() => {
          void loadMe().then(() => setLoading(false));
        }, 0);
      }
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [loadMe]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        throw new Error('Email belum dikonfirmasi. Cek inbox email Anda lalu coba lagi.');
      }
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        throw new Error('Email atau password salah.');
      }
      throw new Error(error.message);
    }
    sessionRef.current = data.session;
    setSession(data.session);
    await loadMe();
  }, [loadMe]);

  const signUp = useCallback(async (fullName: string, email: string, password: string): Promise<SignUpResult> => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('rate limit')) {
        throw new Error(
          'Batas pengiriman email Supabase sedang tercapai (email rate limit). Gunakan akun demo untuk preview, atau minta admin mengonfirmasi akun Anda secara manual.',
        );
      }
      throw new Error(error.message);
    }
    if (data.session) {
      sessionRef.current = data.session;
      setSession(data.session);
      await loadMe();
      return { needsConfirmation: false, message: 'Akun berhasil dibuat dan Anda telah masuk.' };
    }
    return {
      needsConfirmation: true,
      message: 'Akun berhasil dibuat. Silakan cek email Anda untuk mengonfirmasi akun sebelum masuk.',
    };
  }, [loadMe]);

  const signOut = useCallback(async () => {
    // Kosongkan sesi & user lebih dulu agar polling notifikasi berhenti sebelum proses logout selesai.
    sessionRef.current = null;
    setUser(null);
    setSession(null);
    await supabase.auth.signOut();
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      if (error.message.toLowerCase().includes('rate limit')) {
        throw new Error('Batas pengiriman email Supabase sedang tercapai. Coba lagi beberapa saat lagi atau hubungi admin properti.');
      }
      throw new Error(error.message);
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      loading,
      authError,
      signIn,
      signUp,
      signOut,
      refreshUser: loadMe,
      requestPasswordReset,
      updatePassword,
    }),
    [session, user, loading, authError, signIn, signUp, signOut, loadMe, requestPasswordReset, updatePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
