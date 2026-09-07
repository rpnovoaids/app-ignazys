import 'package:flutter/material.dart';

import '../data/attendance_repository.dart';
import 'teacher_class_students_page.dart';

class TeacherClassesPage extends StatefulWidget {
  const TeacherClassesPage({super.key});

  @override
  State<TeacherClassesPage> createState() => _TeacherClassesPageState();
}

class _TeacherClassesPageState extends State<TeacherClassesPage> {
  final AttendanceRepository _repository = AttendanceRepository();

  DateTime _selectedDate = DateTime.now();
  bool _isLoading = true;
  String? _errorMessage;
  List<dynamic> _classes = [];

  @override
  void initState() {
    super.initState();
    _loadClasses();
  }

  String get _dateText => _formatDate(_selectedDate);

  String _formatDate(DateTime date) {
    final month = date.month.toString().padLeft(2, '0');
    final day = date.day.toString().padLeft(2, '0');
    return '${date.year}-$month-$day';
  }

  Future<void> _loadClasses() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final classes = await _repository.teacherClasses(date: _dateText);

      if (!mounted) return;

      setState(() {
        _classes = classes;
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

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2020),
      lastDate: DateTime(2035),
    );

    if (picked == null) return;

    setState(() {
      _selectedDate = picked;
    });

    await _loadClasses();
  }

  Color _statusColor(String? status) {
    switch (status) {
      case 'submitted':
        return Colors.green;
      case 'draft':
        return Colors.orange;
      case 'locked':
        return Colors.blueGrey;
      default:
        return Colors.grey;
    }
  }

  String _statusLabel(String? status) {
    switch (status) {
      case 'submitted':
        return 'Enviada';
      case 'draft':
        return 'Borrador';
      case 'locked':
        return 'Bloqueada';
      default:
        return 'Pendiente';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mis clases'),
        actions: [
          IconButton(
            onPressed: _loadClasses,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Column(
        children: [
          Material(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            child: ListTile(
              leading: const Icon(Icons.calendar_month_outlined),
              title: const Text('Fecha'),
              subtitle: Text(_dateText),
              trailing: TextButton(
                onPressed: _pickDate,
                child: const Text('Cambiar'),
              ),
            ),
          ),
          Expanded(
            child: _isLoading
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
                : _classes.isEmpty
                ? const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'No tienes clases programadas para esta fecha.',
                  textAlign: TextAlign.center,
                ),
              ),
            )
                : ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: _classes.length,
              separatorBuilder: (_, __) => const SizedBox(height: 8),
              itemBuilder: (context, index) {
                final item = _classes[index] as Map<String, dynamic>;
                final id = int.tryParse('${item['id']}') ?? 0;
                final status = item['status']?.toString();

                return Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: _statusColor(status),
                      child: const Icon(
                        Icons.checklist_outlined,
                        color: Colors.white,
                      ),
                    ),
                    title: Text(
                      item['label']?.toString() ??
                          item['area_name']?.toString() ??
                          'Clase',
                    ),
                    subtitle: Text(
                      [
                        item['section']?.toString(),
                        item['time']?.toString(),
                        _statusLabel(status),
                      ]
                          .where((value) =>
                      value != null && value.isNotEmpty)
                          .join(' | '),
                    ),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: id <= 0
                        ? null
                        : () async {
                      final updated = await Navigator.of(context).push<bool>(
                        MaterialPageRoute(
                          builder: (_) => TeacherClassStudentsPage(
                            sectionScheduleItemId: id,
                            classLabel: item['label']?.toString() ?? 'Clase',
                            date: _dateText,
                          ),
                        ),
                      );

                      if (updated == true) {
                        await _loadClasses();
                      }
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
