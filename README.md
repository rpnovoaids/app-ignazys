# Ignazys - Sistema de Gestión Educativa

Aplicación web React + TypeScript para el control de asistencia institucional y por clase, además de calendarización escolar, basada en la plataforma Ignazys.

## Características implementadas

- **Autenticación y Roles:**
  - Flujo de login con validación de credenciales y toggle de visualización de contraseña.
  - Gestión de token y persistencia de sesión.
  - Reconocimiento de roles (`super_admin`, `director`, `subdirector`, `teacher`, `assistant`) y visualización de perfil.
  - Accesos rápidos de prueba (Docente, Auxiliar, Director) para evaluación instantánea.

- **Asistencia Institucional (Auxiliares):**
  - Selección de fecha de registro.
  - Listado de secciones asignadas.
  - Formulario de asistencia por estudiante: registro de incidencia (ingreso a tiempo, tardanza, falta, retiro), minutos de tardanza condicionales, justificaciones (motivo y estado), evidencia física y observaciones.
  - Filtros avanzados por tipo de incidencia y requerimiento de justificación.
  - Asignación masiva ("Marcar visibles", "Todos a tiempo", "Todos tarde", "Todos falta").

- **Asistencia por Clase (Docentes):**
  - Selección de fecha de clases.
  - Listado de clases programadas con badges de estado (Enviada, Borrador, Bloqueada, Pendiente).
  - Formulario por sesión de clase con estado del registro, observaciones generales y detalle por estudiante.

- **Calendarización Escolar:**
  - Selección de periodo escolar (Año Lectivo).
  - Navegación mensual y métricas resumidas (Total calendarizados, Con asistencia, Sin asistencia).
  - Filtros interactivos por fecha específica y tipo de día (Día lectivo, Feriado, No laborable, etc.).
  - Listado cronológico detallado de días y actividades.

## Tecnologías

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
