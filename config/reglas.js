// Reglas académicas centralizadas.
// Cualquier cambio de límites se hace aquí o en el archivo .env

const REGLAS = {

    // Máximo de créditos que un estudiante puede matricular en un período
    MAX_CREDITOS: Number(process.env.MAX_CREDITOS) || 18,

    // Mínimo de créditos por asignatura y máximo permitido
    CREDITOS_MIN_ASIGNATURA: 1,
    CREDITOS_MAX_ASIGNATURA: 6,

    // Dominio del correo institucional
    DOMINIO_CORREO: '@unah.hn',

    // Días válidos para los horarios de sección
    DIAS: ['LU', 'MA', 'MI', 'JU', 'VI', 'SA']
};

module.exports = REGLAS;
