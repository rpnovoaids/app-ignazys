export interface User {
  id?: number | string;
  name?: string;
  email?: string;
  roles?: string[];
}

export interface SchoolYear {
  id: number;
  name: string;
  is_active?: boolean;
}

export interface CalendarDay {
  date: string;
  day_type?: string;
  day_type_label?: string;
  day_name?: string;
  name?: string;
  is_attendance_required: boolean;
}

export interface CalendarSummary {
  total_calendarized: number;
  attendance_required: number;
  attendance_not_required: number;
}

export interface CalendarMonthResponse {
  school_year_id: number;
  year: number;
  month: number;
  summary: CalendarSummary;
  day_types: Record<string, string>;
  days: CalendarDay[];
}

export interface IncidentType {
  id: number;
  name: string;
  kind: 'present' | 'late' | 'absence' | 'withdrawal' | string;
  scope: 'institutional' | 'session' | 'both';
  affects_punctuality?: boolean;
  requires_justification?: boolean;
  requires_evidence?: boolean;
}

export interface JustificationReason {
  id: number;
  name: string;
}

export interface CatalogResponse {
  incident_types: IncidentType[];
  justification_reasons: JustificationReason[];
}

export interface AssistantSection {
  grade_section_id: number;
  section: string;
  school_year?: string;
}

export interface StudentAttendance {
  incident_type_id?: number | null;
  arrival_minutes_late?: number | null;
  justification_reason_id?: number | null;
  justification_status?: 'not_required' | 'pending' | 'approved' | 'rejected' | string;
  has_evidence?: boolean;
  observation?: string | null;
}

export interface StudentItem {
  enrollment_id: number;
  student_name: string;
  document_number?: string;
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  attendance?: StudentAttendance | null;
}

export interface AssistantStudentsResponse {
  attendance_allowed: boolean;
  message?: string;
  students: StudentItem[];
}

export interface TeacherClass {
  id: number;
  label?: string;
  area_name?: string;
  section?: string;
  time?: string;
  status?: 'submitted' | 'draft' | 'locked' | string;
}

export interface TeacherClassStudentsResponse {
  attendance_allowed: boolean;
  message?: string;
  students: StudentItem[];
}

export interface AttendanceRowPayload {
  enrollment_id: number;
  incident_type_id: number;
  arrival_minutes_late: number | null;
  justification_reason_id: number | null;
  justification_status: string;
  has_evidence: boolean;
  observation?: string | null;
}
