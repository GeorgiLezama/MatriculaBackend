const Enrollment = require('../models/Enrollments');
const EnrollmentEvent = require('../models/EnrollmentEvents');
const Section = require('../models/Sections');
const User = require('../models/Users');
const REGLAS = require('../config/reglas');
const periodService = require('./period.service');
const { crearError } = require('../utils/errores');
const { esObjectId, limpiarTexto } = require('../utils/validaciones');
const { horariosChocan, formatearHorario } = require('../utils/horarios');

const POBLAR_DETALLE = [
    { path: 'subjects.subjectId', select: 'code name credits' },
    { path: 'subjects.sectionId', select: 'sectionCode teacherName classroom schedule capacity enrolledCount' },
    { path: 'periodId', select: 'name code status enrollmentStart enrollmentEnd withdrawalDeadline' }
];

// Recalcula créditos y estado con base en las asignaturas vigentes
const recalcularMatricula = (matricula) => {
    const vigentes = matricula.subjects.filter((s) => s.status === 'enrolled');
    matricula.totalCredits = vigentes.reduce((total, s) => total + s.credits, 0);
    matricula.status = vigentes.length > 0 ? 'confirmed' : 'withdrawn';
};

// Libera un cupo de cada sección (se usa para revertir y en retiros)
const liberarCupos = async (sectionIds) => {
    for (let id of sectionIds) {
        await Section.updateOne(
            { _id: id, enrolledCount: { $gt: 0 } },
            { $inc: { enrolledCount: -1 } }
        );
    }
};

/* =========================================================
   CONFIRMAR MATRÍCULA
   Aplica todas las reglas académicas antes de registrar.
   ========================================================= */
