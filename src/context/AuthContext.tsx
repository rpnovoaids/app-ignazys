import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authRepository } from '../lib/api';
import { TokenStorage } from '../lib/storage';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  roles: string[];
  rolesInSpanish: string;
  canSeeCalendarization: boolean;
  canUseAssistantFlow: boolean;
  canUseTeacherFlow: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function roleLabel(role: string): string {
  switch (role) {
    case 'super_admin':
      return 'Super administrador';
    case 'director':
      return 'Director';
    case 'subdirector':
      return 'Subdirector';
    case 'teacher':
      return 'Docente';
    case 'assistant':
      return 'Auxiliar';
    case 'parent':
    case 'guardian':
      return 'Apoderado';
    case 'student':
      return 'Estudiante';
    default:
      return role
        .replace(/_/g, ' ')
        .split(' ')
        .map((word) => (word ? word[0].toUpperCase() + word.substring(1) : ''))
        .join(' ');
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(TokenStorage.readToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadCurrentUser = async () => {
    try {
      const token = TokenStorage.readToken();
      if (!token) {
        setUser(null);
        setToken(null);
        setIsLoading(false);
        return;
      }
      setToken(token);
      const fetchedUser = await authRepository.me();
      setUser(fetchedUser);
    } catch (err) {
      console.error('Error fetching user profile:', err);
      // If we already have a cached user, retain it
      const cached = TokenStorage.readUser<User>();
      if (cached) {
        setUser(cached);
      } else {
        setUser(null);
        TokenStorage.clearToken();
        setToken(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentUser();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await authRepository.login(email, password);
      setToken(result.token);
      setUser(result.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authRepository.logout();
    } finally {
      setUser(null);
      setToken(null);
      setIsLoading(false);
    }
  };

  const reloadUser = async () => {
    await loadCurrentUser();
  };

  const roles = user?.roles || [];

  const rolesInSpanish = roles.length === 0
    ? 'Sin rol asignado'
    : roles.map(roleLabel).join(', ');

  const canSeeCalendarization = roles.some((role) =>
    ['super_admin', 'director', 'subdirector', 'assistant', 'teacher'].includes(role)
  );

  const isAssistant = roles.includes('assistant');
  const isTeacher = roles.includes('teacher');
  const isSupervisor =
    roles.includes('super_admin') ||
    roles.includes('director') ||
    roles.includes('subdirector');

  const canUseAssistantFlow = isAssistant || isSupervisor;
  const canUseTeacherFlow = isTeacher || isSupervisor;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        roles,
        rolesInSpanish,
        canSeeCalendarization,
        canUseAssistantFlow,
        canUseTeacherFlow,
        login,
        logout,
        reloadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
