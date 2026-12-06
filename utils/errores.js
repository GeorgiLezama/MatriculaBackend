// Crea un error con código HTTP para lanzarlo desde los servicios
const crearError = (mensaje, status = 400) => {
    const error = new Error(mensaje);
    error.status = status;
    return error;
};

// Construye la respuesta de error de forma consistente en todos los controladores
const manejarError = (res, error, mensaje) => {

    // Errores de negocio lanzados con crearError
    if (error.status) {
        return res.status(error.status).json({
            success: false,
            message: error.message
        });
    }

    // Índice único duplicado en MongoDB
    if (error.code === 11000) {
        const campo = Object.keys(error.keyValue || {})[0] || 'valor';
        return res.status(409).json({
            success: false,
            message: `Ya existe un registro con ese ${campo}`
        });
    }

    // Validaciones del esquema de Mongoose
    if (error.name === 'ValidationError') {
        const primerError = Object.values(error.errors)[0];
        return res.status(400).json({
            success: false,
            message: primerError ? primerError.message : 'Datos inválidos'
        });
    }

    // Identificador con formato incorrecto
    if (error.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Identificador inválido'
        });
    }

    // Error inesperado: se registra en consola, sin mostrar detalles al usuario
    console.error(error);

    res.status(500).json({
        success: false,
        message: mensaje
    });
};

module.exports = {
    crearError,
    manejarError
};
