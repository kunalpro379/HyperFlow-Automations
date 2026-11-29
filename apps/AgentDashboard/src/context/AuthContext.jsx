import React, { createContext, useContext, useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const AuthContext = createContext(null);

const AUTH_SERVER_URL = import.meta.env.VITE_AUTH_SERVER_URL || '';

export let supabase = null;

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('we_auth_token') || null);
  const [isBypassed, setIsBypassed] = useState(() => localStorage.getItem('we_bypass_auth') === 'true');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('we_auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [license, setLicense] = useState(() => {
    const saved = localStorage.getItem('we_license_status');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(() => {
    try {
      const pending = sessionStorage.getItem('hf_oauth_pending') === '1';
      if (pending) {
        const hasCallback =
          window.location.hash.includes('access_token') ||
          window.location.search.includes('code=');
        return !hasCallback;
      }
    } catch (_) {}
    return false;
  });
  const [authConfig, setAuthConfig] = useState(null);

  useEffect(() => {
    try {
      sessionStorage.removeItem('hf_oauth_pending');
    } catch (_) {}
  }, []);

  // Initialize Supabase eagerly from environment variables if present
  const defaultSbUrl = import.meta.env.VITE_SUPABASE_URL || 'https://evpbiehpdhmxhewgfetw.supabase.co';
  const defaultSbKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2cGJpZWhwZGhteGhld2dmZXR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyMTAzNTQsImV4cCI6MjEwNzc4NjM1NH0.0C80OzBpT3nbvhQ6FsXDZCHgXikF86xwr2M-bKipGrk';

  // Initialize and discover OAuth configuration from central AuthServer
  useEffect(() => {
    let active = true;

    async function initAuth() {
      // Step 1: Initialize local Supabase instance immediately if keys are available
      if (!supabase && defaultSbUrl && defaultSbKey) {
        try {
          supabase = createClient(defaultSbUrl, defaultSbKey);
          setupSupabaseListeners(supabase);
        } catch (e) {
          console.error('[Auth] Failed to initialize default Supabase client:', e);
        }
      }

      try {
        // Fetch OAuth discovery config from Central AuthServer
        const authServerHost = AUTH_SERVER_URL || `${window.location.protocol}//${window.location.hostname}:8080`;
        const res = await fetch(`${authServerHost}/api/auth/config`);
        if (res.ok) {
          const cfg = await res.json();
          if (active) setAuthConfig(cfg);

          const sbUrl = cfg.supabaseUrl || defaultSbUrl;
          const sbKey = cfg.supabaseAnonKey || defaultSbKey;

          if (sbUrl && sbKey && !supabase) {
            supabase = createClient(sbUrl, sbKey);
            setupSupabaseListeners(supabase);
            return;
          }
        }
      } catch (err) {
        console.warn('Central AuthServer discovery notice (continuing with local Supabase):', err);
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

    // Calculate remaining days & hours from Supabase metadata if present
    const sbCreatedAt = sbUser.created_at ? new Date(sbUser.created_at) : new Date();
    const trialStartedAt = sbUser.user_metadata?.trial_started_at || sbCreatedAt.toISOString();
    
    // Default 7 days trial duration
    let trialEndsAt = sbUser.user_metadata?.trial_ends_at;
    if (!trialEndsAt) {
      const endsDate = new Date(new Date(trialStartedAt).getTime() + 7 * 24 * 60 * 60 * 1000);
      trialEndsAt = endsDate.toISOString();
    }

    const now = Date.now();
    const endsMs = new Date(trialEndsAt).getTime();
    const remainingMs = Math.max(0, endsMs - now);
    const calculatedDaysLeft = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
    const calculatedHoursLeft = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const isTrialActive = remainingMs > 0;

    const profile = {
      keycloakId: sbUser.id,
      email: email,
      username: username,
      displayName: sbUser.user_metadata?.full_name || username,
      plan: 'TRIAL',
      trialActive: isTrialActive,
      trialStartedAt: trialStartedAt,
      trialEndsAt: trialEndsAt,
      trialDaysLeft: calculatedDaysLeft,
      trialHoursLeft: calculatedHoursLeft,
      hasAccess: isTrialActive
    };

    const licData = {
      allowed: isTrialActive,
      trialActive: isTrialActive,
      trialStartedAt: trialStartedAt,
      trialEndsAt: trialEndsAt,
      trialDaysLeft: calculatedDaysLeft,
      trialHoursLeft: calculatedHoursLeft,
      plan: 'TRIAL'
    };

    localStorage.setItem('we_auth_token', jwtToken);
    localStorage.setItem('we_auth_user', JSON.stringify(profile));
    localStorage.setItem('we_license_status', JSON.stringify(licData));

    setToken(jwtToken);
    setUser(profile);
    setLicense(licData);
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
      
      const trialStartedAt = payload.iat ? new Date(payload.iat * 1000).toISOString() : new Date().toISOString();
      const trialEndsAt = new Date(new Date(trialStartedAt).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const remainingMs = Math.max(0, new Date(trialEndsAt).getTime() - Date.now());
      const daysLeft = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
      const hoursLeft = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

      const mockUser = {
        keycloakId: payload.sub,
        email: payload.email || `${payload.preferred_username || 'user'}@local`,
        username: payload.preferred_username || payload.name || 'User',
        displayName: payload.name || payload.preferred_username,
        plan: 'TRIAL',
        trialActive: remainingMs > 0,
        trialStartedAt: trialStartedAt,
        trialEndsAt: trialEndsAt,
        trialDaysLeft: daysLeft,
        trialHoursLeft: hoursLeft,
        hasAccess: remainingMs > 0
      };
      const lic = {
        allowed: remainingMs > 0,
        trialActive: remainingMs > 0,
        trialStartedAt: trialStartedAt,
        trialEndsAt: trialEndsAt,
        trialDaysLeft: daysLeft,
        trialHoursLeft: hoursLeft,
        plan: 'TRIAL'
      };
      setUser(mockUser);
      setLicense(lic);
      localStorage.setItem('we_auth_user', JSON.stringify(mockUser));
      localStorage.setItem('we_license_status', JSON.stringify(lic));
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

        let daysLeft = data.trialDaysLeft;
        let hoursLeft = 0;
        if (data.trialEndsAt) {
          const remainingMs = Math.max(0, new Date(data.trialEndsAt).getTime() - Date.now());
          daysLeft = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
          hoursLeft = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
        }

        const lic = {
          allowed: data.hasAccess,
          trialActive: data.trialActive,
          trialStartedAt: data.trialStartedAt || data.createdAt,
          trialDaysLeft: daysLeft,
          trialHoursLeft: hoursLeft,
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
    // 1. Ensure Supabase client is initialized
    if (!supabase && defaultSbUrl && defaultSbKey) {
      try {
        supabase = createClient(defaultSbUrl, defaultSbKey);
      } catch (e) {
        console.error('[Auth] Failed to create Supabase client:', e);
      }
    }

    if (supabase) {
      try {
        sessionStorage.setItem('hf_oauth_pending', '1');
      } catch (_) {}
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider || 'github',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) {
        try {
          sessionStorage.removeItem('hf_oauth_pending');
        } catch (_) {}
        console.error('Supabase OAuth Error:', error.message);
        alert(`Supabase OAuth Error: ${error.message}. Please ensure ${provider} provider is enabled in your Supabase Dashboard.`);
      }
      return;
    }

    // 2. Fallback direct OAuth
    alert(`Please set VITE_SUPABASE_ANON_KEY in AgentDashboard/.env to activate Supabase ${provider} sign-in.`);
  };

  const devDemoLogin = () => {
    const mockUser = {
      keycloakId: 'guest-local-user',
      email: 'admin@hyperflow.local',
      username: 'Admin',
      displayName: 'Admin User',
      plan: 'PRO',
      trialActive: true,
      trialStartedAt: new Date().toISOString(),
      trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      trialDaysLeft: 30,
      trialHoursLeft: 0,
      hasAccess: true
    };
    const mockLicense = {
      allowed: true,
      trialActive: true,
      trialStartedAt: new Date().toISOString(),
      trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      trialDaysLeft: 30,
      trialHoursLeft: 0,
      plan: 'PRO'
    };
    const mockToken = 'dev-local-jwt-token';

    localStorage.setItem('we_auth_token', mockToken);
    localStorage.setItem('we_auth_user', JSON.stringify(mockUser));
    localStorage.setItem('we_license_status', JSON.stringify(mockLicense));

    setToken(mockToken);
    setUser(mockUser);
    setLicense(mockLicense);
    setLoading(false);
    setShowAuthModal(false);
  };

  const bypassAuthentication = () => {
    const mockUser = {
      keycloakId: 'developer-unrestricted',
      email: 'admin@hyperflow.local',
      username: 'Developer',
      displayName: 'Developer (Auth Bypassed)',
      plan: 'ENTERPRISE_UNRESTRICTED',
      trialActive: true,
      trialStartedAt: new Date().toISOString(),
      trialEndsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      trialDaysLeft: 365,
      trialHoursLeft: 0,
      hasAccess: true,
      isBypassed: true
    };
    const mockLicense = {
      allowed: true,
      trialActive: true,
      trialDaysLeft: 365,
      trialHoursLeft: 0,
      plan: 'ENTERPRISE_UNRESTRICTED',
      isBypassed: true
    };
    const mockToken = 'bypass-auth-developer-token';

    localStorage.setItem('we_bypass_auth', 'true');
    localStorage.setItem('we_auth_token', mockToken);
    localStorage.setItem('we_auth_user', JSON.stringify(mockUser));
    localStorage.setItem('we_license_status', JSON.stringify(mockLicense));

    setIsBypassed(true);
    setToken(mockToken);
    setUser(mockUser);
    setLicense(mockLicense);
    setLoading(false);
    setShowAuthModal(false);
  };

  const logout = async () => {
    if (supabase) {
      try { await supabase.auth.signOut(); } catch {}
    }
    localStorage.removeItem('we_bypass_auth');
    localStorage.removeItem('we_auth_token');
    localStorage.removeItem('we_auth_user');
    localStorage.removeItem('we_license_status');
    setIsBypassed(false);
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
      isBypassed,
      bypassAuthentication,
      loginWithOAuth,
      devDemoLogin,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
