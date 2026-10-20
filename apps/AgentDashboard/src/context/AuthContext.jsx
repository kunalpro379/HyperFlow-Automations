import React, { createContext, useContext, useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const AuthContext = createContext(null);

const AUTH_SERVER_URL = import.meta.env.VITE_AUTH_SERVER_URL || '';

export let supabase = null;

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('we_auth_token') || null);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('we_auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [license, setLicense] = useState(() => {
    const saved = localStorage.getItem('we_license_status');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authConfig, setAuthConfig] = useState(null);

  // Initialize and discover OAuth configuration from central AuthServer
  useEffect(() => {
    let active = true;

    async function initAuth() {
      try {
        // Fetch OAuth discovery config from Central AuthServer
        const authServerHost = AUTH_SERVER_URL || `${window.location.protocol}//${window.location.hostname}:8080`;
        const res = await fetch(`${authServerHost}/api/auth/config`);
        if (res.ok) {
          const cfg = await res.json();
          if (active) setAuthConfig(cfg);

          const sbUrl = cfg.supabaseUrl || import.meta.env.VITE_SUPABASE_URL;
          const sbKey = cfg.supabaseAnonKey || import.meta.env.VITE_SUPABASE_ANON_KEY;

          if (sbUrl && sbKey && !supabase) {
            supabase = createClient(sbUrl, sbKey);
            setupSupabaseListeners(supabase);
            return;
          }
        }
      } catch (err) {
        console.warn('Central AuthServer discovery notice:', err);
      }

      // Listen for Electron deep link auth callbacks (hyperflow://auth?access_token=...)
      if (typeof window !== 'undefined' && window.electronAPI?.onAuthCallback) {
        window.electronAPI.onAuthCallback((data) => {
          if (data && data.accessToken) {
            console.log('[Auth] Electron deep link received token:', data.accessToken);
            saveSession(data.accessToken);
          }
        });
      }

      // Check URL hash/params for OAuth callback tokens
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash || window.location.search);
      const accessToken = params.get('access_token');
      if (accessToken) {
        saveSession(accessToken);
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (token) {
        refreshLicenseStatus(token);
      } else {
        if (active) setLoading(false);
      }
    }

    function setupSupabaseListeners(client) {
      client.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          syncSupabaseSession(session);
        } else {
          setLoading(false);
        }
      });

      const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
        if (session) {
          syncSupabaseSession(session);
        } else {
          setUser(null);
          setToken(null);
          setLicense(null);
          setLoading(false);
        }
      });

      return () => subscription?.unsubscribe();
    }

    initAuth();

    return () => { active = false; };
  }, []);

  const syncSupabaseSession = async (session) => {
    const jwtToken = session.access_token;
    const sbUser = session.user;
    const email = sbUser.email || '';
    const username = sbUser.user_metadata?.user_name || sbUser.user_metadata?.full_name || email.split('@')[0] || 'User';

    const profile = {
      keycloakId: sbUser.id,
      email: email,
      username: username,
      displayName: sbUser.user_metadata?.full_name || username,
      plan: 'TRIAL',
      trialActive: true,
      trialDaysLeft: 7,
      hasAccess: true
    };

    localStorage.setItem('we_auth_token', jwtToken);
    localStorage.setItem('we_auth_user', JSON.stringify(profile));
    localStorage.setItem('we_license_status', JSON.stringify({ allowed: true, trialDaysLeft: 7, plan: 'TRIAL' }));

    setToken(jwtToken);
    setUser(profile);
    setLicense({ allowed: true, trialDaysLeft: 7, plan: 'TRIAL' });
    setLoading(false);

    // Also notify central AuthServer to record trial in Supabase DB
    try {
      await fetch(`${AUTH_SERVER_URL}/api/auth/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: jwtToken })
      });
    } catch (e) {
      console.warn('AuthServer provision notify (continuing):', e);
    }
  };

  const saveSession = async (jwtToken) => {
    setLoading(true);
    try {
      localStorage.setItem('we_auth_token', jwtToken);
      setToken(jwtToken);

      // Provision user and get 7-day trial status from central AuthServer
      const res = await fetch(`${AUTH_SERVER_URL}/api/auth/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: jwtToken })
      });

      if (res.ok) {
        const data = await res.json();
        // Fetch detailed status
        await refreshLicenseStatus(jwtToken);
      } else {
        // Direct status fallback
        await refreshLicenseStatus(jwtToken);
      }
    } catch (e) {
      console.warn('Could not contact AuthServer for provisioning:', e);
      // Fallback local decode
      decodeAndSetFallbackUser(jwtToken);
    } finally {
      setLoading(false);
    }
  };

  const decodeAndSetFallbackUser = (jwtToken) => {
    try {
      const base64Url = jwtToken.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(decodeURIComponent(escape(window.atob(base64))));
      const mockUser = {
        keycloakId: payload.sub,
        email: payload.email || `${payload.preferred_username || 'user'}@local`,
        username: payload.preferred_username || payload.name || 'User',
        displayName: payload.name || payload.preferred_username,
        plan: 'TRIAL',
        trialActive: true,
        trialDaysLeft: 7,
        hasAccess: true
      };
      setUser(mockUser);
      setLicense({ allowed: true, trialDaysLeft: 7, plan: 'TRIAL' });
      localStorage.setItem('we_auth_user', JSON.stringify(mockUser));
    } catch (err) {
      console.error('Failed to parse token payload:', err);
    }
  };

  const refreshLicenseStatus = async (jwtToken) => {
    try {
      const res = await fetch(`${AUTH_SERVER_URL}/api/auth/status`, {
        headers: {
          'Authorization': `Bearer ${jwtToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        const lic = {
          allowed: data.hasAccess,
          trialActive: data.trialActive,
          trialDaysLeft: data.trialDaysLeft,
          trialEndsAt: data.trialEndsAt,
          plan: data.plan,
          blocked: data.blocked
        };
        setLicense(lic);
        localStorage.setItem('we_auth_user', JSON.stringify(data));
        localStorage.setItem('we_license_status', JSON.stringify(lic));
      } else {
        decodeAndSetFallbackUser(jwtToken);
      }
    } catch (e) {
      console.warn('Network issue fetching user status from AuthServer:', e);
      if (!user) decodeAndSetFallbackUser(jwtToken);
    } finally {
      setLoading(false);
    }
  };

  const loginWithOAuth = async (provider) => {
    // 1. If Supabase is active, use official Supabase OAuth (Google / GitHub)
    if (supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider || 'github',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) {
        console.error('Supabase OAuth Error:', error.message);
        alert(`Supabase OAuth Error: ${error.message}. Please ensure ${provider} provider is enabled in your Supabase Dashboard.`);
      }
      return;
    }

    // 2. Fallback direct OAuth
    alert(`Please set VITE_SUPABASE_ANON_KEY in AgentDashboard/.env to activate Supabase ${provider} sign-in.`);
  };

  const logout = async () => {
    if (supabase) {
      try { await supabase.auth.signOut(); } catch {}
    }
    localStorage.removeItem('we_auth_token');
    localStorage.removeItem('we_auth_user');
    localStorage.removeItem('we_license_status');
    setToken(null);
    setUser(null);
    setLicense(null);
  };

  return (
    <AuthContext.Provider value={{
      token,
      user,
      license,
      loading,
      showAuthModal,
      setShowAuthModal,
      loginWithOAuth,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
