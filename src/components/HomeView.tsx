import React from 'react';
import {
  LogOut,
  User,
  Shield,
  ClipboardCheck,
  Calendar,
  ChevronRight,
  RefreshCw,
  School,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface HomeViewProps {
  onNavigate: (view: 'attendance' | 'calendar') => void;
  onLogout: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onLogout }) => {
  const { user, rolesInSpanish, canSeeCalendarization, reloadUser, isLoading } = useAuth();

  return (
    <div id="home-view" className="min-h-screen bg-[#F5F7FB] flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-slate-800">Inicio</h1>
          </div>
          <div className="flex items-center space-x-2">
            <button
              id="home-refresh-btn"
              onClick={() => reloadUser()}
              disabled={isLoading}
              title="Actualizar datos"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              id="home-logout-btn"
              onClick={onLogout}
              title="Cerrar sesión"
              className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-full transition cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Brand Banner */}
        <div className="flex items-center space-x-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center p-2 shrink-0">
            <img
              src="/favicon.png"
              alt="Ignazys"
              className="w-full h-full object-contain"
              onError={(e) => {
                const target = e.currentTarget;
                target.style.display = 'none';
              }}
            />
            <School className="w-8 h-8 text-blue-700 hidden" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 leading-tight">
              Sistema de Gestión Educativa
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">San Ignacio de Recalde - Ignazys</p>
          </div>
        </div>

        {/* User Profile Cards */}
        <div className="space-y-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-slate-900 truncate">
                {user?.name || 'Usuario'}
              </p>
              <p className="text-sm text-slate-500 truncate">{user?.email || '-'}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Rol del usuario
              </p>
              <p className="text-base font-medium text-slate-900 mt-0.5">{rolesInSpanish}</p>
            </div>
          </div>
        </div>

        {/* Main Menu Section */}
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">Menú principal</h3>

          <div className="space-y-3">
            {/* Asistencia */}
            <button
              id="menu-asistencia-btn"
              onClick={() => onNavigate('attendance')}
              className="w-full bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition text-left flex items-center space-x-4 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-50 group-hover:bg-blue-600 flex items-center justify-center text-blue-700 group-hover:text-white transition shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-slate-900">Asistencia</p>
                <p className="text-sm text-slate-500 mt-0.5">
                  Registro institucional y registro por clase
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 transition shrink-0" />
            </button>

            {/* Calendarización */}
            {canSeeCalendarization && (
              <button
                id="menu-calendarizacion-btn"
                onClick={() => onNavigate('calendar')}
                className="w-full bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition text-left flex items-center space-x-4 group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-purple-50 group-hover:bg-purple-600 flex items-center justify-center text-purple-700 group-hover:text-white transition shrink-0">
                  <Calendar className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold text-slate-900">Calendarización</p>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Consulta de días lectivos, feriados y fechas sin asistencia
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 transition shrink-0" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
