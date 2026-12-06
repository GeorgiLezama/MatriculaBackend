# Sistema Integral de Matrícula Universitaria – Backend

API REST con **Node.js, Express y MongoDB (Mongoose)**. Aplica las reglas académicas de matrícula: cupos, créditos máximos, prerrequisitos, choques de horario, duplicados y retiros.

El frontend está en un repositorio aparte (`matricula-frontend`).

## Requisitos

- Node.js 18 o superior
- MongoDB local (Compass / servicio `mongod`) o una base en MongoDB Atlas

## Instalación y ejecución

```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env
npm run seed              # carga datos de prueba (borra los datos anteriores)
npm run dev               # o: npm start
```

El servidor queda en `http://localhost:3000`. Para comprobarlo, abre `GET /api/itsAlive` con el header `x-api-key`.

### Variables de entorno (`.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `MONGO_URI` | Cadena de conexión a MongoDB | `mongodb://127.0.0.1:27017/matricula_universitaria` |
| `API_KEY` | Clave que se envía en el header `x-api-key` (debe coincidir con `js/api.js` del frontend) | `matricula_2026` |
| `JWT_SECRET` | Secreto para firmar los tokens de sesión | una frase larga y aleatoria |
| `JWT_EXPIRES` | Duración de la sesión | `8h` |
| `MAX_CREDITOS` | Máximo de créditos por período | `18` |

El archivo `.env` está en `.gitignore`: **no se sube al repositorio**.

## Usuarios de prueba (después de `npm run seed`)

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin@unah.hn` | `Admin2026` |
| Estudiante | `estudiante@unah.hn` (cuenta `20211000123`) | `Estudiante2026` |
| Estudiante 2 | `carlos.lopez@unah.hn` (cuenta `20201000456`) | `Estudiante2026` |

Se puede iniciar sesión con el correo o con el número de cuenta. Todos los datos son ficticios.

**Datos preparados para la demostración:**

- La estudiante Ana tiene aprobadas MM-110, IS-110, IS-210, IS-310 e IS-410.
- **Choque de horario:** IS-501 sección 0800 e IS-513 sección 0800 tienen el mismo horario.
- **Sección llena:** SC-101 sección 0800 tiene cupo 1 y ya está ocupada por Carlos.
- **Prerrequisito:** IS-603 requiere IS-501, que Ana no ha aprobado.
- **Créditos:** IS-501 + IS-513 (1700) + IS-702 + MM-201 + EG-011 suman 21 créditos, más que el máximo de 18.
- El período abierto (III Período 2026) se crea con fechas relativas al día en que se corre el seed: matrícula abierta 30 días y retiro permitido 20 días.

## Estructura

```
matricula-backend/
├── index.js                  punto de entrada
├── config/
│   ├── database.js           conexión a MongoDB
│   └── reglas.js             reglas académicas centralizadas (máx. créditos, días, etc.)
├── middlewares/
│   ├── middleware.js         verificarApiKey (x-api-key)
│   └── auth.middleware.js    verificarToken (JWT) y verificarRol
├── models/                   Users, Careers, Subjects, Periods, Sections, Enrollments, EnrollmentEvents
├── routes/                   *.routes.js
├── controllers/              *.controller.js  (leen la petición y arman la respuesta)
├── services/                 *.service.js     (reglas de negocio y consultas)
├── utils/                    errores, validaciones y horarios
└── seed/seed.js              datos de prueba
```

Flujo: **ruta → controlador → servicio → modelo → MongoDB**.

## Autenticación

1. `POST /api/auth/login` devuelve un `token`.
2. El frontend lo envía en cada petición: `Authorization: Bearer <token>`.
3. Todas las rutas `/api` exigen además el header `x-api-key`.

Las contraseñas se guardan con **bcrypt**. `passwordHash` nunca se devuelve en las respuestas.

## Formato de respuestas

```json
// éxito
{ "success": true, "message": "Matrícula confirmada correctamente", "data": { } }

// lista
{ "success": true, "total": 12, "data": [ ] }

// error
{ "success": false, "message": "Choque de horario: IS-501 (LU-MA-MI-JU 08:00-09:00) con IS-513 (LU-MA-MI-JU 08:00-09:00)" }
```

Códigos usados: `200` OK, `201` creado, `400` datos inválidos, `401` sin sesión o API key, `403` sin permiso, `404` no encontrado, `409` conflicto de regla de negocio, `500` error interno (sin detalles técnicos para el usuario).

## Endpoints

### Públicos (solo `x-api-key`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/itsAlive` | Prueba de conexión |
| GET | `/api/careers` | Carreras activas (para el registro) |
| POST | `/api/auth/register` | Registrar estudiante |
| POST | `/api/auth/login` | Iniciar sesión |

**Registro:**
```json
POST /api/auth/register
{
  "firstName": "Ana",
  "lastName": "Martínez",
  "email": "ana.martinez@unah.hn",
  "accountNumber": "20211000999",
  "careerId": "<id de la carrera>",
  "password": "Clave2026"
}
```

**Login:**
```json
POST /api/auth/login
{ "usuario": "estudiante@unah.hn", "password": "Estudiante2026" }
```