const confirmarMatricula = async (estudianteId, sectionIds) => {

    // 1. Validar la lista recibida
    if (!Array.isArray(sectionIds) || sectionIds.length === 0) {
        throw crearError('Debe seleccionar al menos una sección', 400);
    }

    if (sectionIds.some((id) => !esObjectId(id))) {
        throw crearError('Hay secciones con identificador inválido', 400);
    }

    const idsUnicos = [...new Set(sectionIds.map(String))];
    if (idsUnicos.length !== sectionIds.length) {
        throw crearError('No puede seleccionar la misma sección dos veces', 409);
    }

    // 2. Debe existir un período abierto y estar dentro de las fechas de matrícula
    const periodo = await periodService.obtenerPeriodoActivo();
    if (!periodo) {
        throw crearError('No hay un período de matrícula abierto', 409);
    }

    const ahora = new Date();
    if (ahora < periodo.enrollmentStart || ahora > periodo.enrollmentEnd) {
        throw crearError('El período de matrícula no está vigente en este momento', 409);
    }

    // 3. Cargar estudiante y secciones solicitadas
    const estudiante = await User.findById(estudianteId);
    const aprobadas = (estudiante.approvedSubjectIds || []).map(String);

    const seccionesNuevas = await Section.find({ _id: { $in: idsUnicos } })
        .populate({
            path: 'subjectId',
            select: 'code name credits prerequisiteIds status',
            populate: { path: 'prerequisiteIds', select: 'code name' }
        });

    if (seccionesNuevas.length !== idsUnicos.length) {
        throw crearError('Una o más secciones no existen', 404);
    }

    // 4. Cada sección debe estar activa y pertenecer al período abierto
    for (let seccion of seccionesNuevas) {
        const nombre = `${seccion.sectionCode} de ${seccion.subjectId.code}`;

        if (seccion.status !== 'active' || seccion.subjectId.status !== 'active') {
            throw crearError(`La sección ${nombre} no está activa`, 409);
        }
        if (seccion.periodId.toString() !== periodo._id.toString()) {
            throw crearError(`La sección ${nombre} no pertenece al período abierto`, 409);
        }
    }

    // 5. Matrícula actual del estudiante en este período (si ya tiene)
    let matricula = await Enrollment.findOne({ studentId: estudianteId, periodId: periodo._id })
        .populate('subjects.sectionId', 'sectionCode schedule')
        .populate('subjects.subjectId', 'code name');

    const vigentes = matricula ? matricula.subjects.filter((s) => s.status === 'enrolled') : [];

    // 6. Duplicados: misma sección o misma asignatura
    const asignaturasEnSolicitud = [];

    for (let seccion of seccionesNuevas) {
        const asignaturaId = seccion.subjectId._id.toString();

        const yaMatriculada = vigentes.find((s) => s.subjectId._id.toString() === asignaturaId);
        if (yaMatriculada) {
            const mismaSeccion = yaMatriculada.sectionId._id.toString() === seccion._id.toString();
            throw crearError(
                mismaSeccion
                    ? `Ya tiene matriculada la sección ${seccion.sectionCode} de ${seccion.subjectId.code}`
                    : `Ya tiene matriculada ${seccion.subjectId.code} en otra sección`,
                409
            );
        }

        if (asignaturasEnSolicitud.includes(asignaturaId)) {
            throw crearError(`Seleccionó dos secciones de ${seccion.subjectId.code}, elija solo una`, 409);
        }
        asignaturasEnSolicitud.push(asignaturaId);
    }

    // 7. Límite de créditos
    const creditosActuales = vigentes.reduce((total, s) => total + s.credits, 0);
    const creditosNuevos = seccionesNuevas.reduce((total, s) => total + s.subjectId.credits, 0);

    if (creditosActuales + creditosNuevos > REGLAS.MAX_CREDITOS) {
        throw crearError(
            `Supera el máximo de ${REGLAS.MAX_CREDITOS} créditos: tiene ${creditosActuales} matriculados y la selección suma ${creditosNuevos}`,
            409
        );
    }

    // 8. Prerrequisitos aprobados
    for (let seccion of seccionesNuevas) {
        const faltantes = seccion.subjectId.prerequisiteIds
            .filter((p) => !aprobadas.includes(p._id.toString()))
            .map((p) => p.code);

        if (faltantes.length > 0) {
            throw crearError(
                `No cumple los prerrequisitos de ${seccion.subjectId.code}: debe aprobar ${faltantes.join(', ')}`,
                409
            );
        }
    }

    // 9. Choques de horario (con lo ya matriculado y dentro de la selección)
    for (let i = 0; i < seccionesNuevas.length; i++) {
        const nueva = seccionesNuevas[i];

        for (let actual of vigentes) {
            if (horariosChocan(nueva.schedule, actual.sectionId.schedule)) {
                throw crearError(
                    `Choque de horario: ${nueva.subjectId.code} (${formatearHorario(nueva.schedule)}) con ${actual.subjectId.code} (${formatearHorario(actual.sectionId.schedule)})`,
                    409
                );
            }
        }

        for (let j = i + 1; j < seccionesNuevas.length; j++) {
            const otra = seccionesNuevas[j];
            if (horariosChocan(nueva.schedule, otra.schedule)) {
                throw crearError(
                    `Choque de horario: ${nueva.subjectId.code} (${formatearHorario(nueva.schedule)}) con ${otra.subjectId.code} (${formatearHorario(otra.schedule)})`,
                    409
                );
            }
        }
    }

    // 10. Reservar cupos de forma atómica.
    // La condición enrolledCount < capacity va dentro del update, así dos estudiantes
    // no pueden tomar el último cupo al mismo tiempo.
    const reservadas = [];

    for (let seccion of seccionesNuevas) {
        const resultado = await Section.findOneAndUpdate(
            {
                _id: seccion._id,
                status: 'active',
                $expr: { $lt: ['$enrolledCount', '$capacity'] }
            },
            { $inc: { enrolledCount: 1 } },
            { returnDocument: 'after' }
        );

        if (!resultado) {
            // Se devuelven los cupos que ya se habían tomado
            await liberarCupos(reservadas);
            throw crearError(
                `La sección ${seccion.sectionCode} de ${seccion.subjectId.code} ya no tiene cupos disponibles`,
                409
            );
        }

        reservadas.push(seccion._id);
    }

    // 11. Guardar la matrícula (nueva o agregando asignaturas)
    try {
        if (!matricula) {
            const periodoCodigo = periodo.code.replace(/[^A-Z0-9]/g, '');
            matricula = new Enrollment({
                code: `MAT-${periodoCodigo}-${estudiante.accountNumber}`,
                studentId: estudianteId,
                periodId: periodo._id,
                enrolledAt: ahora,
                subjects: []
            });
        }

        for (let seccion of seccionesNuevas) {
            matricula.subjects.push({
                sectionId: seccion._id,
                subjectId: seccion.subjectId._id,
                credits: seccion.subjectId.credits,
                status: 'enrolled',
                enrolledAt: ahora
            });
        }

        recalcularMatricula(matricula);
        await matricula.save();

    } catch (error) {
        await liberarCupos(reservadas);

        if (error.code === 11000) {
            throw crearError('Ya se está procesando una matrícula para este estudiante, intente de nuevo', 409);
        }
        throw error;
    }

    // 12. Registrar el historial
    const eventos = seccionesNuevas.map((seccion) => ({
        enrollmentId: matricula._id,
        studentId: estudianteId,
        sectionId: seccion._id,
        subjectId: seccion.subjectId._id,
        action: 'enroll',
        reason: 'Matrícula confirmada',
        performedBy: estudianteId
    }));

    await EnrollmentEvent.insertMany(eventos);

    return obtenerMatriculaPorId(matricula._id);
};

