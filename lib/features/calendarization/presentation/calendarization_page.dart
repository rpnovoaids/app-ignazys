
import 'package:flutter/material.dart';

import '../../attendance/data/attendance_repository.dart';

class CalendarizationPage extends StatefulWidget {
  const CalendarizationPage({super.key});

  @override
  State<CalendarizationPage> createState() => _CalendarizationPageState();
}

class _CalendarizationPageState extends State<CalendarizationPage> {
  final AttendanceRepository _repository = AttendanceRepository();

  DateTime _selectedMonth = DateTime(DateTime.now().year, DateTime.now().month);
  DateTime? _selectedDateFilter;
  String? _selectedDayTypeFilter;

  bool _isLoading = true;
  String? _errorMessage;

  List<dynamic> _schoolYears = [];
  int? _selectedSchoolYearId;

  Map<String, dynamic>? _calendarResponse;
  List<dynamic> _days = [];

  @override
  void initState() {
    super.initState();
    _loadInitialData();
  }

  Future<void> _loadInitialData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final schoolYears = await _repository.schoolYears();
      int? selectedId;

      for (final raw in schoolYears) {
        final item = raw as Map<String, dynamic>;
        if ((item['is_active'] as bool? ?? false) == true) {
          selectedId = int.tryParse('${item['id']}');
          break;
        }
      }

      if (selectedId == null && schoolYears.isNotEmpty) {
        selectedId = int.tryParse('${(schoolYears.first as Map<String, dynamic>)['id']}');
      }

      if (!mounted) return;

      setState(() {
        _schoolYears = schoolYears;
        _selectedSchoolYearId = selectedId;
      });

