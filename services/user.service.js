const User = require('../models/Users');
const Enrollment = require('../models/Enrollments');
const periodService = require('./period.service');
const { limpiarTexto, escaparRegex } = require('../utils/validaciones');

// Lista de estudiantes con sus créditos matriculados en el período abierto
const obtenerEstudiantes = async (filtros = {}) => {
    const consulta = { role: 'student' };

    const search = limpiarTexto(filtros.search);
    if (search) {
        const regex = new RegExp(escaparRegex(search), 'i');
        consulta.$or = [
            { firstName: regex },
            { lastName: regex },
            { email: regex },
            { accountNumber: regex }
        ];
    }

    const estudiantes = await User.find(consulta)
        .populate('careerId', 'name code')
        .sort({ lastName: 1 });

    const periodo = await periodService.obtenerPeriodoActivo();
    const creditosPorEstudiante = {};

    if (periodo) {
        const matriculas = await Enrollment.find({ periodId: periodo._id })
            .select('studentId totalCredits status');
        for (let m of matriculas) {
            creditosPorEstudiante[m.studentId.toString()] = m.totalCredits;
        }
    }

    return estudiantes.map((e) => ({
        id: e._id,
        firstName: e.firstName,
        lastName: e.lastName,
        email: e.email,
        accountNumber: e.accountNumber,
        career: e.careerId ? e.careerId.name : '',
        status: e.status,
        creditsEnrolled: creditosPorEstudiante[e._id.toString()] || 0
    }));
};

module.exports = {
    obtenerEstudiantes
};
