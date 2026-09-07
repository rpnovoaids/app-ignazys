import {
  CatalogResponse,
  SchoolYear,
  CalendarMonthResponse,
  AssistantSection,
  AssistantStudentsResponse,
  TeacherClass,
  TeacherClassStudentsResponse,
  User,
} from '../types';

export const DEMO_USERS: Record<string, { user: User; token: string }> = {
  'docente@iv.edu.pe': {
    token: 'demo-token-teacher-12345',
    user: {
      id: 101,
      name: 'Prof. Carlos Mendoza Ríos',
      email: 'docente@iv.edu.pe',
      roles: ['teacher'],
    },
  },
  'auxiliar@iv.edu.pe': {
    token: 'demo-token-assistant-12345',
    user: {
      id: 102,
      name: 'María Elena Paredes',
      email: 'auxiliar@iv.edu.pe',
      roles: ['assistant'],
    },
  },
  'admin@iv.edu.pe': {
    token: 'demo-token-admin-12345',
    user: {
      id: 103,
      name: 'Lic. Roberto Valdivia',
      email: 'admin@iv.edu.pe',
      roles: ['director', 'super_admin'],
    },
  },
  default: {
    token: 'demo-token-default-12345',
    user: {
      id: 104,
      name: 'Usuario Docente y Auxiliar',
      email: 'demo@iv.edu.pe',
      roles: ['teacher', 'assistant', 'director'],
    },
  },
};

export const DEMO_CATALOGS: CatalogResponse = {
  incident_types: [
    {
      id: 1,
      name: 'Ingreso a tiempo / Presente',
      kind: 'present',
      scope: 'both',
      affects_punctuality: false,
      requires_justification: false,
      requires_evidence: false,
    },
    {
      id: 2,
      name: 'Tardanza simple',
      kind: 'late',
      scope: 'both',
      affects_punctuality: true,
      requires_justification: false,
      requires_evidence: false,
    },
    {
      id: 3,
      name: 'Tardanza justificada',
      kind: 'late',
      scope: 'both',
      affects_punctuality: true,
      requires_justification: true,
      requires_evidence: true,
    },
    {
      id: 4,
      name: 'Falta injustificada',
      kind: 'absence',
      scope: 'both',
      affects_punctuality: false,
      requires_justification: false,
      requires_evidence: false,
    },
    {
      id: 5,
      name: 'Falta justificada por salud',
      kind: 'absence',
      scope: 'both',
      affects_punctuality: false,
      requires_justification: true,
      requires_evidence: true,
    },
    {
      id: 6,
      name: 'Retiro autorizado por apoderado',
      kind: 'withdrawal',
      scope: 'both',
      affects_punctuality: false,
      requires_justification: true,
      requires_evidence: false,
    },
  ],
  justification_reasons: [
    { id: 1, name: 'Cita médica / Descanso médico' },
    { id: 2, name: 'Emergencia familiar justificada' },
    { id: 3, name: 'Problema de transporte público documentado' },
    { id: 4, name: 'Representación institucional o deportiva' },
    { id: 5, name: 'Trámite personal / judicial del apoderado' },
  ],
};

export const DEMO_SCHOOL_YEARS: SchoolYear[] = [
  { id: 1, name: 'Año Lectivo 2026 - San Ignacio de Recalde', is_active: true },
  { id: 2, name: 'Año Lectivo 2025', is_active: false },
];

export function getDemoCalendarMonth(year: number, month: number, schoolYearId: number): CalendarMonthResponse {
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = [];

  const dayNames = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  let totalCalendarized = 0;
  let attendanceRequired = 0;
  let attendanceNotRequired = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month - 1, d);
    const dayOfWeek = dateObj.getDay();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayName = dayNames[dayOfWeek];

    totalCalendarized++;

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      // Weekend
      attendanceNotRequired++;
      days.push({
        date: dateStr,
        day_type: 'non_working_day',
        day_type_label: 'Fin de semana',
        day_name: dayName,
        name: 'Fin de semana',
        is_attendance_required: false,
      });
    } else if (d === 8 && month === 10) {
      // Example holiday
      attendanceNotRequired++;
      days.push({
        date: dateStr,
        day_type: 'holiday',
        day_type_label: 'Feriado nacional',
        day_name: dayName,
        name: 'Combate de Angamos',
        is_attendance_required: false,
      });
    } else if (d === 1 && month === 5) {
      // Labor day
      attendanceNotRequired++;
      days.push({
        date: dateStr,
        day_type: 'holiday',
        day_type_label: 'Feriado nacional',
        day_name: dayName,
        name: 'Día del Trabajo',
        is_attendance_required: false,
      });
    } else if (d === 15) {
      // Special day with attendance
      attendanceRequired++;
      days.push({
        date: dateStr,
        day_type: 'special_day',
        day_type_label: 'Jornada cívica / Aniversario',
        day_name: dayName,
        name: 'Día Cívico y Evaluación Formativa',
        is_attendance_required: true,
      });
    } else {
      // Normal school day
      attendanceRequired++;
      days.push({
        date: dateStr,
        day_type: 'school_day',
        day_type_label: 'Día lectivo ordinario',
        day_name: dayName,
        name: 'Clases regulares',
        is_attendance_required: true,
      });
    }
  }

  return {
    school_year_id: schoolYearId,
    year,
    month,
    summary: {
      total_calendarized: totalCalendarized,
      attendance_required: attendanceRequired,
      attendance_not_required: attendanceNotRequired,
    },
    day_types: {
      school_day: 'Día lectivo',
      holiday: 'Feriado',
      non_working_day: 'Día no laborable',
      suspension: 'Suspensión',
      special_day: 'Día especial',
    },
    days,
  };
}

