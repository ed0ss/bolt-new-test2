// 📁 src/lib/auth.tsx

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { supabase, getRoleGroup, callRegisterFn } from './supabase';
import type { Profile, UserRole, RoleGroup } from '../types';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  roleGroup: RoleGroup | null;
  tenantId: string | null;
  customerCompanyId: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, meta: SignUpMeta) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface SignUpMeta {
  full_name: string;
  role: UserRole;
  company_name?: string;
  tenant_id?: string;
  customer_company_id?: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      setProfile(data);
    } catch (err) {
      console.error('[auth] fetchProfile error:', err);
      setProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id);
  }, [user, fetchProfile]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      (async () => {
        if (session?.user) {
          await fetchProfile(session.user.id);
        } else {
          setProfile(null);
        }
        setLoading(false);
      })();
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  };

  const signUp = async (
    email: string,
    password: string,
    meta: SignUpMeta & { plan_name?: string }
  ): Promise<{ error: string | null }> => {
    // For new agency admins, delegate to Edge Function (service role bypasses RLS)
    if (meta.role === 'agency_admin' && !meta.tenant_id) {
      const json = await callRegisterFn('POST', {
        email,
        password,
        full_name: meta.full_name,
        company_name: meta.company_name,
        plan_name: meta.plan_name ?? 'Free',
      });
      if (json.error) return { error: json.error ?? 'Registration failed' };

      // Sign in immediately — user was created with email_confirm: true
      const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
      if (signInErr) return { error: signInErr.message };
      return { error: null };
    }

    // Other roles — standard signUp
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: meta.full_name,
          role: meta.role,
          tenant_id: meta.tenant_id ?? null,
          customer_company_id: meta.customer_company_id ?? null,
        },
      },
    });
    if (error) return { error: error.message };
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setUser(null);
    setSession(null);
    navigate('/', { replace: true });
  };

  const role = (profile?.role ?? (user?.user_metadata?.role as UserRole)) ?? null;
  const roleGroup = role ? getRoleGroup(role) : null;
  const tenantId = profile?.tenant_id ?? user?.user_metadata?.tenant_id ?? null;
  const customerCompanyId = profile?.customer_company_id ?? user?.user_metadata?.customer_company_id ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        roleGroup,
        tenantId,
        customerCompanyId,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function ProtectedPortal({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-theme-base flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-theme-secondary text-sm">Loading portal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // App.tsx handles redirect
  }

  return <>{children}</>;
}
