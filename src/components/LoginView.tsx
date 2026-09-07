import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, GraduationCap, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LoginViewProps {
  onSuccess: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSuccess }) => {
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setErrorMessage('Ingresa tu correo electrónico.');
      return;
    }
    if (!trimmedEmail.includes('@')) {
      setErrorMessage('Ingresa un correo válido.');
      return;
    }
    if (!password) {
      setErrorMessage('Ingresa tu contraseña.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await login(trimmedEmail, password);
      onSuccess();
    } catch (error: any) {
      setErrorMessage(error?.message || 'Error al iniciar sesión.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('demo1234');
    setErrorMessage(null);
  };

  return (
    <div id="login-container" className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-24 h-24 bg-white rounded-3xl shadow-[0_8px_18px_rgba(0,0,0,0.12)] flex items-center justify-center p-3 mb-4 border border-slate-100">
            <img
              src="/favicon.png"
              alt="Ignazys Logo"
              className="w-full h-full object-contain"
              onError={(e) => {
                const target = e.currentTarget;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent && !parent.querySelector('.fallback-icon')) {
                  const icon = document.createElement('div');
                  icon.className = 'fallback-icon text-blue-700';
                  parent.appendChild(icon);
                }
              }}
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Ignazys</h1>
          <p className="text-sm text-slate-500 mt-1">Sistema de Gestión Educativa</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Correo electrónico
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-5 h-5" />
              </div>
              <input
                id="email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@iv.edu.pe"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-5 h-5" />
              </div>
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 transition"
              />
              <button
                id="toggle-password-button"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div id="login-error-message" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            id="login-submit-button"
            type="submit"
            disabled={isLoading}
            className="w-full h-12 mt-2 bg-[#1E40AF] hover:bg-blue-800 active:bg-blue-900 disabled:opacity-60 text-white font-medium rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <span>Ingresar</span>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-xs text-center text-slate-400 mb-3 font-medium">Accesos rápidos de prueba / demo</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              id="demo-docente-btn"
              type="button"
              onClick={() => handleQuickLogin('docente@iv.edu.pe')}
              className="px-2.5 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition text-center"
            >
              Docente
            </button>
            <button
              id="demo-auxiliar-btn"
              type="button"
              onClick={() => handleQuickLogin('auxiliar@iv.edu.pe')}
              className="px-2.5 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition text-center"
            >
              Auxiliar
            </button>
            <button
              id="demo-director-btn"
              type="button"
              onClick={() => handleQuickLogin('admin@iv.edu.pe')}
              className="px-2.5 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition text-center"
            >
              Director
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
