import 'package:flutter/material.dart';

import '../data/attendance_repository.dart';
import 'assistant_students_page.dart';

class AssistantSectionsPage extends StatefulWidget {
  const AssistantSectionsPage({super.key});

  @override
  State<AssistantSectionsPage> createState() => _AssistantSectionsPageState();
}

class _AssistantSectionsPageState extends State<AssistantSectionsPage> {
  final AttendanceRepository _repository = AttendanceRepository();

  DateTime _selectedDate = DateTime.now();
  bool _isLoading = true;
  String? _errorMessage;
  List<dynamic> _sections = [];

  @override
  void initState() {
    super.initState();
    _loadSections();
  }

  String get _dateText => _formatDate(_selectedDate);

  String _formatDate(DateTime date) {
    final month = date.month.toString().padLeft(2, '0');
    final day = date.day.toString().padLeft(2, '0');
    return '${date.year}-$month-$day';
  }

  Future<void> _loadSections() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final sections = await _repository.assistantSections(date: _dateText);

      if (!mounted) return;

      setState(() {
        _sections = sections;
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

    await _loadSections();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Secciones asignadas'),
        actions: [
          IconButton(
            onPressed: _loadSections,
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
                ? _ErrorView(
              message: _errorMessage!,
              onRetry: _loadSections,
            )
                : _sections.isEmpty
                ? const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'No tienes secciones asignadas para esta fecha.',
                  textAlign: TextAlign.center,
                ),
              ),
            )
                : ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: _sections.length,
              separatorBuilder: (_, __) => const SizedBox(height: 8),
              itemBuilder: (context, index) {
                final item = _sections[index] as Map<String, dynamic>;
                final gradeSectionId =
                    int.tryParse('${item['grade_section_id']}') ?? 0;

                return Card(
                  child: ListTile(
                    leading: const Icon(Icons.class_outlined),
                    title: Text(
                      item['section']?.toString() ?? 'Sección',
                    ),
                    subtitle: Text(
                      item['school_year']?.toString() ?? '',
                    ),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: gradeSectionId <= 0
                        ? null
                        : () async {
                      final updated = await Navigator.of(context).push<bool>(
                        MaterialPageRoute(
                          builder: (_) => AssistantStudentsPage(
                            gradeSectionId: gradeSectionId,
                            sectionLabel: item['section']?.toString() ?? 'Sección',
                            date: _dateText,
                          ),
                        ),
                      );

                      if (updated == true) {
                        await _loadSections();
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

class _ErrorView extends StatelessWidget {
  const _ErrorView({
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.red),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: onRetry,
              child: const Text('Reintentar'),
            ),
          ],
        ),
      ),
    );
  }
}