### Usuario autenticado

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/auth/me` | Datos de la sesión |
| PUT | `/api/auth/me` | Actualizar teléfono `{ "phone": "9999-9999" }` |
| PUT | `/api/auth/me/password` | `{ "currentPassword", "newPassword" }` |
| GET | `/api/periods/active` | Período abierto, `maxCredits` y si la matrícula y el retiro están vigentes |
| GET | `/api/subjects?search=&careerId=` | Asignaturas activas |
| GET | `/api/sections?search=&careerId=&available=true` | Secciones del período abierto con `available` (cupos disponibles) |

### Estudiante

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/enrollments/me` | Matrícula del período abierto (o `null`) |
| GET | `/api/enrollments/me/history` | Movimientos (matrículas y retiros) y matrículas por período |
| POST | `/api/enrollments` | Confirmar matrícula `{ "sectionIds": ["...", "..."] }` |
| POST | `/api/enrollments/:id/withdraw` | Retirar `{ "sectionId": "...", "reason": "opcional" }` |
| GET | `/api/enrollments/:id/receipt` | Datos del comprobante (Forma 03). El administrador también puede consultarlo |

### Administrador

| Método | Ruta | Descripción |
|---|---|---|
| GET / POST | `/api/admin/subjects` | Listar (incluye inactivas) / crear asignatura |
| PUT | `/api/admin/subjects/:id` | Actualizar asignatura |
| PATCH | `/api/admin/subjects/:id/status` | `{ "status": "active" \| "inactive" }` |
| GET / POST | `/api/admin/sections?periodId=` | Listar / crear sección |
| PUT | `/api/admin/sections/:id` | Actualizar sección |
| PATCH | `/api/admin/sections/:id/status` | Activar / desactivar |
| GET / POST | `/api/admin/periods` | Listar / crear período |
| PUT | `/api/admin/periods/:id` | Actualizar fechas |
| PATCH | `/api/admin/periods/:id/status` | `{ "status": "open" \| "closed" }` (abrir uno cierra el anterior) |
| GET | `/api/admin/students?search=` | Estudiantes con créditos del período |
| GET | `/api/admin/enrollments?periodId=` | Matrículas del período |
| GET | `/api/admin/reports/summary` | Totales, mayor demanda y secciones llenas |
| GET | `/api/admin/reports/sections?periodId=` | Ocupación por sección |

**Crear sección:**
```json
POST /api/admin/sections
{
  "subjectId": "<id>",
  "periodId": "<id>",
  "sectionCode": "0800",
  "teacherName": "Ing. Daniel Flores",
  "classroom": "LAB-4",
  "capacity": 30,
  "schedule": [
    { "day": "LU", "start": "08:00", "end": "09:00" },
    { "day": "MI", "start": "08:00", "end": "09:00" }
  ]
}
```

## Reglas de negocio (en `services/enrollment.service.js`)

Al confirmar la matrícula se valida, en este orden:

1. La lista de secciones no está vacía, los ids son válidos y no hay repetidos.
2. Hay un período **abierto** y la fecha actual está entre la apertura y el cierre de matrícula.
3. Cada sección existe, está **activa**, su asignatura está activa y pertenece al período abierto.
4. No se matricula **dos veces la misma sección** ni dos secciones de la misma asignatura.
5. No se supera el **máximo de créditos** (`MAX_CREDITOS`), contando lo ya matriculado.
6. Se cumplen los **prerrequisitos** según `approvedSubjectIds` del estudiante.
7. No hay **choques de horario** (mismo día y horas traslapadas) con lo matriculado ni dentro de la selección.
8. Hay **cupo**. La reserva es atómica: `findOneAndUpdate` con la condición `enrolledCount < capacity` e `$inc`. Así dos estudiantes no pueden tomar el último cupo al mismo tiempo. Si una sección falla, se devuelven los cupos ya reservados.
9. Se guarda la matrícula con un **código único** (`MAT-<período>-<cuenta>`) y su fecha, se recalculan los créditos y se registra el movimiento en `enrollmentEvents`.

**Retiro:** solo el dueño de la matrícula puede retirar, el período no debe estar cerrado y la fecha debe ser anterior a `withdrawalDeadline`. La asignatura queda marcada como `withdrawn` (no se borra), se libera el cupo, se recalculan los créditos y se registra en el historial. El comprobante se genera siempre con las asignaturas vigentes.

**Sin borrado físico:** asignaturas y secciones se desactivan (`status: inactive`). A una sección con estudiantes no se le puede bajar el cupo por debajo de los matriculados ni cambiar la asignatura o el período.

## Modelo de datos

| Colección | Campos principales | Notas |
|---|---|---|
| `users` | firstName, lastName, email*, accountNumber*, passwordHash, careerId → careers, role, status, approvedSubjectIds → subjects | * índice único |
| `careers` | name, code*, description, status | |
| `subjects` | code*, name, credits, prerequisiteIds → subjects, careerId → careers, status | |
| `periods` | name, code*, startDate, endDate, enrollmentStart, enrollmentEnd, withdrawalDeadline, status | solo uno `open` |
| `sections` | subjectId, periodId, sectionCode, teacherName, schedule[], classroom, capacity, enrolledCount, status | único (periodId, subjectId, sectionCode) |
| `enrollments` | code*, studentId, periodId, status, enrolledAt, totalCredits, subjects[{ sectionId, subjectId, credits, status, enrolledAt, withdrawnAt }] | único (studentId, periodId) |
| `enrollmentEvents` | enrollmentId, studentId, sectionId, subjectId, action (enroll/withdraw), reason, performedBy, createdAt | historial |

**Decisiones de diseño:**

- Las asignaturas matriculadas se guardan **dentro** de `enrollments`, porque así una sola consulta trae la matrícula completa para el comprobante.
- El historial va en una colección aparte, `enrollmentEvents`, para no perder ningún movimiento.
- El cupo se lleva en `sections.enrolledCount` y solo se modifica con operaciones atómicas.
