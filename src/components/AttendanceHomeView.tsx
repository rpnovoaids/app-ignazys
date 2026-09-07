import React from 'react';
import { ArrowLeft, Users, ClipboardList, ChevronRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AttendanceHomeViewProps {
  onBack: () => void;
  onNavigateToAssistant: () => void;
  onNavigateToTeacher: () => void;
}

export const AttendanceHomeView: React.FC<AttendanceHomeViewProps> = ({
  onBack,
  onNavigateToAssistant,
  onNavigateToTeacher,
}) => {
  const { canUseAssistantFlow, canUseTeacherFlow } = useAuth();

  return (
    <div id="attendance-home-view" className="min-h-screen bg-[#F5F7FB] flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center space-x-3">
          <button
            id="attendance-back-btn"
            onClick={onBack}
            className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold text-slate-800">Asistencia</h1>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 space-y-4">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Selecciona el tipo de asistencia
        </h2>

        <div className="space-y-3 pt-2">
          {canUseAssistantFlow && (
            <button
              id="goto-assistant-sections-btn"
              onClick={onNavigateToAssistant}
              className="w-full bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition text-left flex items-center space-x-4 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-50 group-hover:bg-blue-600 flex items-center justify-center text-blue-700 group-hover:text-white transition shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-slate-900">Asistencia institucional</p>
                <p className="text-sm text-slate-500 mt-0.5">
                  Registro diario por auxiliar y sección.
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 transition shrink-0" />
            </button>
          )}

          {canUseTeacherFlow && (
            <button
              id="goto-teacher-classes-btn"
              onClick={onNavigateToTeacher}
              className="w-full bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-400 hover:shadow-md transition text-left flex items-center space-x-4 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-50 group-hover:bg-emerald-600 flex items-center justify-center text-emerald-700 group-hover:text-white transition shrink-0">
                <ClipboardList className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-slate-900">Asistencia por clase</p>
                <p className="text-sm text-slate-500 mt-0.5">
                  Registro por docente, curso y hora.
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 transition shrink-0" />
            </button>
          )}

          {!canUseAssistantFlow && !canUseTeacherFlow && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
              <p className="text-sm text-slate-600">
                Tu usuario no tiene roles habilitados para registrar asistencia.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
