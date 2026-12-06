const Section = require('../models/Sections');
const Subject = require('../models/Subjects');
const Period = require('../models/Periods');
const REGLAS = require('../config/reglas');
const { crearError } = require('../utils/errores');
const { horaAMinutos } = require('../utils/horarios');
const periodService = require('./period.service');
const {
    REGEX_HORA,
    REGEX_CODIGO_SECCION,
    esObjectId,
    limpiarTexto,
    escaparRegex
} = require('../utils/validaciones');

const POBLAR_ASIGNATURA = {
    path: 'subjectId',
    select: 'code name credits prerequisiteIds careerId status',
    populate: [
        { path: 'prerequisiteIds', select: 'code name' },
        { path: 'careerId', select: 'name code' }
    ]
};

// Agrega el campo "available" (cupos disponibles) a cada sección
const formatearSeccion = (seccion) => {
    const objeto = seccion.toObject();
    objeto.available = Math.max(objeto.capacity - objeto.enrolledCount, 0);
    return objeto;
};

// filtros: { periodId, search, careerId, soloDisponibles, incluirInactivas }
const obtenerSecciones = async (filtros = {}) => {
    const consulta = {};

    // Si no se indica período, se usa el período abierto
    if (filtros.periodId && esObjectId(filtros.periodId)) {
        consulta.periodId = filtros.periodId;
    } else {
        const periodo = await periodService.obtenerPeriodoActivo();
        if (!periodo) {
            return [];
        }
        consulta.periodId = periodo._id;
    }

    if (!filtros.incluirInactivas) {
        consulta.status = 'active';
    }

    // Búsqueda por código o nombre de la asignatura
    const consultaAsignatura = {};
    if (!filtros.incluirInactivas) {
        consultaAsignatura.status = 'active';
    }

    const search = limpiarTexto(filtros.search);
    if (search) {
        const regex = new RegExp(escaparRegex(search), 'i');
        consultaAsignatura.$or = [{ code: regex }, { name: regex }];
    }

    if (filtros.careerId && esObjectId(filtros.careerId)) {
        consultaAsignatura.careerId = filtros.careerId;
    }

    if (Object.keys(consultaAsignatura).length > 0) {
        const asignaturas = await Subject.find(consultaAsignatura).select('_id');
        consulta.subjectId = { $in: asignaturas.map((a) => a._id) };
    }

    if (filtros.soloDisponibles) {
        consulta.$expr = { $lt: ['$enrolledCount', '$capacity'] };
    }

    //consulta a mongo DB
    const secciones = await Section.find(consulta)
        .populate(POBLAR_ASIGNATURA)
        .populate('periodId', 'name code status')
        .sort({ sectionCode: 1 });

    // Ordenar por código de asignatura y luego por sección
    return secciones
        .map(formatearSeccion)
        .sort((a, b) => {
            const codigoA = a.subjectId ? a.subjectId.code : '';
            const codigoB = b.subjectId ? b.subjectId.code : '';
            return codigoA.localeCompare(codigoB) || a.sectionCode.localeCompare(b.sectionCode);
        });
};

const obtenerSeccionPorId = async (id) => {
    const seccion = await Section.findById(id)
        .populate(POBLAR_ASIGNATURA)
        .populate('periodId', 'name code status');

    return seccion ? formatearSeccion(seccion) : null;
};

const validarHorario = (schedule) => {
    if (!Array.isArray(schedule) || schedule.length === 0) {
        throw crearError('La sección debe tener al menos un día de clase', 400);
    }

    const dias = [];

    for (let bloque of schedule) {
        if (!bloque || !REGLAS.DIAS.includes(bloque.day)) {
            throw crearError('Hay un día de clase inválido', 400);
        }
        if (!REGEX_HORA.test(bloque.start) || !REGEX_HORA.test(bloque.end)) {
            throw crearError('Las horas deben tener el formato HH:MM', 400);
        }
        if (horaAMinutos(bloque.start) >= horaAMinutos(bloque.end)) {
            throw crearError('La hora de inicio debe ser anterior a la hora de fin', 400);
        }
        if (dias.includes(bloque.day)) {
            throw crearError('Un día no puede repetirse en el horario de la sección', 400);
        }
        dias.push(bloque.day);
    }

    return schedule.map((b) => ({ day: b.day, start: b.start, end: b.end }));
};

