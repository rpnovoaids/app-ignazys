
import 'package:flutter/material.dart';

import '../data/attendance_repository.dart';

class TeacherClassStudentsPage extends StatefulWidget {
  const TeacherClassStudentsPage({
    super.key,
    required this.sectionScheduleItemId,
    required this.classLabel,
    required this.date,
  });

  final int sectionScheduleItemId;
  final String classLabel;
  final String date;

  @override
  State<TeacherClassStudentsPage> createState() => _TeacherClassStudentsPageState();
}

class _TeacherClassStudentsPageState extends State<TeacherClassStudentsPage> {
  final AttendanceRepository _repository = AttendanceRepository();
  final TextEditingController _searchController = TextEditingController();

  bool _isLoading = true;
  bool _isSaving = false;
  bool _attendanceAllowed = true;
  bool _showAdvancedFilters = false;
  String? _errorMessage;
  String? _infoMessage;
  String _searchText = '';
  String? _advancedKindFilter;
  bool? _advancedJustificationFilter;

  List<dynamic> _incidentTypes = [];
  List<dynamic> _justificationReasons = [];
  List<dynamic> _students = [];

  final Map<int, int?> _incidentByEnrollment = {};
  final Map<int, int?> _justificationReasonByEnrollment = {};
  final Map<int, String> _justificationStatusByEnrollment = {};
  final Map<int, bool> _hasEvidenceByEnrollment = {};
  final Map<int, TextEditingController> _lateControllers = {};
  final Map<int, TextEditingController> _observationControllers = {};

  @override
  void initState() {
    super.initState();
    _searchController.addListener(() => setState(() => _searchText = _searchController.text.trim().toLowerCase()));
    _loadData();
  }

  @override
  void dispose() {
    _searchController.dispose();
    for (final controller in _lateControllers.values) { controller.dispose(); }
    for (final controller in _observationControllers.values) { controller.dispose(); }
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() { _isLoading = true; _errorMessage = null; _infoMessage = null; });
    try {
      final catalogs = await _repository.catalogs();
      final response = await _repository.teacherClassStudents(sectionScheduleItemId: widget.sectionScheduleItemId, date: widget.date);
      final incidentTypes = catalogs['incident_types'] as List<dynamic>? ?? [];
      final justificationReasons = catalogs['justification_reasons'] as List<dynamic>? ?? [];
      final students = response['students'] as List<dynamic>? ?? [];
      final defaultIncidentId = _defaultIncidentTypeId(incidentTypes);

      for (final rawStudent in students) {
        final student = rawStudent as Map<String, dynamic>;
        final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
        final attendance = student['attendance'] as Map<String, dynamic>?;
        if (enrollmentId <= 0) continue;
        _incidentByEnrollment[enrollmentId] = int.tryParse('${attendance?['incident_type_id'] ?? defaultIncidentId}');
        _justificationReasonByEnrollment[enrollmentId] = int.tryParse('${attendance?['justification_reason_id'] ?? ''}');
        _justificationStatusByEnrollment[enrollmentId] = attendance?['justification_status']?.toString() ?? 'not_required';
        _hasEvidenceByEnrollment[enrollmentId] = attendance?['has_evidence'] as bool? ?? false;
        _lateControllers.putIfAbsent(enrollmentId, () => TextEditingController(text: attendance?['arrival_minutes_late']?.toString() ?? ''));
        _observationControllers.putIfAbsent(enrollmentId, () => TextEditingController(text: attendance?['observation']?.toString() ?? ''));
      }

      if (!mounted) return;
      setState(() {
        _incidentTypes = incidentTypes;
        _justificationReasons = justificationReasons;
        _students = students;
        _attendanceAllowed = response['attendance_allowed'] as bool? ?? true;
        _infoMessage = response['message']?.toString();
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() { _errorMessage = error.toString().replaceFirst('Exception: ', ''); _isLoading = false; });
    }
  }