/* =========================================================
   RETIRAR ASIGNATURA
   ========================================================= */
const retirarAsignatura = async (estudianteId, matriculaId, sectionId, motivo) => {

    if (!esObjectId(matriculaId) || !esObjectId(sectionId)) {
        throw crearError('Identificador inválido', 400);
    }

    const matricula = await Enrollment.findById(matriculaId).populate('periodId');

    if (!matricula) {
        throw crearError('Matrícula no encontrada', 404);
    }

    // Un estudiante solo puede modificar su propia matrícula
    if (matricula.studentId.toString() !== estudianteId.toString()) {
        throw crearError('No puede modificar la matrícula de otro estudiante', 403);
    }

    const periodo = matricula.periodId;
    if (periodo.status === 'closed') {
        throw crearError('El período está cerrado, ya no se permiten retiros', 409);
    }

    if (new Date() > periodo.withdrawalDeadline) {
        throw crearError('El plazo de retiro de asignaturas ya venció', 409);
    }

    const detalle = matricula.subjects.find(
        (s) => s.sectionId.toString() === sectionId.toString() && s.status === 'enrolled'
    );

    if (!detalle) {
        throw crearError('La asignatura no está matriculada o ya fue retirada', 404);
    }

    // Marcar como retirada (no se borra, queda en el historial).
    // El filtro incluye status 'enrolled' para que dos clics seguidos no liberen el cupo dos veces.
    const actualizada = await Enrollment.findOneAndUpdate(
        {
            _id: matricula._id,
            subjects: { $elemMatch: { sectionId: detalle.sectionId, status: 'enrolled' } }
        },
        {
            $set: {
                'subjects.$.status': 'withdrawn',
                'subjects.$.withdrawnAt': new Date()
            }
        },
        { returnDocument: 'after' }
    );

    if (!actualizada) {
        throw crearError('La asignatura ya fue retirada', 409);
    }

    recalcularMatricula(actualizada);
    await actualizada.save();

    // Devolver el cupo a la sección
    await liberarCupos([detalle.sectionId]);

    await EnrollmentEvent.create({
        enrollmentId: matricula._id,
        studentId: estudianteId,
        sectionId: detalle.sectionId,
        subjectId: detalle.subjectId,
        action: 'withdraw',
        reason: limpiarTexto(motivo).slice(0, 200) || 'Retiro solicitado por el estudiante',
        performedBy: estudianteId
    });

    return obtenerMatriculaPorId(matricula._id);
};

/* =========================================================
   CONSULTAS
   ========================================================= */
const obtenerMatriculaPorId = async (id) => {
    const matricula = await Enrollment.findById(id).populate(POBLAR_DETALLE);
    return matricula;
};

