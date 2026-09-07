import 'package:flutter/material.dart';

import '../../attendance/presentation/attendance_home_page.dart';
import '../../auth/data/auth_repository.dart';
import '../../auth/presentation/login_page.dart';
import '../../calendarization/presentation/calendarization_page.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final AuthRepository _authRepository = AuthRepository();

  bool _isLoading = true;
  Map<String, dynamic>? _user;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadMe();
  }

  Future<void> _loadMe() async {
    try {
      final user = await _authRepository.me();

      if (!mounted) return;

      setState(() {
        _user = user;
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;

      setState(() {
        _errorMessage = error.toString().replaceFirst('Exception: ', '');
        _isLoading = false;
      });
    }
  }

  Future<void> _logout() async {
    await _authRepository.logout();

    if (!mounted) return;

    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => const LoginPage()),
    );
  }

  List<String> get _roles {
    final rawRoles = _user?['roles'];

    if (rawRoles is List) {
      return rawRoles.map((role) => role.toString()).toList();
    }

    return [];
  }

  String get _rolesInSpanish {
    if (_roles.isEmpty) {
      return 'Sin rol asignado';
    }

    return _roles.map(_roleLabel).join(', ');
  }

  String _roleLabel(String role) {
    switch (role) {
      case 'super_admin':
        return 'Super administrador';
      case 'director':
        return 'Director';
      case 'subdirector':
        return 'Subdirector';
      case 'teacher':
        return 'Docente';
      case 'assistant':
        return 'Auxiliar';
      case 'parent':
      case 'guardian':
        return 'Apoderado';
      case 'student':
        return 'Estudiante';
      default:
        return role
            .replaceAll('_', ' ')
            .split(' ')
            .map((word) {
          if (word.isEmpty) return word;
          return word[0].toUpperCase() + word.substring(1);
        })
            .join(' ');
    }
  }

  bool get _canSeeCalendarization {
    return _roles.any((role) => [
      'super_admin',
      'director',
      'subdirector',
      'assistant',
      'teacher',
    ].contains(role));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Inicio'),
        actions: [
          IconButton(
            onPressed: _logout,
            icon: const Icon(Icons.logout),
            tooltip: 'Cerrar sesión',
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _errorMessage != null
          ? Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            _errorMessage!,
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.red),
          ),
        ),
      )
          : RefreshIndicator(
        onRefresh: _loadMe,
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: Image.asset(
                    'assets/images/favicon.png',
                    width: 64,
                    height: 64,
                    fit: BoxFit.contain,
                    errorBuilder: (context, error, stackTrace) {
                      return Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(
                          color: Theme.of(context).colorScheme.primaryContainer,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Icon(Icons.school_outlined),
                      );
                    },
                  ),
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Text(
                    'Sistema de Gestión Educativa',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Card(
              child: ListTile(
                leading: const Icon(Icons.person_outline),
                title: Text(_user?['name']?.toString() ?? '-'),
                subtitle: Text(_user?['email']?.toString() ?? '-'),
              ),
            ),
            const SizedBox(height: 12),
            Card(
              child: ListTile(
                leading: const Icon(Icons.badge_outlined),
                title: const Text('Rol del usuario'),
                subtitle: Text(_rolesInSpanish),
              ),
            ),
            const SizedBox(height: 24),
            const Text(
              'Menú principal',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            Card(
              child: ListTile(
                leading: const Icon(Icons.fact_check_outlined),
                title: const Text('Asistencia'),
                subtitle: const Text(
                  'Registro institucional y registro por clase',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => AttendanceHomePage(
                        roles: _roles,
                      ),
                    ),
                  );
                },
              ),
            ),
            if (_canSeeCalendarization) ...[
              const SizedBox(height: 8),
              Card(
                child: ListTile(
                  leading: const Icon(Icons.calendar_month_outlined),
                  title: const Text('Calendarización'),
                  subtitle: const Text(
                    'Consulta de días lectivos, feriados y fechas sin asistencia',
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => const CalendarizationPage(),
                      ),
                    );
                  },
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
