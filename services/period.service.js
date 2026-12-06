const Period = require('../models/Periods');
const REGLAS = require('../config/reglas');
const { crearError } = require('../utils/errores');
const { limpiarTexto, esFechaValida } = require('../utils/validaciones');

const obtenerPeriodoActivo = async () => {
    const periodo = await Period.findOne({ status: 'open' });
    return periodo;
};

// Información del período abierto y las reglas que el frontend necesita mostrar
const obtenerInfoPeriodoActivo = async () => {
    const periodo = await obtenerPeriodoActivo();
    const ahora = new Date();

    return {
        period: periodo,
        rules: {
            maxCredits: REGLAS.MAX_CREDITOS
        },
        enrollmentOpen: !!periodo && ahora >= periodo.enrollmentStart && ahora <= periodo.enrollmentEnd,
        withdrawalOpen: !!periodo && ahora <= periodo.withdrawalDeadline
    };
};

const obtenerPeriodos = async () => {
    const periodos = await Period.find().sort({ startDate: -1 });
    return periodos;
};

const validarDatosPeriodo = (datos) => {
    const errores = [];

    const name = limpiarTexto(datos.name);
    const code = limpiarTexto(datos.code).toUpperCase();

    if (name.length < 3) {
        errores.push('El nombre del período es obligatorio');
    } else if (!/^[A-Z0-9-]{3,15}$/.test(code)) {
        errores.push('El código del período solo admite letras, números y guiones (ej. 2026-III)');
    } else if (!esFechaValida(datos.startDate) || !esFechaValida(datos.endDate)) {
        errores.push('Las fechas de inicio y fin del período son obligatorias');
    } else if (!esFechaValida(datos.enrollmentStart) || !esFechaValida(datos.enrollmentEnd)) {
        errores.push('Las fechas de matrícula son obligatorias');
    } else if (!esFechaValida(datos.withdrawalDeadline)) {
        errores.push('La fecha límite de retiro es obligatoria');
    } else if (new Date(datos.startDate) >= new Date(datos.endDate)) {
        errores.push('La fecha de inicio debe ser anterior a la fecha de fin');
    } else if (new Date(datos.enrollmentStart) >= new Date(datos.enrollmentEnd)) {
        errores.push('El inicio de matrícula debe ser anterior al cierre de matrícula');
    } else if (new Date(datos.withdrawalDeadline) < new Date(datos.enrollmentStart)) {
        errores.push('La fecha límite de retiro no puede ser anterior al inicio de matrícula');
    }

    if (errores.length > 0) {
        throw crearError(errores[0], 400);
    }

    return {
        name,
        code,
        startDate: new Date(datos.startDate),
        endDate: new Date(datos.endDate),
        enrollmentStart: new Date(datos.enrollmentStart),
        enrollmentEnd: new Date(datos.enrollmentEnd),
        withdrawalDeadline: new Date(datos.withdrawalDeadline)
    };
};

const crearPeriodo = async (datos) => {
    const datosLimpios = validarDatosPeriodo(datos);

    //INSERT Into 'periods'
    const nuevoPeriodo = await Period.create({ ...datosLimpios, status: 'planned' });

    return nuevoPeriodo;
};

const actualizarPeriodo = async (id, datos) => {
    const datosLimpios = validarDatosPeriodo(datos);

    const periodoActualizado = await Period.findByIdAndUpdate(
        id,
        datosLimpios,
        { returnDocument: 'after', runValidators: true }
    );

    return periodoActualizado;
};

// Abrir un período cierra automáticamente cualquier otro que estuviera abierto
const cambiarEstadoPeriodo = async (id, status) => {
    if (!['open', 'closed'].includes(status)) {
        throw crearError('Estado inválido, use open o closed', 400);
    }

    const periodo = await Period.findById(id);
    if (!periodo) {
        return null;
    }

    if (status === 'open') {
        await Period.updateMany(
            { status: 'open', _id: { $ne: periodo._id } },
            { status: 'closed' }
        );
    }

    periodo.status = status;
    await periodo.save();

    return periodo;
};

module.exports = {
    obtenerPeriodoActivo,
    obtenerInfoPeriodoActivo,
    obtenerPeriodos,
    crearPeriodo,
    actualizarPeriodo,
    cambiarEstadoPeriodo
};