  int? _defaultIncidentTypeId(List<dynamic> incidentTypes) {
    for (final item in incidentTypes) {
      final type = item as Map<String, dynamic>;
      final kind = type['kind']?.toString();
      final scope = type['scope']?.toString();
      if ((scope == 'session' || scope == 'both') && kind == 'present') return int.tryParse('${type['id']}');
    }
    for (final item in incidentTypes) {
      final type = item as Map<String, dynamic>;
      final scope = type['scope']?.toString();
      if (scope == 'session' || scope == 'both') return int.tryParse('${type['id']}');
    }
    return null;
  }

  List<dynamic> get _availableIncidentTypes => _incidentTypes.where((raw) {
    final item = raw as Map<String, dynamic>;
    final scope = item['scope']?.toString();
    return scope == 'session' || scope == 'both';
  }).toList();

  Map<String, dynamic>? _incidentById(int? id) {
    if (id == null) return null;
    for (final raw in _availableIncidentTypes) {
      final item = raw as Map<String, dynamic>;
      if (int.tryParse('${item['id']}') == id) return item;
    }
    return null;
  }

  String? _incidentKind(int? incidentId) => _incidentById(incidentId)?['kind']?.toString();
  bool _requiresLateMinutes(int? incidentId) {
    final incident = _incidentById(incidentId);
    return incident?['kind']?.toString() == 'late' || (incident?['affects_punctuality'] as bool? ?? false);
  }
  bool _requiresJustification(int? incidentId) => _incidentById(incidentId)?['requires_justification'] as bool? ?? false;
  bool _requiresEvidence(int? incidentId) => _incidentById(incidentId)?['requires_evidence'] as bool? ?? false;

  List<dynamic> get _filteredStudents {
    return _students.where((rawStudent) {
      final student = rawStudent as Map<String, dynamic>;
      final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
      final incidentId = _incidentByEnrollment[enrollmentId];
      if (_searchText.isNotEmpty) {
        final text = [student['student_name'], student['document_number'], student['first_name'], student['last_name'], student['middle_name']]
            .where((value) => value != null).map((value) => value.toString().toLowerCase()).join(' ');
        if (!text.contains(_searchText)) return false;
      }
      if (_advancedKindFilter != null && _advancedKindFilter!.isNotEmpty && _incidentKind(incidentId) != _advancedKindFilter) return false;
      if (_advancedJustificationFilter != null && _requiresJustification(incidentId) != _advancedJustificationFilter) return false;
      return true;
    }).toList();
  }

  int? _incidentIdByKind(String kind) {
    for (final raw in _availableIncidentTypes) {
      final incident = raw as Map<String, dynamic>;
      if (incident['kind']?.toString() == kind) return int.tryParse('${incident['id']}');
    }
    return null;
  }

  void _setIncidentForEnrollment(int enrollmentId, int? value) {
    _incidentByEnrollment[enrollmentId] = value;
    if (!_requiresLateMinutes(value)) _lateControllers[enrollmentId]?.clear();
    if (_requiresJustification(value)) {
      _justificationStatusByEnrollment[enrollmentId] = 'pending';
    } else {
      _justificationReasonByEnrollment[enrollmentId] = null;
      _justificationStatusByEnrollment[enrollmentId] = 'not_required';
      _hasEvidenceByEnrollment[enrollmentId] = false;
    }
  }

  void _applyIncidentToVisibleStudents(int? incidentTypeId) {
    if (incidentTypeId == null) return;
    setState(() {
      for (final rawStudent in _filteredStudents) {
        final student = rawStudent as Map<String, dynamic>;
        final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
        if (enrollmentId > 0) _setIncidentForEnrollment(enrollmentId, incidentTypeId);
      }
    });
  }