      await _loadMonth();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = error.toString().replaceFirst('Exception: ', '');
        _isLoading = false;
      });
    }
  }

  Future<void> _loadMonth() async {
    if (_selectedSchoolYearId == null) {
      setState(() {
        _isLoading = false;
        _errorMessage = 'No existe periodo escolar para consultar.';
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final response = await _repository.calendarMonth(
        schoolYearId: _selectedSchoolYearId!,
        year: _selectedMonth.year,
        month: _selectedMonth.month,
      );

      if (!mounted) return;

      setState(() {
        _calendarResponse = response;
        _days = response['days'] as List<dynamic>? ?? [];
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

  Future<void> _pickMonth() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedMonth,
      firstDate: DateTime(2020),
      lastDate: DateTime(2035),
      helpText: 'Selecciona un día del mes a consultar',
      cancelText: 'Cancelar',
      confirmText: 'Aceptar',
    );

    if (picked == null) return;

    setState(() {
      _selectedMonth = DateTime(picked.year, picked.month);
      _selectedDateFilter = null;
    });

    await _loadMonth();
  }

  Future<void> _pickDateFilter() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDateFilter ?? _selectedMonth,
      firstDate: DateTime(2020),
      lastDate: DateTime(2035),
      helpText: 'Filtrar por fecha',
      cancelText: 'Cancelar',
      confirmText: 'Aceptar',
    );

    if (picked == null) return;

    final monthChanged = picked.year != _selectedMonth.year || picked.month != _selectedMonth.month;

    setState(() {
      _selectedDateFilter = picked;
      _selectedMonth = DateTime(picked.year, picked.month);
    });

    if (monthChanged) {
      await _loadMonth();
    }
  }

  void _clearFilters() {
    setState(() {
      _selectedDateFilter = null;
      _selectedDayTypeFilter = null;
    });
  }

  String _dateKey(DateTime date) {
    final month = date.month.toString().padLeft(2, '0');
    final day = date.day.toString().padLeft(2, '0');
    return '${date.year}-$month-$day';
  }

  String _formatDateEs(String? value) {
    if (value == null || value.isEmpty) return '-';
    final date = DateTime.tryParse(value);
    if (date == null) return value;
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');
    return '$day/$month/${date.year}';
  }

  String _monthLabel(DateTime date) {
    const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    return '${months[date.month - 1]} ${date.year}';
  }

  String _dayNameEs(String? value) {
    if (value == null || value.isEmpty) return '';
    const labels = {
      'monday': 'lunes', 'tuesday': 'martes', 'wednesday': 'miércoles', 'thursday': 'jueves',
      'friday': 'viernes', 'saturday': 'sábado', 'sunday': 'domingo',
      'lunes': 'lunes', 'martes': 'martes', 'miércoles': 'miércoles', 'miercoles': 'miércoles',
      'jueves': 'jueves', 'viernes': 'viernes', 'sábado': 'sábado', 'sabado': 'sábado', 'domingo': 'domingo',
    };
    return labels[value.toLowerCase()] ?? value;
  }

  Color _dayColor(Map<String, dynamic> day) {
    final required = day['is_attendance_required'] as bool? ?? false;
    final type = day['day_type']?.toString();
    if (!required) return Colors.red;
    switch (type) {
      case 'school_day': return Colors.green;
      case 'special_day': return Colors.blue;
      case 'suspension': return Colors.orange;
      case 'holiday': return Colors.red;
      default: return Colors.blueGrey;
    }
  }

  IconData _dayIcon(Map<String, dynamic> day) {
    return (day['is_attendance_required'] as bool? ?? false)
        ? Icons.check_circle_outline
        : Icons.block_outlined;
  }

  Map<String, String> get _dayTypeOptions {
    final raw = _calendarResponse?['day_types'];
    if (raw is Map) {
      return raw.map((key, value) => MapEntry(key.toString(), value.toString()));
    }
    return const {
      'school_day': 'Día lectivo',
      'holiday': 'Feriado',
      'non_working_day': 'Día no laborable',
      'suspension': 'Suspensión',
      'special_day': 'Día especial',
    };
  }

  List<dynamic> get _filteredDays {
    return _days.where((raw) {
      final day = raw as Map<String, dynamic>;
      if (_selectedDateFilter != null && day['date']?.toString() != _dateKey(_selectedDateFilter!)) {
        return false;
      }
      if (_selectedDayTypeFilter != null && _selectedDayTypeFilter!.isNotEmpty) {
        if (day['day_type']?.toString() != _selectedDayTypeFilter) return false;
      }
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final summary = _calendarResponse?['summary'] as Map<String, dynamic>?;
    final filteredDays = _filteredDays;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Calendarización'),
        actions: [IconButton(onPressed: _loadMonth, icon: const Icon(Icons.refresh))],
      ),
      body: Column(
        children: [
          Material(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
              child: Column(
                children: [
                  DropdownButtonFormField<int>(
                    value: _selectedSchoolYearId,
                    isExpanded: true,
                    decoration: const InputDecoration(labelText: 'Periodo escolar', border: OutlineInputBorder()),
                    items: _schoolYears.map((raw) {
                      final item = raw as Map<String, dynamic>;
                      final id = int.tryParse('${item['id']}');
                      return DropdownMenuItem<int>(value: id, child: Text(item['name']?.toString() ?? 'Periodo'));
                    }).toList(),
                    onChanged: (value) async {
                      setState(() => _selectedSchoolYearId = value);
                      await _loadMonth();
                    },
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(child: OutlinedButton.icon(onPressed: _pickMonth, icon: const Icon(Icons.calendar_month_outlined), label: Text(_monthLabel(_selectedMonth)))),
                      const SizedBox(width: 8),
                      IconButton.outlined(onPressed: _clearFilters, icon: const Icon(Icons.filter_alt_off_outlined), tooltip: 'Limpiar filtros'),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(child: OutlinedButton.icon(onPressed: _pickDateFilter, icon: const Icon(Icons.event_outlined), label: Text(_selectedDateFilter == null ? 'Filtrar fecha' : _formatDateEs(_dateKey(_selectedDateFilter!))))),
                      const SizedBox(width: 8),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _selectedDayTypeFilter,
                          isExpanded: true,
                          decoration: const InputDecoration(labelText: 'Tipo de día', border: OutlineInputBorder()),
                          items: [
                            const DropdownMenuItem<String>(value: null, child: Text('Todos')),
                            ..._dayTypeOptions.entries.map((entry) => DropdownMenuItem<String>(value: entry.key, child: Text(entry.value))),
                          ],
                          onChanged: (value) => setState(() => _selectedDayTypeFilter = value),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (summary != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Row(children: [
                Expanded(child: _SummaryCard(title: 'Calendarizados', value: '${summary['total_calendarized'] ?? 0}')),
                const SizedBox(width: 8),
                Expanded(child: _SummaryCard(title: 'Con asistencia', value: '${summary['attendance_required'] ?? 0}')),
                const SizedBox(width: 8),
                Expanded(child: _SummaryCard(title: 'Sin asistencia', value: '${summary['attendance_not_required'] ?? 0}')),
              ]),
            ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Align(alignment: Alignment.centerLeft, child: Text('${filteredDays.length} resultado(s)', style: Theme.of(context).textTheme.bodySmall)),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _errorMessage != null
                ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(_errorMessage!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.red))))
                : filteredDays.isEmpty
                ? const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('No hay fechas que coincidan con los filtros.', textAlign: TextAlign.center)))
                : ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
              itemCount: filteredDays.length,
              separatorBuilder: (_, __) => const SizedBox(height: 8),
              itemBuilder: (context, index) {
                final day = filteredDays[index] as Map<String, dynamic>;
                final required = day['is_attendance_required'] as bool? ?? false;
                final color = _dayColor(day);
                return Card(
                  child: ListTile(
                    leading: CircleAvatar(backgroundColor: color.withOpacity(0.14), child: Icon(_dayIcon(day), color: color)),
                    title: Text('${_formatDateEs(day['date']?.toString())} - ${day['day_type_label'] ?? ''}'),
                    subtitle: Text([
                      _dayNameEs(day['day_name']?.toString()),
                      day['name']?.toString(),
                      required ? 'Requiere asistencia' : 'No requiere asistencia',
                    ].where((value) => value != null && value.isNotEmpty).join(' | ')),
                    trailing: Icon(required ? Icons.check_circle : Icons.cancel_outlined, color: color),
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

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({required this.title, required this.value});
  final String title;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
        child: Column(children: [
          Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          Text(title, textAlign: TextAlign.center, style: Theme.of(context).textTheme.bodySmall),
        ]),
      ),
    );
  }
}