export const DEMO_ASSISTANT_SECTIONS: AssistantSection[] = [
  { grade_section_id: 101, section: '1° Secundaria - Sección A', school_year: 'Año Lectivo 2026' },
  { grade_section_id: 102, section: '1° Secundaria - Sección B', school_year: 'Año Lectivo 2026' },
  { grade_section_id: 103, section: '2° Secundaria - Sección A', school_year: 'Año Lectivo 2026' },
  { grade_section_id: 104, section: '3° Secundaria - Sección Única', school_year: 'Año Lectivo 2026' },
];

export const DEMO_TEACHER_CLASSES: TeacherClass[] = [
  { id: 201, label: 'Matemática (Álgebra) - 1° Sec A', area_name: 'Matemática', section: '1° Sec A', time: '08:00 - 09:30', status: 'submitted' },
  { id: 202, label: 'Geometría y Trigonometría - 2° Sec A', area_name: 'Matemática', section: '2° Sec A', time: '09:45 - 11:15', status: 'draft' },
  { id: 203, label: 'Razonamiento Matemático - 3° Sec Única', area_name: 'Matemática', section: '3° Sec Única', time: '11:30 - 13:00', status: 'pending' },
];

export const SAMPLE_STUDENTS_LIST = [
  { enrollment_id: 1, student_name: 'Alvarez Morales, Diego Andrés', document_number: '74185296', first_name: 'Diego', last_name: 'Alvarez' },
  { enrollment_id: 2, student_name: 'Benites Castro, Lucía Fernanda', document_number: '75296314', first_name: 'Lucía', last_name: 'Benites' },
  { enrollment_id: 3, student_name: 'Cabrera Huamán, Mateo Alejandro', document_number: '76314785', first_name: 'Mateo', last_name: 'Cabrera' },
  { enrollment_id: 4, student_name: 'Delgado Quispe, Camila Sofía', document_number: '77425896', first_name: 'Camila', last_name: 'Delgado' },
  { enrollment_id: 5, student_name: 'Espinoza Ramos, Joaquín Gabriel', document_number: '78536914', first_name: 'Joaquín', last_name: 'Espinoza' },
  { enrollment_id: 6, student_name: 'Flores Vargas, Valeria Nicole', document_number: '79647825', first_name: 'Valeria', last_name: 'Flores' },
  { enrollment_id: 7, student_name: 'Gutiérrez Salazar, Sebastián Paul', document_number: '80758936', first_name: 'Sebastián', last_name: 'Gutiérrez' },
  { enrollment_id: 8, student_name: 'Herrera Mendoza, Andrea Ximena', document_number: '81869047', first_name: 'Andrea', last_name: 'Herrera' },
];

export function getDemoStudentsForSection(gradeSectionId: number, date: string): AssistantStudentsResponse {
  return {
    attendance_allowed: true,
    message: 'Asistencia institucional habilitada para la fecha',
    students: SAMPLE_STUDENTS_LIST.map((s, idx) => {
      if (idx === 1) {
        return {
          ...s,
          attendance: {
            incident_type_id: 2, // tardanza
            arrival_minutes_late: 15,
            justification_reason_id: null,
            justification_status: 'not_required',
            has_evidence: false,
            observation: 'Tráfico en la avenida principal',
          },
        };
      }
      if (idx === 3) {
        return {
          ...s,
          attendance: {
            incident_type_id: 5, // falta justificada
            arrival_minutes_late: null,
            justification_reason_id: 1,
            justification_status: 'approved',
            has_evidence: true,
            observation: 'Certificado médico presentado por apoderado',
          },
        };
      }
      return {
        ...s,
        attendance: {
          incident_type_id: 1, // presente
          arrival_minutes_late: null,
          justification_reason_id: null,
          justification_status: 'not_required',
          has_evidence: false,
          observation: '',
        },
      };
    }),
  };
}

export function getDemoStudentsForClass(sectionScheduleItemId: number, date: string): TeacherClassStudentsResponse {
  return {
    attendance_allowed: true,
    message: 'Registro de clase habilitado',
    students: SAMPLE_STUDENTS_LIST.slice(0, 6).map((s, idx) => {
      if (idx === 2) {
        return {
          ...s,
          attendance: {
            incident_type_id: 2,
            arrival_minutes_late: 10,
            justification_reason_id: null,
            justification_status: 'not_required',
            has_evidence: false,
            observation: 'Ingresó tarde tras recreo',
          },
        };
      }
      return {
        ...s,
        attendance: {
          incident_type_id: 1,
          arrival_minutes_late: null,
          justification_reason_id: null,
          justification_status: 'not_required',
          has_evidence: false,
          observation: '',
        },
      };
    }),
  };
}
