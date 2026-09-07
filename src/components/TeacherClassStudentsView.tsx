import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Search,
  Filter,
  RefreshCw,
  Send,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  AlertCircle,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import { attendanceRepository } from '../lib/api';
import {
  IncidentType,
  JustificationReason,
  StudentItem,
  AttendanceRowPayload,
} from '../types';

interface TeacherClassStudentsViewProps {
  sectionScheduleItemId: number;
  classLabel: string;
  date: string;
  onBack: () => void;
  onSaved: () => void;
}

export const TeacherClassStudentsView: React.FC<TeacherClassStudentsViewProps> = ({
  sectionScheduleItemId,
  classLabel,
  date,
  onBack,
  onSaved,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [attendanceAllowed, setAttendanceAllowed] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [incidentTypes, setIncidentTypes] = useState<IncidentType[]>([]);
  const [justificationReasons, setJustificationReasons] = useState<JustificationReason[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);

  // Class level controls
  const [classStatus, setClassStatus] = useState<string>('submitted');
  const [classObservation, setClassObservation] = useState<string>('');

  // Per-student attendance form states indexed by enrollment_id
  const [incidents, setIncidents] = useState<Record<number, number>>({});
  const [lateMinutes, setLateMinutes] = useState<Record<number, string>>({});
  const [justificationReasonsMap, setJustificationReasonsMap] = useState<Record<number, number | null>>({});
  const [justificationStatuses, setJustificationStatuses] = useState<Record<number, string>>({});
  const [hasEvidenceMap, setHasEvidenceMap] = useState<Record<number, boolean>>({});
  const [observations, setObservations] = useState<Record<number, string>>({});

  // Search & Filter controls
  const [searchText, setSearchText] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedKindFilter, setAdvancedKindFilter] = useState<string>('');
  const [advancedJustificationFilter, setAdvancedJustificationFilter] = useState<string>('');
  const [showBulkMenu, setShowBulkMenu] = useState(false);

  // Filter incident types for session (class) flow
  const availableIncidents = useMemo(() => {
    return incidentTypes.filter((item) => item.scope === 'session' || item.scope === 'both');
  }, [incidentTypes]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const [catalogs, response] = await Promise.all([
        attendanceRepository.catalogs(),
        attendanceRepository.teacherClassStudents(sectionScheduleItemId, date),
      ]);

      const incs = catalogs.incident_types || [];
      const reasons = catalogs.justification_reasons || [];
      const stList = response.students || [];

      setIncidentTypes(incs);
      setJustificationReasons(reasons);
      setStudents(stList);
      setAttendanceAllowed(response.attendance_allowed);
      if (response.message) setInfoMessage(response.message);

      const sessionIncs = incs.filter((i) => i.scope === 'session' || i.scope === 'both');
      const defId = sessionIncs.find((i) => i.kind === 'present')?.id || sessionIncs[0]?.id || 1;

      const initInc: Record<number, number> = {};
      const initLate: Record<number, string> = {};
      const initReason: Record<number, number | null> = {};
      const initStatus: Record<number, string> = {};
      const initEvid: Record<number, boolean> = {};
      const initObs: Record<number, string> = {};

      for (const st of stList) {
        const id = st.enrollment_id;
        const att = st.attendance;
        initInc[id] = att?.incident_type_id || defId;
        initLate[id] = att?.arrival_minutes_late !== undefined && att?.arrival_minutes_late !== null ? String(att.arrival_minutes_late) : '';
        initReason[id] = att?.justification_reason_id || null;
        initStatus[id] = att?.justification_status || 'not_required';
        initEvid[id] = att?.has_evidence || false;
        initObs[id] = att?.observation || '';
      }

      setIncidents(initInc);
      setLateMinutes(initLate);
      setJustificationReasonsMap(initReason);
      setJustificationStatuses(initStatus);
      setHasEvidenceMap(initEvid);
      setObservations(initObs);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al cargar estudiantes de la clase.');
    } finally {
      setIsLoading(false);
    }
  }, [sectionScheduleItemId, date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getIncidentById = (id?: number | null) => {
    if (!id) return null;
    return availableIncidents.find((item) => item.id === id) || null;
  };

  const requiresLateMinutes = (incidentId?: number | null) => {
    const inc = getIncidentById(incidentId);
    return inc?.kind === 'late' || !!inc?.affects_punctuality;
  };

  const requiresJustification = (incidentId?: number | null) => {
    const inc = getIncidentById(incidentId);
    return !!inc?.requires_justification;
  };

  const requiresEvidence = (incidentId?: number | null) => {
    const inc = getIncidentById(incidentId);
    return !!inc?.requires_evidence;
  };

  const setStudentIncident = (enrollmentId: number, incidentId: number) => {
    setIncidents((prev) => ({ ...prev, [enrollmentId]: incidentId }));
    const inc = getIncidentById(incidentId);

    if (!requiresLateMinutes(incidentId)) {
      setLateMinutes((prev) => ({ ...prev, [enrollmentId]: '' }));
    }

    if (inc?.requires_justification) {
      setJustificationStatuses((prev) => ({
        ...prev,
        [enrollmentId]: prev[enrollmentId] === 'not_required' ? 'pending' : prev[enrollmentId] || 'pending',
      }));
    } else {
      setJustificationReasonsMap((prev) => ({ ...prev, [enrollmentId]: null }));
      setJustificationStatuses((prev) => ({ ...prev, [enrollmentId]: 'not_required' }));
      setHasEvidenceMap((prev) => ({ ...prev, [enrollmentId]: false }));
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      const incId = incidents[st.enrollment_id];
      const inc = getIncidentById(incId);

      if (searchText) {
        const text = `${st.student_name} ${st.document_number || ''}`.toLowerCase();
        if (!text.includes(searchText.toLowerCase())) return false;
      }

      if (advancedKindFilter && inc?.kind !== advancedKindFilter) {
        return false;
      }

      if (advancedJustificationFilter === 'required' && !inc?.requires_justification) {
        return false;
      }
      if (advancedJustificationFilter === 'not_required' && inc?.requires_justification) {
        return false;
      }

      return true;
    });
  }, [students, searchText, advancedKindFilter, advancedJustificationFilter, incidents, availableIncidents]);

  const markAllVisibleByIncident = (incidentId: number) => {
    filteredStudents.forEach((st) => {
      setStudentIncident(st.enrollment_id, incidentId);
    });
    setShowBulkMenu(false);
  };

  const markAllByKind = (kind: string) => {
    const found = availableIncidents.find((i) => i.kind === kind);
    if (!found) return;
    students.forEach((st) => {
      setStudentIncident(st.enrollment_id, found.id);
    });
  };

  const handleSave = async () => {
    for (const st of students) {
      const incId = incidents[st.enrollment_id];
      if (!incId) {
        alert('Selecciona una incidencia para todos los estudiantes.');
        return;
      }
      if (requiresLateMinutes(incId)) {
        const lateVal = lateMinutes[st.enrollment_id];
        if (!lateVal || isNaN(Number(lateVal))) {
          alert(`Ingresa los minutos de tardanza para el estudiante ${st.student_name}.`);
          return;
        }
      }
      if (requiresJustification(incId)) {
        const reasonId = justificationReasonsMap[st.enrollment_id];
        if (!reasonId) {
          alert(`Selecciona el motivo de justificación para el estudiante ${st.student_name}.`);
          return;
        }
      }
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessBanner(null);

    try {
      const rows: AttendanceRowPayload[] = students.map((st) => {
        const id = st.enrollment_id;
        const incId = incidents[id];
        const reqJust = requiresJustification(incId);
        const lateVal = lateMinutes[id];

        return {
          enrollment_id: id,
          incident_type_id: incId,
          arrival_minutes_late: lateVal ? parseInt(lateVal, 10) : null,
          justification_reason_id: reqJust ? justificationReasonsMap[id] : null,
          justification_status: reqJust ? (justificationStatuses[id] || 'pending') : 'not_required',
          has_evidence: hasEvidenceMap[id] || false,
          observation: observations[id] ? observations[id].trim() : null,
        };
      });

      const response = await attendanceRepository.saveTeacherClassAttendance(
        sectionScheduleItemId,
        date,
        classStatus,
        classObservation || null,
        rows
      );
      setSuccessBanner(response.message || 'Asistencia enviada exitosamente.');
      setTimeout(() => {
        onSaved();
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al enviar asistencia.');
    } finally {
      setIsSaving(false);
    }
  };

  const getKindColor = (kind?: string) => {
    switch (kind) {
      case 'present':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'late':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'absence':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'withdrawal':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getKindBadgeLabel = (kind?: string) => {
    switch (kind) {
      case 'present':
        return 'A tiempo';
      case 'late':
        return 'Tarde';
      case 'absence':
        return 'Falta';
      case 'withdrawal':
        return 'Retiro';
      default:
        return 'Otro';
    }
  };

  return (
    <div id="teacher-students-view" className="min-h-screen bg-[#F5F7FB] flex flex-col pb-24">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 px-4 py-3 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              id="teacher-students-back-btn"
              onClick={onBack}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                {classLabel}
              </h1>
              <p className="text-xs text-slate-500">Fecha: {date}</p>
            </div>
          </div>
          <div className="flex items-center space-x-1.5">
            <button
              id="toggle-teacher-filters-btn"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`p-2 rounded-full transition cursor-pointer ${
                showAdvancedFilters ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Filtros avanzados"
            >
              <Filter className="w-5 h-5" />
            </button>
            <button
              id="refresh-teacher-students-btn"
              onClick={loadData}
              disabled={isLoading}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer"
              title="Actualizar"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-4">
        {successBanner && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {infoMessage && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center space-x-2">
            <FileText className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-700 mb-2" />
            <p className="text-sm">Cargando lista de estudiantes de la clase...</p>
          </div>
        ) : !attendanceAllowed ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">Registro no habilitado</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {infoMessage || 'Esta clase no está disponible para registrar asistencia en la fecha seleccionada.'}
            </p>
          </div>
        ) : (
          <>
            {/* Class Settings Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Estado del registro
                  </label>
                  <select
                    id="class-status-select"
                    value={classStatus}
                    onChange={(e) => setClassStatus(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
                  >
                    <option value="submitted">Finalizada / Enviada</option>
                    <option value="draft">Borrador</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Observación de la clase (opcional)
                  </label>
                  <input
                    type="text"
                    value={classObservation}
                    onChange={(e) => setClassObservation(e.target.value)}
                    placeholder="Ej. Clase realizada en laboratorio..."
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Search & Actions Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400 pointer-events-none" />
                <input
                  id="search-teacher-students-input"
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Buscar estudiante por nombre o DNI..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              {/* Advanced Filters Panel */}
              {showAdvancedFilters && (
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Filtrar tipo de incidencia
                      </label>
                      <select
                        value={advancedKindFilter}
                        onChange={(e) => setAdvancedKindFilter(e.target.value)}
                        className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-700"
                      >
                        <option value="">Todas las incidencias</option>
                        <option value="present">Ingreso a tiempo</option>
                        <option value="late">Ingreso tarde</option>
                        <option value="absence">Falta</option>
                        <option value="withdrawal">Retiro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Justificación
                      </label>
                      <select
                        value={advancedJustificationFilter}
                        onChange={(e) => setAdvancedJustificationFilter(e.target.value)}
                        className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-700"
                      >
                        <option value="">Todos</option>
                        <option value="required">Requiere justificación</option>
                        <option value="not_required">No requiere justificación</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => markAllByKind('present')}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Todos a tiempo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => markAllByKind('late')}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Todos tarde</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => markAllByKind('absence')}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Todos falta</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Counter and Bulk Menu */}
              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <span>
                  {filteredStudents.length} de {students.length} estudiantes
                </span>
                <div className="relative">
                  <button
                    id="teacher-bulk-actions-btn"
                    type="button"
                    onClick={() => setShowBulkMenu(!showBulkMenu)}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg flex items-center space-x-1 transition cursor-pointer"
                  >
                    <span>Marcar visibles</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  {showBulkMenu && (
                    <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-30 py-1.5">
                      <p className="px-3 py-1 text-[11px] font-bold uppercase text-slate-400">
                        Aplicar a visibles ({filteredStudents.length})
                      </p>
                      {availableIncidents.map((inc) => (
                        <button
                          key={inc.id}
                          type="button"
                          onClick={() => markAllVisibleByIncident(inc.id)}
                          className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center space-x-2"
                        >
                          <span className={`w-2 h-2 rounded-full ${
                            inc.kind === 'present' ? 'bg-emerald-500' :
                            inc.kind === 'late' ? 'bg-amber-500' :
                            inc.kind === 'absence' ? 'bg-rose-500' : 'bg-purple-500'
                          }`} />
                          <span className="truncate">{inc.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Student List */}
            {filteredStudents.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
                <p className="text-sm font-medium">No se encontraron estudiantes.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredStudents.map((student) => {
                  const id = student.enrollment_id;
                  const selectedIncId = incidents[id];
                  const selectedInc = getIncidentById(selectedIncId);
                  const showLate = requiresLateMinutes(selectedIncId);
                  const showJust = requiresJustification(selectedIncId);
                  const showEvid = requiresEvidence(selectedIncId) || showJust;

                  return (
                    <div
                      key={id}
                      className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-base font-bold text-slate-900 leading-tight">
                            {student.student_name}
                          </p>
                          {student.document_number && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              Doc: {student.document_number}
                            </p>
                          )}
                        </div>
                        {selectedInc && (
                          <span
                            className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getKindColor(
                              selectedInc.kind
                            )}`}
                          >
                            {getKindBadgeLabel(selectedInc.kind)}
                          </span>
                        )}
                      </div>

                      {/* Incident Selector */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                          Incidencia
                        </label>
                        <select
                          id={`teacher-student-incident-${id}`}
                          value={selectedIncId || ''}
                          onChange={(e) => setStudentIncident(id, parseInt(e.target.value, 10))}
                          className="w-full text-sm bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                        >
                          {availableIncidents.map((inc) => (
                            <option key={inc.id} value={inc.id}>
                              {inc.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Conditional Fields */}
                      {showLate && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                            Minutos de tardanza
                          </label>
                          <div className="relative">
                            <Clock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                            <input
                              type="number"
                              min="1"
                              max="300"
                              value={lateMinutes[id] || ''}
                              onChange={(e) =>
                                setLateMinutes((prev) => ({ ...prev, [id]: e.target.value }))
                              }
                              placeholder="Ej. 10"
                              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                            />
                          </div>
                        </div>
                      )}

                      {showJust && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                              Motivo de justificación
                            </label>
                            <select
                              value={justificationReasonsMap[id] || ''}
                              onChange={(e) =>
                                setJustificationReasonsMap((prev) => ({
                                  ...prev,
                                  [id]: e.target.value ? parseInt(e.target.value, 10) : null,
                                }))
                              }
                              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
                            >
                              <option value="">Seleccionar motivo...</option>
                              {justificationReasons.map((reason) => (
                                <option key={reason.id} value={reason.id}>
                                  {reason.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                              Estado de justificación
                            </label>
                            <select
                              value={justificationStatuses[id] || 'pending'}
                              onChange={(e) =>
                                setJustificationStatuses((prev) => ({ ...prev, [id]: e.target.value }))
                              }
                              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-800"
                            >
                              <option value="pending">Pendiente</option>
                              <option value="approved">Aprobada</option>
                              <option value="rejected">Rechazada</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {showEvid && (
                        <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                          <div>
                            <p className="text-xs font-semibold text-slate-800">Tiene evidencia</p>
                            <p className="text-[11px] text-slate-500">
                              {requiresEvidence(selectedIncId)
                                ? 'Esta incidencia requiere comprobante.'
                                : 'Evidencia opcional adjunta'}
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!hasEvidenceMap[id]}
                              onChange={(e) =>
                                setHasEvidenceMap((prev) => ({ ...prev, [id]: e.target.checked }))
                              }
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                          </label>
                        </div>
                      )}

                      {/* Observation */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                          Observación
                        </label>
                        <input
                          type="text"
                          value={observations[id] || ''}
                          onChange={(e) =>
                            setObservations((prev) => ({ ...prev, [id]: e.target.value }))
                          }
                          placeholder="Observación opcional..."
                          className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating Bottom Action Bar */}
      {attendanceAllowed && !isLoading && (
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-sm border-t border-slate-200 p-4 z-20">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            <div className="text-xs text-slate-500 hidden sm:block">
              {students.length} estudiantes en clase
            </div>
            <button
              id="save-teacher-attendance-btn"
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-full sm:w-auto px-8 h-12 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer ml-auto"
            >
              {isSaving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
              <span>{isSaving ? 'Enviando...' : 'Enviar asistencia'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
