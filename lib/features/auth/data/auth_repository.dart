import '../../../core/api/api_client.dart';
import '../../../core/storage/token_storage.dart';

class AuthRepository {
  AuthRepository({
    ApiClient? apiClient,
    TokenStorage? tokenStorage,
  })  : _apiClient = apiClient ?? ApiClient(),
        _tokenStorage = tokenStorage ?? TokenStorage();

  final ApiClient _apiClient;
  final TokenStorage _tokenStorage;

  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final response = await _apiClient.post('/auth/login', {
      'email': email,
      'password': password,
      'device_name': 'flutter-android',
    });

    final token = response['access_token'] as String?;
    final user = response['user'];

    if (token == null || token.isEmpty) {
      throw Exception('El servidor no devolvió token de acceso.');
    }

    await _tokenStorage.saveToken(token);

    return {
      'token': token,
      'user': user,
    };
  }

  Future<void> logout() async {
    final token = await _tokenStorage.readToken();

    if (token != null && token.isNotEmpty) {
      final client = ApiClient(token: token);

      try {
        await client.post('/auth/logout', {});
      } catch (_) {
        // Si falla el logout remoto, igual eliminamos el token local.
      }
    }

    await _tokenStorage.clearToken();
  }

  Future<bool> hasToken() async {
    final token = await _tokenStorage.readToken();
    return token != null && token.isNotEmpty;
  }

  Future<Map<String, dynamic>?> me() async {
    final token = await _tokenStorage.readToken();

    if (token == null || token.isEmpty) {
      return null;
    }

    final client = ApiClient(token: token);
    return client.get('/auth/me');
  }
}