// Matrícula del estudiante en el período abierto
const obtenerMiMatricula = async (estudianteId) => {
    const periodo = await periodService.obtenerPeriodoActivo();
    if (!periodo) {
        return null;
    }

    const matricula = await Enrollment.findOne({ studentId: estudianteId, periodId: periodo._id })
        .populate(POBLAR_DETALLE);

    return matricula;
};

// Historial de movimientos y matrículas de todos los períodos
const obtenerHistorial = async (estudianteId) => {
    const eventos = await EnrollmentEvent.find({ studentId: estudianteId })
        .populate('subjectId', 'code name credits')
        .populate('sectionId', 'sectionCode')
        .populate({ path: 'enrollmentId', select: 'code periodId', populate: { path: 'periodId', select: 'name' } })
        .sort({ createdAt: -1 });

    const matriculas = await Enrollment.find({ studentId: estudianteId })
        .populate('periodId', 'name code')
        .sort({ createdAt: -1 });

    return { eventos, matriculas };
};

// Datos del comprobante (Forma 03): solo asignaturas vigentes
const obtenerComprobante = async (usuario, matriculaId) => {
    if (!esObjectId(matriculaId)) {
        throw crearError('Identificador inválido', 400);
    }

    const matricula = await Enrollment.findById(matriculaId)
        .populate(POBLAR_DETALLE)
        .populate({ path: 'studentId', select: 'firstName lastName accountNumber email careerId', populate: { path: 'careerId', select: 'name' } });

    if (!matricula) {
        throw crearError('Matrícula no encontrada', 404);
    }

    if (usuario.role !== 'admin' && matricula.studentId._id.toString() !== usuario.id) {
        throw crearError('No puede consultar el comprobante de otro estudiante', 403);
    }

    const vigentes = matricula.subjects.filter((s) => s.status === 'enrolled');
    const retiradas = matricula.subjects.filter((s) => s.status === 'withdrawn');

    const formatearDetalle = (s) => ({
        code: s.subjectId.code,
        name: s.subjectId.name,
        section: s.sectionId.sectionCode,
        schedule: formatearHorario(s.sectionId.schedule),
        classroom: s.sectionId.classroom,
        teacher: s.sectionId.teacherName,
        credits: s.credits,
        enrolledAt: s.enrolledAt,
        withdrawnAt: s.withdrawnAt
    });

    return {
        enrollmentId: matricula._id,
        code: matricula.code,
        status: matricula.status,
        enrolledAt: matricula.enrolledAt,
        updatedAt: matricula.updatedAt,
        generatedAt: new Date(),
        student: {
            name: `${matricula.studentId.firstName} ${matricula.studentId.lastName}`,
            accountNumber: matricula.studentId.accountNumber,
            email: matricula.studentId.email,
            career: matricula.studentId.careerId ? matricula.studentId.careerId.name : ''
        },
        period: {
            name: matricula.periodId.name,
            code: matricula.periodId.code
        },
        subjects: vigentes.map(formatearDetalle),
        withdrawn: retiradas.map(formatearDetalle),
        totalCredits: matricula.totalCredits
    };
};

// Para administración: matrículas de un período
const obtenerMatriculas = async (filtros = {}) => {
    const consulta = {};

    if (filtros.periodId && esObjectId(filtros.periodId)) {
        consulta.periodId = filtros.periodId;
    } else {
        const periodo = await periodService.obtenerPeriodoActivo();
        if (!periodo) {
            return [];
        }
        consulta.periodId = periodo._id;
    }

    const matriculas = await Enrollment.find(consulta)
        .populate('studentId', 'firstName lastName accountNumber email')
        .populate(POBLAR_DETALLE)
        .sort({ enrolledAt: -1 });

    return matriculas;
};

module.exports = {
    confirmarMatricula,
    retirarAsignatura,
    obtenerMatriculaPorId,
    obtenerMiMatricula,
    obtenerHistorial,
    obtenerComprobante,
    obtenerMatriculas
};
