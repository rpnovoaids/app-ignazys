import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SplashViewProps {
  onFinish: (hasAuth: boolean) => void;
}

export const SplashView: React.FC<SplashViewProps> = ({ onFinish }) => {
  const { user, token, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => {
        onFinish(!!token && !!user);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isLoading, token, user, onFinish]);

  return (
    <div id="splash-screen" className="min-h-screen bg-[#F5F7FB] flex flex-col items-center justify-center p-6">
      <div className="w-24 h-24 bg-white rounded-3xl shadow-lg flex items-center justify-center p-3 mb-6 animate-pulse">
        <img
          src="/favicon.png"
          alt="Ignazys"
          className="w-full h-full object-contain"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      </div>
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Ignazys</h1>
      <p className="text-sm text-slate-500 mb-6">Sistema de Gestión Educativa</p>
      <Loader2 className="w-6 h-6 text-blue-700 animate-spin" />
    </div>
  );
};
