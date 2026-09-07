import '../../../core/api/api_client.dart';
import '../../../core/storage/token_storage.dart';

class AttendanceRepository {
  AttendanceRepository({
    TokenStorage? tokenStorage,
  }) : _tokenStorage = tokenStorage ?? TokenStorage();

  final TokenStorage _tokenStorage;

  Future<ApiClient> _client() async {
    final token = await _tokenStorage.readToken();

    if (token == null || token.isEmpty) {
      throw Exception('No hay sesión activa.');
    }

    return ApiClient(token: token);
  }

  Future<Map<String, dynamic>> catalogs() async {
    final client = await _client();
    return client.get('/attendance/catalogs');
  }

  Future<List<dynamic>> schoolYears() async {
    final client = await _client();
    final response = await client.get('/attendance/calendar/school-years');

    return response['school_years'] as List<dynamic>? ?? [];
  }

  Future<Map<String, dynamic>> calendarMonth({
    required int schoolYearId,
    required int year,
    required int month,
  }) async {
    final client = await _client();

    return client.get(
      '/attendance/calendar/month?school_year_id=$schoolYearId&year=$year&month=$month',
    );
  }

  Future<Map<String, dynamic>> calendarDay({
    required int schoolYearId,
    required String date,
  }) async {
    final client = await _client();

    return client.get(
      '/attendance/calendar/day?school_year_id=$schoolYearId&date=$date',
    );
  }

  Future<List<dynamic>> assistantSections({
    required String date,
  }) async {
    final client = await _client();
    final response = await client.get('/attendance/assistant/sections?date=$date');

    return response['sections'] as List<dynamic>? ?? [];
  }

  Future<Map<String, dynamic>> assistantStudents({
    required int gradeSectionId,
    required String date,
  }) async {
    final client = await _client();

    return client.get(
      '/attendance/assistant/sections/$gradeSectionId/students?date=$date',
    );
  }

  Future<Map<String, dynamic>> saveAssistantDailyAttendance({
    required int gradeSectionId,
    required String date,
    required List<Map<String, dynamic>> rows,
  }) async {
    final client = await _client();

    return client.post(
      '/attendance/assistant/sections/$gradeSectionId/daily',
      {
        'date': date,
        'rows': rows,
      },
    );
  }

  Future<List<dynamic>> teacherClasses({
    required String date,
  }) async {
    final client = await _client();
    final response = await client.get('/attendance/teacher/classes?date=$date');

    return response['classes'] as List<dynamic>? ?? [];
  }

  Future<Map<String, dynamic>> teacherClassStudents({
    required int sectionScheduleItemId,
    required String date,
  }) async {
    final client = await _client();

    return client.get(
      '/attendance/teacher/classes/$sectionScheduleItemId/students?date=$date',
    );
  }

  Future<Map<String, dynamic>> saveTeacherClassAttendance({
    required int sectionScheduleItemId,
    required String date,
    required String status,
    String? observation,
    required List<Map<String, dynamic>> rows,
  }) async {
    final client = await _client();

    return client.post(
      '/attendance/teacher/classes/$sectionScheduleItemId/attendance',
      {
        'date': date,
        'status': status,
        'observation': observation,
        'rows': rows,
      },
    );
  }
}
