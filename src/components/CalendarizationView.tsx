import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Calendar as CalendarIcon,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { attendanceRepository } from '../lib/api';
import { SchoolYear, CalendarMonthResponse, CalendarDay } from '../types';

interface CalendarizationViewProps {
  onBack: () => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const CalendarizationView: React.FC<CalendarizationViewProps> = ({ onBack }) => {
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [selectedSchoolYearId, setSelectedSchoolYearId] = useState<number | null>(null);

  const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(() => new Date().getMonth() + 1);

  const [calendarData, setCalendarData] = useState<CalendarMonthResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [selectedDayTypeFilter, setSelectedDayTypeFilter] = useState<string>('');

  // Load school years first
  useEffect(() => {
    const fetchYears = async () => {
      try {
        const years = await attendanceRepository.schoolYears();
        setSchoolYears(years);
        if (years.length > 0) {
          const activeYear = years.find((y) => y.is_active) || years[0];
          setSelectedSchoolYearId(activeYear.id);
        }
      } catch (err) {
        console.error('Error fetching school years', err);
      }
    };
    fetchYears();
  }, []);

  const loadMonthData = useCallback(async () => {
    if (!selectedSchoolYearId) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await attendanceRepository.calendarMonth(
        selectedSchoolYearId,
        currentYear,
        currentMonth
      );
      setCalendarData(data);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al cargar la calendarización.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedSchoolYearId, currentYear, currentMonth]);

  useEffect(() => {
    if (selectedSchoolYearId) {
      loadMonthData();
    }
  }, [selectedSchoolYearId, loadMonthData]);

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((prev) => prev - 1);
    } else {
      setCurrentMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((prev) => prev + 1);
    } else {
      setCurrentMonth((prev) => prev + 1);
    }
  };

  const filteredDays = useMemo(() => {
    if (!calendarData?.days) return [];
    return calendarData.days.filter((day) => {
      if (selectedDateFilter && day.date !== selectedDateFilter) {
        return false;
      }
      if (selectedDayTypeFilter && day.day_type !== selectedDayTypeFilter) {
        return false;
      }
      return true;
    });
  }, [calendarData, selectedDateFilter, selectedDayTypeFilter]);

  const clearFilters = () => {
    setSelectedDateFilter('');
    setSelectedDayTypeFilter('');
  };

  const getDayTypeIcon = (type?: string, isRequired?: boolean) => {
    if (type === 'holiday') {
      return {
        bg: 'bg-rose-100 text-rose-700',
        icon: <XCircle className="w-5 h-5" />,
      };
    }
    if (type === 'non_working_day') {
      return {
        bg: 'bg-slate-100 text-slate-600',
        icon: <Clock className="w-5 h-5" />,
      };
    }
    if (isRequired) {
      return {
        bg: 'bg-emerald-100 text-emerald-700',
        icon: <CheckCircle2 className="w-5 h-5" />,
      };
    }
    return {
      bg: 'bg-blue-100 text-blue-700',
      icon: <CalendarDays className="w-5 h-5" />,
    };
  };

  const formatDateString = (dateStr: string) => {
    try {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div id="calendarization-view" className="min-h-screen bg-[#F5F7FB] flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              id="calendar-back-btn"
              onClick={onBack}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold text-slate-800">Calendarización</h1>
          </div>
          <button
            id="calendar-refresh-btn"
            onClick={loadMonthData}
            disabled={isLoading}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
            title="Actualizar"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-4">
        {/* Filters Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* School Year Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Periodo escolar
              </label>
              <select
                id="school-year-select"
                value={selectedSchoolYearId || ''}
                onChange={(e) => setSelectedSchoolYearId(parseInt(e.target.value, 10))}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
              >
                {schoolYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Month Navigator */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Mes seleccionado
              </label>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 text-slate-600"
                  title="Mes anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex-1 text-center py-1.5 px-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800">
                  {MONTH_NAMES[currentMonth - 1]} {currentYear}
                </div>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 text-slate-600"
                  title="Mes siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Day Type Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Tipo de día
              </label>
              <select
                id="day-type-filter"
                value={selectedDayTypeFilter}
                onChange={(e) => setSelectedDayTypeFilter(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
              >
                <option value="">Todos los tipos</option>
                {calendarData?.day_types &&
                  Object.entries(calendarData.day_types).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </select>
            </div>

            {/* Date Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Filtrar por fecha
              </label>
              <input
                id="date-filter-input"
                type="date"
                value={selectedDateFilter}
                onChange={(e) => setSelectedDateFilter(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800 cursor-pointer"
              />
            </div>
          </div>

          {(selectedDateFilter || selectedDayTypeFilter) && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-blue-700 font-semibold hover:underline"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>

        {/* Summary Metric Cards */}
        {calendarData?.summary && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Total calendarizados
                </p>
                <p className="text-xl font-bold text-slate-900 mt-0.5">
                  {calendarData.summary.total_calendarized}
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Con asistencia
                </p>
                <p className="text-xl font-bold text-slate-900 mt-0.5">
                  {calendarData.summary.attendance_required}
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Sin asistencia
                </p>
                <p className="text-xl font-bold text-slate-900 mt-0.5">
                  {calendarData.summary.attendance_not_required}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Days List Content */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-700 mb-2" />
            <p className="text-sm">Cargando días del calendario...</p>
          </div>
        ) : errorMessage ? (
          <div className="py-16 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <p className="text-sm text-red-600 max-w-sm mx-auto">{errorMessage}</p>
            <button
              onClick={loadMonthData}
              className="px-4 py-2 bg-blue-700 text-white rounded-xl text-sm font-medium hover:bg-blue-800 transition"
            >
              Reintentar
            </button>
          </div>
        ) : filteredDays.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
            <p className="text-sm font-medium">No se encontraron días para los filtros seleccionados.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredDays.map((day) => {
              const iconStyle = getDayTypeIcon(day.day_type, day.is_attendance_required);
              return (
                <div
                  key={day.date}
                  className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-4"
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconStyle.bg}`}
                  >
                    {iconStyle.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-slate-900">
                        {formatDateString(day.date)}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-slate-600 capitalize">
                        {day.day_name || ''}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {day.name || day.day_type_label || 'Día ordinario'}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                        day.is_attendance_required
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {day.is_attendance_required ? 'Asistencia requerida' : 'Sin asistencia'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
