import 'package:flutter/material.dart';

import 'assistant_sections_page.dart';
import 'teacher_classes_page.dart';

class AttendanceHomePage extends StatelessWidget {
  const AttendanceHomePage({
    super.key,
    required this.roles,
  });

  final List<String> roles;

  bool get _isAssistant => roles.contains('assistant');
  bool get _isTeacher => roles.contains('teacher');
  bool get _isSupervisor =>
      roles.contains('super_admin') ||
          roles.contains('director') ||
          roles.contains('subdirector');

  @override
  Widget build(BuildContext context) {
    final canUseAssistantFlow = _isAssistant || _isSupervisor;
    final canUseTeacherFlow = _isTeacher || _isSupervisor;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Asistencia'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            'Selecciona el tipo de asistencia',
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 16),

          if (canUseAssistantFlow)
            Card(
              child: ListTile(
                leading: const Icon(Icons.groups_outlined),
                title: const Text('Asistencia institucional'),
                subtitle: const Text('Registro diario por auxiliar y sección.'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => const AssistantSectionsPage(),
                    ),
                  );
                },
              ),
            ),

          if (canUseTeacherFlow)
            Card(
              child: ListTile(
                leading: const Icon(Icons.fact_check_outlined),
                title: const Text('Asistencia por clase'),
                subtitle: const Text('Registro por docente, curso y hora.'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => const TeacherClassesPage(),
                    ),
                  );
                },
              ),
            ),

          if (!canUseAssistantFlow && !canUseTeacherFlow)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text(
                  'Tu usuario no tiene roles habilitados para registrar asistencia.',
                ),
              ),
            ),
        ],
      ),
    );
  }
}
