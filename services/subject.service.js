const Subject = require('../models/Subjects');
const Career = require('../models/Careers');
const REGLAS = require('../config/reglas');
const { crearError } = require('../utils/errores');
const {
    REGEX_CODIGO_ASIGNATURA,
    esObjectId,
    limpiarTexto,
    escaparRegex
} = require('../utils/validaciones');

// filtros: { search, careerId, incluirInactivas }
const obtenerAsignaturas = async (filtros = {}) => {
    const consulta = {};

    if (!filtros.incluirInactivas) {
        consulta.status = 'active';
    }

    if (filtros.careerId && esObjectId(filtros.careerId)) {
        consulta.careerId = filtros.careerId;
    }

    const search = limpiarTexto(filtros.search);
    if (search) {
        const regex = new RegExp(escaparRegex(search), 'i');
        consulta.$or = [{ code: regex }, { name: regex }];
    }

    //consulta a mongo DB
    const asignaturas = await Subject.find(consulta)
        .populate('careerId', 'name code')
        .populate('prerequisiteIds', 'code name')
        .sort({ code: 1 });

    return asignaturas;
};

const obtenerAsignaturaPorId = async (id) => {
    const asignatura = await Subject.findById(id)
        .populate('careerId', 'name code')
        .populate('prerequisiteIds', 'code name');

    return asignatura;
};

const validarDatosAsignatura = async (datos, idActual = null) => {
    const code = limpiarTexto(datos.code).toUpperCase();
    const name = limpiarTexto(datos.name);
    const description = limpiarTexto(datos.description);
    const credits = Number(datos.credits);
    const careerId = datos.careerId;
    const prerequisiteIds = Array.isArray(datos.prerequisiteIds) ? datos.prerequisiteIds : [];

    const errores = [];

    if (!REGEX_CODIGO_ASIGNATURA.test(code)) {
        errores.push('El código debe tener el formato IS-410 o MM110');
    } else if (name.length < 3 || name.length > 80) {
        errores.push('El nombre debe tener entre 3 y 80 caracteres');
    } else if (!Number.isInteger(credits) || credits < REGLAS.CREDITOS_MIN_ASIGNATURA || credits > REGLAS.CREDITOS_MAX_ASIGNATURA) {
        errores.push(`Los créditos deben ser un número entero entre ${REGLAS.CREDITOS_MIN_ASIGNATURA} y ${REGLAS.CREDITOS_MAX_ASIGNATURA}`);
    } else if (!esObjectId(careerId)) {
        errores.push('Debe seleccionar una carrera');
    } else if (prerequisiteIds.some((id) => !esObjectId(id))) {
        errores.push('Hay prerrequisitos inválidos');
    } else if (idActual && prerequisiteIds.includes(idActual.toString())) {
        errores.push('Una asignatura no puede ser prerrequisito de sí misma');
    }

    if (errores.length > 0) {
        throw crearError(errores[0], 400);
    }

    const carrera = await Career.findById(careerId);
    if (!carrera) {
        throw crearError('La carrera seleccionada no existe', 400);
    }

    const totalPrerrequisitos = await Subject.countDocuments({ _id: { $in: prerequisiteIds } });
    if (totalPrerrequisitos !== prerequisiteIds.length) {
        throw crearError('Alguno de los prerrequisitos no existe', 400);
    }

    return { code, name, description, credits, careerId, prerequisiteIds };
};

const crearAsignatura = async (datos) => {
    const datosLimpios = await validarDatosAsignatura(datos);

    //INSERT Into 'subjects'
    const nuevaAsignatura = await Subject.create(datosLimpios);

    return obtenerAsignaturaPorId(nuevaAsignatura._id);
};

const actualizarAsignatura = async (id, datos) => {
    const datosLimpios = await validarDatosAsignatura(datos, id);

    const asignaturaActualizada = await Subject.findByIdAndUpdate(
        id,
        datosLimpios,
        { returnDocument: 'after', runValidators: true }
    );

    if (!asignaturaActualizada) {
        return null;
    }

    return obtenerAsignaturaPorId(id);
};

// No se elimina físicamente: se activa o desactiva
const cambiarEstadoAsignatura = async (id, status) => {
    if (!['active', 'inactive'].includes(status)) {
        throw crearError('Estado inválido, use active o inactive', 400);
    }

    const asignatura = await Subject.findByIdAndUpdate(
        id,
        { status: status },
        { returnDocument: 'after' }
    );

    return asignatura;
};

module.exports = {
    obtenerAsignaturas,
    obtenerAsignaturaPorId,
    crearAsignatura,
    actualizarAsignatura,
    cambiarEstadoAsignatura
};
