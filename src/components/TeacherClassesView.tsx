import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { attendanceRepository } from '../lib/api';
import { TeacherClass } from '../types';

interface TeacherClassesViewProps {
  onBack: () => void;
  onSelectClass: (teacherClass: TeacherClass, date: string) => void;
}

export const TeacherClassesView: React.FC<TeacherClassesViewProps> = ({
  onBack,
  onSelectClass,
}) => {
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadClasses = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await attendanceRepository.teacherClasses(selectedDate);
      setClasses(data);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al cargar las clases.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'submitted':
        return {
          label: 'Enviada',
          badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          avatarClass: 'bg-emerald-600 text-white',
        };
      case 'draft':
        return {
          label: 'Borrador',
          badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
          avatarClass: 'bg-amber-500 text-white',
        };
      case 'locked':
        return {
          label: 'Bloqueada',
          badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
          avatarClass: 'bg-slate-600 text-white',
        };
      default:
        return {
          label: 'Pendiente',
          badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
          avatarClass: 'bg-blue-600 text-white',
        };
    }
  };

  return (
    <div id="teacher-classes-view" className="min-h-screen bg-[#F5F7FB] flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              id="teacher-back-btn"
              onClick={onBack}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold text-slate-800">Mis clases</h1>
          </div>
          <button
            id="classes-refresh-btn"
            onClick={loadClasses}
            disabled={isLoading}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
            title="Actualizar"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Date Bar */}
      <div className="bg-slate-100/90 border-b border-slate-200 px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-700">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha</p>
              <p className="text-sm font-bold text-slate-900">{selectedDate}</p>
            </div>
          </div>
          <div>
            <input
              id="date-picker-teacher"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDate(e.target.value);
                }
              }}
              className="text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-medium text-blue-700 hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-700/20 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-700 mb-2" />
            <p className="text-sm">Cargando clases...</p>
          </div>
        ) : errorMessage ? (
          <div className="py-16 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <p className="text-sm text-red-600 max-w-sm mx-auto">{errorMessage}</p>
            <button
              onClick={loadClasses}
              className="px-4 py-2 bg-blue-700 text-white rounded-xl text-sm font-medium hover:bg-blue-800 transition"
            >
              Reintentar
            </button>
          </div>
        ) : classes.length === 0 ? (
          <div className="py-20 text-center text-slate-500">
            <p className="text-base font-medium">No tienes clases programadas para esta fecha.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {classes.map((item) => {
              const statusInfo = getStatusBadge(item.status);
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectClass(item, selectedDate)}
                  className="w-full bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition text-left flex items-center space-x-4 group cursor-pointer"
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center transition shrink-0 ${statusInfo.avatarClass}`}
                  >
                    <CheckSquare className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <p className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition truncate">
                        {item.label || item.area_name || 'Clase'}
                      </p>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {[item.section, item.time].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 transition shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
