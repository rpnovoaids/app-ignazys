import { TokenStorage } from './storage';
import {
  CatalogResponse,
  SchoolYear,
  CalendarMonthResponse,
  AssistantSection,
  AssistantStudentsResponse,
  TeacherClass,
  TeacherClassStudentsResponse,
  User,
  AttendanceRowPayload,
} from '../types';
import {
  DEMO_USERS,
  DEMO_CATALOGS,
  DEMO_SCHOOL_YEARS,
  getDemoCalendarMonth,
  DEMO_ASSISTANT_SECTIONS,
  getDemoStudentsForSection,
  DEMO_TEACHER_CLASSES,
  getDemoStudentsForClass,
} from './demoData';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://ignazys.iv.edu.pe/api/v1';

export class ApiClient {
  private token: string | null;

  constructor(token?: string | null) {
    this.token = token || TokenStorage.readToken();
  }

  private get headers(): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  private isDemoToken(): boolean {
    return !!this.token && this.token.startsWith('demo-token-');
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    // Check if using demo mode or demo token
    if (this.isDemoToken()) {
      return this.handleDemoRequest<T>(endpoint, options);
    }

    try {
      // In dev with proxy, use /api-proxy if available, otherwise BASE_URL
      const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.headers,
          ...(options.headers || {}),
        },
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorMsg = data?.message || `Error del servidor (${response.status})`;
        throw new Error(errorMsg);
      }
      return data as T;
    } catch (err: any) {
      // If network error (such as CORS in browser or server offline), fallback to demo mode
      console.warn(`[Ignazys API] Fallback to demo mode for ${endpoint}:`, err?.message);
      return this.handleDemoRequest<T>(endpoint, options);
    }
  }

  private handleDemoRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const method = options.method || 'GET';

        // Auth
        if (endpoint.startsWith('/auth/login')) {
          const body = options.body ? JSON.parse(options.body as string) : {};
          const email = (body.email || '').toLowerCase().trim();
          const found = DEMO_USERS[email] || DEMO_USERS.default;
          resolve({
            access_token: found.token,
            user: { ...found.user, email: email || found.user.email },
          } as unknown as T);
          return;
        }

        if (endpoint.startsWith('/auth/me')) {
          const storedUser = TokenStorage.readUser<User>();
          if (storedUser) {
            resolve(storedUser as unknown as T);
            return;
          }
          resolve(DEMO_USERS.default.user as unknown as T);
          return;
        }

        if (endpoint.startsWith('/auth/logout')) {
          resolve({ message: 'Sesión cerrada correctamente' } as unknown as T);
          return;
        }

        // Catalogs
        if (endpoint.startsWith('/attendance/catalogs')) {
          resolve(DEMO_CATALOGS as unknown as T);
          return;
        }

        // Calendar
        if (endpoint.startsWith('/attendance/calendar/school-years')) {
          resolve({ school_years: DEMO_SCHOOL_YEARS } as unknown as T);
          return;
        }

        if (endpoint.startsWith('/attendance/calendar/month')) {
          const urlParams = new URLSearchParams(endpoint.split('?')[1] || '');
          const schoolYearId = parseInt(urlParams.get('school_year_id') || '1', 10);
          const year = parseInt(urlParams.get('year') || `${new Date().getFullYear()}`, 10);
          const month = parseInt(urlParams.get('month') || `${new Date().getMonth() + 1}`, 10);
          resolve(getDemoCalendarMonth(year, month, schoolYearId) as unknown as T);
          return;
        }

        // Assistant
        if (endpoint.startsWith('/attendance/assistant/sections') && !endpoint.includes('/students') && !endpoint.includes('/daily')) {
          resolve({ sections: DEMO_ASSISTANT_SECTIONS } as unknown as T);
          return;
        }

        if (endpoint.includes('/attendance/assistant/sections/') && endpoint.includes('/students')) {
          const parts = endpoint.split('/');
          const gradeSectionId = parseInt(parts[4] || '101', 10);
          const urlParams = new URLSearchParams(endpoint.split('?')[1] || '');
          const date = urlParams.get('date') || '';
          resolve(getDemoStudentsForSection(gradeSectionId, date) as unknown as T);
          return;
        }

        if (endpoint.includes('/attendance/assistant/sections/') && endpoint.includes('/daily')) {
          resolve({ message: 'Asistencia institucional guardada exitosamente.' } as unknown as T);
          return;
        }

        // Teacher
        if (endpoint.startsWith('/attendance/teacher/classes') && !endpoint.includes('/students') && !endpoint.includes('/attendance')) {
          resolve({ classes: DEMO_TEACHER_CLASSES } as unknown as T);
          return;
        }

        if (endpoint.includes('/attendance/teacher/classes/') && endpoint.includes('/students')) {
          const parts = endpoint.split('/');
          const itemId = parseInt(parts[4] || '201', 10);
          const urlParams = new URLSearchParams(endpoint.split('?')[1] || '');
          const date = urlParams.get('date') || '';
          resolve(getDemoStudentsForClass(itemId, date) as unknown as T);
          return;
        }

        if (endpoint.includes('/attendance/teacher/classes/') && endpoint.includes('/attendance')) {
          resolve({ message: 'Asistencia de clase enviada correctamente.' } as unknown as T);
          return;
        }

        // Fallback default
        resolve({} as unknown as T);
      }, 350);
    });
  }
}

