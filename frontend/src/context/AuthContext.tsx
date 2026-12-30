import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, silentRefresh } from '../services/apiClient';
import { tokenStore } from '../services/tokenStore';
import type { components } from '../types/api';

export type User = components['schemas']['UserOut'];

export type LoginResult =
  | { requiresOtp: false }
  | { requiresOtp: true; challengeId: string; maskedEmail: string; expiresIn: number };

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  verifyOtp: (challengeId: string, code: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const userData = await apiRequest<User>('/api/v1/auth/me');
      setUser(userData);
      return userData;
    } catch {
      setUser(null);
      tokenStore.clearAccessToken();
      return null;
    }
  }, []);

  // Silent refresh khi ứng dụng vừa tải (App Mount)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (localStorage.getItem('quizarena_has_session') !== '1') {
          return;
        }
        const success = await silentRefresh();
        if (success && mounted) {
          await fetchCurrentUser();
        } else {
          localStorage.removeItem('quizarena_has_session');
      localStorage.removeItem('quizarena_auth_provider');
        }
      } catch {
        localStorage.removeItem('quizarena_has_session');
      localStorage.removeItem('quizarena_auth_provider');
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [fetchCurrentUser]);

  const login = async (email: string, password: string): Promise<LoginResult> => {
    const data = await apiRequest<
      | components['schemas']['LoginResponse']
      | { requires_otp: true; challenge_id: string; masked_email: string; expires_in: number }
    >('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });

    if ('requires_otp' in data && data.requires_otp) {
      return {
        requiresOtp: true,
        challengeId: data.challenge_id,
        maskedEmail: data.masked_email,
        expiresIn: data.expires_in,
      };
    }

    const loginData = data as components['schemas']['LoginResponse'];
    localStorage.setItem('quizarena_has_session', '1');
    localStorage.setItem('quizarena_auth_provider', 'local');
    tokenStore.setAccessToken(loginData.access_token);
    setUser(loginData.user);
    return { requiresOtp: false };
  };

  const verifyOtp = async (challengeId: string, code: string) => {
    const data = await apiRequest<components['schemas']['LoginResponse']>('/api/v1/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ challenge_id: challengeId, code }),
      skipAuth: true,
    });

    localStorage.setItem('quizarena_has_session', '1');
    localStorage.setItem('quizarena_auth_provider', 'local');
    tokenStore.setAccessToken(data.access_token);
    setUser(data.user);
  };

  const loginWithGoogle = async (idToken: string) => {
    const data = await apiRequest<components['schemas']['LoginResponse']>('/api/v1/auth/google', {
      method: 'POST',
      body: JSON.stringify({ id_token: idToken }),
      skipAuth: true,
    });

    localStorage.setItem('quizarena_has_session', '1');
    localStorage.setItem('quizarena_auth_provider', 'google');
    tokenStore.setAccessToken(data.access_token);
    setUser(data.user);
  };

  const register = async (email: string, password: string, displayName?: string): Promise<LoginResult> => {
    await apiRequest<components['schemas']['UserOut']>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        display_name: displayName || undefined,
      }),
      skipAuth: true,
    });

    // Tự động đăng nhập sau khi đăng ký thành công
    return await login(email, password);
  };

  const logout = async () => {
    try {
      await apiRequest('/api/v1/auth/logout', {
        method: 'POST',
      });
    } catch {
      // Bỏ qua lỗi mạng khi logout
    } finally {
      localStorage.removeItem('quizarena_has_session');
      localStorage.removeItem('quizarena_auth_provider');
      tokenStore.clearAccessToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        verifyOtp,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