  void _markAllByKind(String kind) {
    final incidentId = _incidentIdByKind(kind);
    if (incidentId == null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('No existe una incidencia configurada para $kind.')));
      return;
    }
    setState(() {
      for (final rawStudent in _students) {
        final student = rawStudent as Map<String, dynamic>;
        final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
        if (enrollmentId > 0) _setIncidentForEnrollment(enrollmentId, incidentId);
      }
    });
  }

  Future<void> _save() async {
    for (final rawStudent in _students) {
      final student = rawStudent as Map<String, dynamic>;
      final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
      final incidentId = _incidentByEnrollment[enrollmentId];
      if (incidentId == null) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Selecciona una incidencia para todos los estudiantes.')));
        return;
      }
      if (_requiresLateMinutes(incidentId)) {
        final value = _lateControllers[enrollmentId]?.text.trim() ?? '';
        if (value.isEmpty || int.tryParse(value) == null) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Ingresa los minutos de tardanza donde corresponda.')));
          return;
        }
      }
      if (_requiresJustification(incidentId) && _justificationReasonByEnrollment[enrollmentId] == null) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Selecciona el motivo de justificación donde corresponda.')));
        return;
      }
    }

    setState(() => _isSaving = true);
    try {
      final rows = _students.map((rawStudent) {
        final student = rawStudent as Map<String, dynamic>;
        final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
        final incidentId = _incidentByEnrollment[enrollmentId];
        final lateText = _lateControllers[enrollmentId]?.text.trim() ?? '';
        return {
          'enrollment_id': enrollmentId,
          'incident_type_id': incidentId,
          'arrival_minutes_late': lateText.isEmpty ? null : int.tryParse(lateText),
          'justification_reason_id': _requiresJustification(incidentId) ? _justificationReasonByEnrollment[enrollmentId] : null,
          'justification_status': _requiresJustification(incidentId) ? (_justificationStatusByEnrollment[enrollmentId] ?? 'pending') : 'not_required',
          'has_evidence': _hasEvidenceByEnrollment[enrollmentId] ?? false,
          'observation': _observationControllers[enrollmentId]?.text.trim(),
        };
      }).toList();

      final response = await _repository.saveTeacherClassAttendance(sectionScheduleItemId: widget.sectionScheduleItemId, date: widget.date, status: 'submitted', observation: null, rows: rows);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(response['message']?.toString() ?? 'Asistencia guardada correctamente.')));
      Navigator.of(context).pop(true);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.toString().replaceFirst('Exception: ', '')), backgroundColor: Colors.red));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  Color _kindColor(String? kind) {
    switch (kind) {
      case 'present': return Colors.green;
      case 'late': return Colors.orange;
      case 'absence': return Colors.red;
      case 'withdrawal': return Colors.purple;
      default: return Colors.blueGrey;
    }
  }

  String _kindLabel(String? kind) {
    switch (kind) {
      case 'present': return 'Ingreso a tiempo';
      case 'late': return 'Ingreso tarde';
      case 'absence': return 'Falta';
      case 'withdrawal': return 'Retiro';
      default: return 'Otro';
    }
  }

  Widget _advancedFilters() {
    if (!_showAdvancedFilters) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Column(children: [
        Row(children: [
          Expanded(child: DropdownButtonFormField<String>(
            value: _advancedKindFilter,
            isExpanded: true,
            decoration: const InputDecoration(labelText: 'Filtrar incidencia', border: OutlineInputBorder()),
            items: const [
              DropdownMenuItem(value: null, child: Text('Todas')),
              DropdownMenuItem(value: 'present', child: Text('Ingreso a tiempo')),
              DropdownMenuItem(value: 'late', child: Text('Ingreso tarde')),
              DropdownMenuItem(value: 'absence', child: Text('Falta')),
              DropdownMenuItem(value: 'withdrawal', child: Text('Retiro')),
            ],
            onChanged: (value) => setState(() => _advancedKindFilter = value),
          )),
          const SizedBox(width: 8),
          Expanded(child: DropdownButtonFormField<bool>(
            value: _advancedJustificationFilter,
            isExpanded: true,
            decoration: const InputDecoration(labelText: 'Justificación', border: OutlineInputBorder()),
            items: const [
              DropdownMenuItem(value: null, child: Text('Todos')),
              DropdownMenuItem(value: true, child: Text('Requiere')),
              DropdownMenuItem(value: false, child: Text('No requiere')),
            ],
            onChanged: (value) => setState(() => _advancedJustificationFilter = value),
          )),
        ]),
        const SizedBox(height: 10),
        Wrap(spacing: 8, runSpacing: 8, children: [
          FilledButton.tonalIcon(onPressed: () => _markAllByKind('present'), icon: const Icon(Icons.check_circle_outline), label: const Text('Todos a tiempo')),
          FilledButton.tonalIcon(onPressed: () => _markAllByKind('late'), icon: const Icon(Icons.schedule_outlined), label: const Text('Todos tarde')),
          FilledButton.tonalIcon(onPressed: () => _markAllByKind('absence'), icon: const Icon(Icons.cancel_outlined), label: const Text('Todos falta')),
        ]),
      ]),
    );
  }

  Widget _conditionalFields(int enrollmentId, int? incidentId) {
    final requiresLate = _requiresLateMinutes(incidentId);
    final requiresJustification = _requiresJustification(incidentId);
    final requiresEvidence = _requiresEvidence(incidentId);
    if (!requiresLate && !requiresJustification && !requiresEvidence) return const SizedBox.shrink();
    return Column(children: [
      if (requiresLate) ...[
        const SizedBox(height: 12),
        TextField(controller: _lateControllers[enrollmentId], keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Min. de tardanza', border: OutlineInputBorder(), prefixIcon: Icon(Icons.timer_outlined))),
      ],
      if (requiresJustification) ...[
        const SizedBox(height: 12),
        DropdownButtonFormField<int>(
          value: _justificationReasonByEnrollment[enrollmentId],
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'Motivo de justificación', border: OutlineInputBorder(), prefixIcon: Icon(Icons.assignment_outlined)),
          items: _justificationReasons.map((raw) {
            final reason = raw as Map<String, dynamic>;
            final id = int.tryParse('${reason['id']}');
            return DropdownMenuItem<int>(value: id, child: Text(reason['name']?.toString() ?? '-'));
          }).toList(),
          onChanged: (value) => setState(() { _justificationReasonByEnrollment[enrollmentId] = value; _justificationStatusByEnrollment[enrollmentId] = 'pending'; }),
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          value: _justificationStatusByEnrollment[enrollmentId] == 'not_required' ? 'pending' : _justificationStatusByEnrollment[enrollmentId],
          decoration: const InputDecoration(labelText: 'Estado de justificación', border: OutlineInputBorder(), prefixIcon: Icon(Icons.verified_outlined)),
          items: const [
            DropdownMenuItem(value: 'pending', child: Text('Pendiente')),
            DropdownMenuItem(value: 'approved', child: Text('Aprobada')),
            DropdownMenuItem(value: 'rejected', child: Text('Rechazada')),
          ],
          onChanged: (value) => setState(() => _justificationStatusByEnrollment[enrollmentId] = value ?? 'pending'),
        ),
      ],
      if (requiresEvidence || requiresJustification) ...[
        const SizedBox(height: 4),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Tiene evidencia'),
          subtitle: Text(requiresEvidence ? 'Esta incidencia requiere evidencia.' : 'Opcional.'),
          value: _hasEvidenceByEnrollment[enrollmentId] ?? false,
          onChanged: (value) => setState(() => _hasEvidenceByEnrollment[enrollmentId] = value),
        ),
      ],
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final incidents = _availableIncidentTypes;
    final filteredStudents = _filteredStudents;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.classLabel),
        actions: [
          IconButton(onPressed: () => setState(() => _showAdvancedFilters = !_showAdvancedFilters), icon: Icon(_showAdvancedFilters ? Icons.filter_alt_off_outlined : Icons.filter_alt_outlined), tooltip: 'Filtros avanzados'),
          IconButton(onPressed: _loadData, icon: const Icon(Icons.refresh)),
        ],
      ),
      bottomNavigationBar: _isLoading || !_attendanceAllowed ? null : SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: FilledButton.icon(onPressed: _isSaving ? null : _save, icon: _isSaving ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.save_outlined), label: Text(_isSaving ? 'Guardando...' : 'Enviar asistencia')),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _errorMessage != null
          ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(_errorMessage!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.red))))
          : !_attendanceAllowed
          ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(_infoMessage ?? 'La fecha seleccionada no requiere asistencia.', textAlign: TextAlign.center)))
          : Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(children: [
            TextField(controller: _searchController, textInputAction: TextInputAction.search, decoration: InputDecoration(labelText: 'Buscar estudiante', hintText: 'Nombre, apellido o DNI', prefixIcon: const Icon(Icons.search), suffixIcon: _searchText.isEmpty ? null : IconButton(icon: const Icon(Icons.close), onPressed: _searchController.clear), border: const OutlineInputBorder())),
            _advancedFilters(),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: Text('${filteredStudents.length} de ${_students.length} estudiantes', style: Theme.of(context).textTheme.bodySmall)),
              PopupMenuButton<int>(
                tooltip: 'Aplicar a visibles',
                onSelected: _applyIncidentToVisibleStudents,
                itemBuilder: (context) => incidents.map((raw) {
                  final incident = raw as Map<String, dynamic>;
                  final id = int.tryParse('${incident['id']}');
                  return PopupMenuItem<int>(value: id, child: Text('Marcar visibles: ${incident['name']}'));
                }).toList(),
                child: const Chip(avatar: Icon(Icons.done_all, size: 18), label: Text('Marcar visibles')),
              ),
            ]),
          ]),
        ),
        Expanded(
          child: filteredStudents.isEmpty
              ? const Center(child: Text('No se encontraron estudiantes.'))
              : ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 100),
            itemCount: filteredStudents.length + 1,
            itemBuilder: (context, index) {
              if (index == 0) return Padding(padding: const EdgeInsets.only(bottom: 12), child: Text('Fecha: ${widget.date}', style: const TextStyle(fontWeight: FontWeight.bold)));
              final student = filteredStudents[index - 1] as Map<String, dynamic>;
              final enrollmentId = int.tryParse('${student['enrollment_id']}') ?? 0;
              final selectedIncidentId = _incidentByEnrollment[enrollmentId];
              final selectedKind = _incidentKind(selectedIncidentId);
              return Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Expanded(child: Text(student['student_name']?.toString() ?? 'Estudiante', style: const TextStyle(fontWeight: FontWeight.bold))),
                      if (selectedKind != null) Chip(visualDensity: VisualDensity.compact, avatar: Icon(Icons.circle, size: 10, color: _kindColor(selectedKind)), label: Text(_kindLabel(selectedKind))),
                    ]),
                    if ((student['document_number']?.toString() ?? '').isNotEmpty) Text('Doc: ${student['document_number']}', style: Theme.of(context).textTheme.bodySmall),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<int>(
                      value: selectedIncidentId,
                      isExpanded: true,
                      decoration: const InputDecoration(labelText: 'Incidencia', border: OutlineInputBorder()),
                      items: incidents.map((raw) {
                        final incident = raw as Map<String, dynamic>;
                        final id = int.tryParse('${incident['id']}');
                        final kind = incident['kind']?.toString();
                        return DropdownMenuItem<int>(value: id, child: Row(children: [Icon(Icons.circle, size: 10, color: _kindColor(kind)), const SizedBox(width: 8), Expanded(child: Text(incident['name']?.toString() ?? '-', overflow: TextOverflow.ellipsis))]));
                      }).toList(),
                      onChanged: (value) => setState(() => _setIncidentForEnrollment(enrollmentId, value)),
                    ),
                    _conditionalFields(enrollmentId, selectedIncidentId),
                    const SizedBox(height: 12),
                    TextField(controller: _observationControllers[enrollmentId], minLines: 1, maxLines: 3, decoration: const InputDecoration(labelText: 'Observación', border: OutlineInputBorder())),
                  ]),
                ),
              );
            },
          ),
        ),
      ]),
    );
  }
}