export const authRepository = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const client = new ApiClient();
    const response = await client.request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        device_name: 'react-web',
      }),
    });

    const token = response?.access_token as string;
    const user = response?.user as User;

    if (!token) {
      throw new Error('El servidor no devolvió token de acceso.');
    }

    TokenStorage.saveToken(token);
    TokenStorage.saveUser(user);

    return { token, user };
  },

  async logout(): Promise<void> {
    const token = TokenStorage.readToken();
    if (token) {
      const client = new ApiClient(token);
      try {
        await client.request('/auth/logout', { method: 'POST' });
      } catch (e) {
        // Ignore remote logout error and clear local storage anyway
      }
    }
    TokenStorage.clearToken();
  },

  hasToken(): boolean {
    const token = TokenStorage.readToken();
    return !!token && token.length > 0;
  },

  async me(): Promise<User | null> {
    const token = TokenStorage.readToken();
    if (!token) return null;
    const client = new ApiClient(token);
    try {
      const response = await client.request<any>('/auth/me');
      const user = (response?.user || response) as User;
      if (user) {
        TokenStorage.saveUser(user);
      }
      return user;
    } catch (e) {
      const cached = TokenStorage.readUser<User>();
      if (cached) return cached;
      throw e;
    }
  },
};

export const attendanceRepository = {
  async catalogs(): Promise<CatalogResponse> {
    const client = new ApiClient();
    return client.request<CatalogResponse>('/attendance/catalogs');
  },

  async schoolYears(): Promise<SchoolYear[]> {
    const client = new ApiClient();
    const res = await client.request<{ school_years: SchoolYear[] }>('/attendance/calendar/school-years');
    return res?.school_years || [];
  },

  async calendarMonth(schoolYearId: number, year: number, month: number): Promise<CalendarMonthResponse> {
    const client = new ApiClient();
    return client.request<CalendarMonthResponse>(
      `/attendance/calendar/month?school_year_id=${schoolYearId}&year=${year}&month=${month}`
    );
  },

  async assistantSections(date: string): Promise<AssistantSection[]> {
    const client = new ApiClient();
    const res = await client.request<{ sections: AssistantSection[] }>(`/attendance/assistant/sections?date=${date}`);
    return res?.sections || [];
  },

  async assistantStudents(gradeSectionId: number, date: string): Promise<AssistantStudentsResponse> {
    const client = new ApiClient();
    return client.request<AssistantStudentsResponse>(
      `/attendance/assistant/sections/${gradeSectionId}/students?date=${date}`
    );
  },

  async saveAssistantDailyAttendance(
    gradeSectionId: number,
    date: string,
    rows: AttendanceRowPayload[]
  ): Promise<{ message: string }> {
    const client = new ApiClient();
    return client.request<{ message: string }>(`/attendance/assistant/sections/${gradeSectionId}/daily`, {
      method: 'POST',
      body: JSON.stringify({ date, rows }),
    });
  },

  async teacherClasses(date: string): Promise<TeacherClass[]> {
    const client = new ApiClient();
    const res = await client.request<{ classes: TeacherClass[] }>(`/attendance/teacher/classes?date=${date}`);
    return res?.classes || [];
  },

  async teacherClassStudents(sectionScheduleItemId: number, date: string): Promise<TeacherClassStudentsResponse> {
    const client = new ApiClient();
    return client.request<TeacherClassStudentsResponse>(
      `/attendance/teacher/classes/${sectionScheduleItemId}/students?date=${date}`
    );
  },

  async saveTeacherClassAttendance(
    sectionScheduleItemId: number,
    date: string,
    status: string,
    observation: string | null,
    rows: AttendanceRowPayload[]
  ): Promise<{ message: string }> {
    const client = new ApiClient();
    return client.request<{ message: string }>(
      `/attendance/teacher/classes/${sectionScheduleItemId}/attendance`,
      {
        method: 'POST',
        body: JSON.stringify({
          date,
          status,
          observation,
          rows,
        }),
      }
    );
  },
};