const validarDatosSeccion = async (datos) => {
    const sectionCode = limpiarTexto(datos.sectionCode);
    const teacherName = limpiarTexto(datos.teacherName);
    const classroom = limpiarTexto(datos.classroom);
    const capacity = Number(datos.capacity);

    const errores = [];

    if (!esObjectId(datos.subjectId)) {
        errores.push('Debe seleccionar una asignatura');
    } else if (!esObjectId(datos.periodId)) {
        errores.push('Debe seleccionar un período');
    } else if (!REGEX_CODIGO_SECCION.test(sectionCode)) {
        errores.push('El código de sección debe tener 4 dígitos (ej. 0800)');
    } else if (teacherName.length < 3 || teacherName.length > 80) {
        errores.push('El nombre del docente debe tener entre 3 y 80 caracteres');
    } else if (classroom.length < 2 || classroom.length > 30) {
        errores.push('El aula es obligatoria');
    } else if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200) {
        errores.push('El cupo debe ser un número entero entre 1 y 200');
    }

    if (errores.length > 0) {
        throw crearError(errores[0], 400);
    }

    const schedule = validarHorario(datos.schedule);

    const asignatura = await Subject.findById(datos.subjectId);
    if (!asignatura) {
        throw crearError('La asignatura no existe', 400);
    }

    const periodo = await Period.findById(datos.periodId);
    if (!periodo) {
        throw crearError('El período no existe', 400);
    }

    return {
        subjectId: datos.subjectId,
        periodId: datos.periodId,
        sectionCode,
        teacherName,
        classroom,
        capacity,
        schedule
    };
};

const crearSeccion = async (datos) => {
    const datosLimpios = await validarDatosSeccion(datos);

    //INSERT Into 'sections'
    const nuevaSeccion = await Section.create(datosLimpios);

    return obtenerSeccionPorId(nuevaSeccion._id);
};

const actualizarSeccion = async (id, datos) => {
    const seccion = await Section.findById(id);
    if (!seccion) {
        return null;
    }

    const datosLimpios = await validarDatosSeccion(datos);

    // Si ya tiene estudiantes, no se puede cambiar de asignatura/período ni bajar el cupo
    if (seccion.enrolledCount > 0) {
        if (seccion.subjectId.toString() !== datosLimpios.subjectId.toString() ||
            seccion.periodId.toString() !== datosLimpios.periodId.toString()) {
            throw crearError('No se puede cambiar la asignatura o el período de una sección con estudiantes matriculados', 409);
        }
    }

    // El cupo nunca puede quedar por debajo de los estudiantes ya matriculados.
    // La condición va en el filtro para que sea atómica con las matrículas en curso.
    const seccionActualizada = await Section.findOneAndUpdate(
        { _id: id, enrolledCount: { $lte: datosLimpios.capacity } },
        datosLimpios,
        { returnDocument: 'after', runValidators: true }
    );

    if (!seccionActualizada) {
        throw crearError(`El cupo no puede ser menor a los ${seccion.enrolledCount} estudiantes ya matriculados`, 409);
    }

    return obtenerSeccionPorId(id);
};

// No se elimina físicamente: se activa o desactiva
const cambiarEstadoSeccion = async (id, status) => {
    if (!['active', 'inactive'].includes(status)) {
        throw crearError('Estado inválido, use active o inactive', 400);
    }

    const seccion = await Section.findByIdAndUpdate(
        id,
        { status: status },
        { returnDocument: 'after' }
    );

    return seccion;
};

module.exports = {
    obtenerSecciones,
    obtenerSeccionPorId,
    crearSeccion,
    actualizarSeccion,
    cambiarEstadoSeccion
};
