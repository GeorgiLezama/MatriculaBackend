const User = require('../models/Users');
const Subject = require('../models/Subjects');
const Section = require('../models/Sections');
const Enrollment = require('../models/Enrollments');
const periodService = require('./period.service');
const { esObjectId } = require('../utils/validaciones');

// Resumen para el panel de administración
const obtenerResumen = async () => {
    const periodo = await periodService.obtenerPeriodoActivo();

    const totalEstudiantes = await User.countDocuments({ role: 'student', status: 'active' });
    const totalAsignaturas = await Subject.countDocuments({ status: 'active' });

    let totalSecciones = 0;
    let matriculasActivas = 0;
    let seccionesLlenas = [];
    let mayorDemanda = [];

    if (periodo) {
        totalSecciones = await Section.countDocuments({ periodId: periodo._id, status: 'active' });

        matriculasActivas = await Enrollment.countDocuments({ periodId: periodo._id, status: 'confirmed' });

        seccionesLlenas = await Section.find({
            periodId: periodo._id,
            status: 'active',
            $expr: { $gte: ['$enrolledCount', '$capacity'] }
        }).populate('subjectId', 'code name');

        // Asignaturas con más estudiantes matriculados en el período
        mayorDemanda = await Enrollment.aggregate([
            { $match: { periodId: periodo._id } },
            { $unwind: '$subjects' },
            { $match: { 'subjects.status': 'enrolled' } },
            { $group: { _id: '$subjects.subjectId', estudiantes: { $sum: 1 } } },
            { $sort: { estudiantes: -1 } },
            { $limit: 5 },
            { $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 'asignatura' } },
            { $unwind: '$asignatura' },
            { $project: { _id: 0, subjectId: '$_id', code: '$asignatura.code', name: '$asignatura.name', estudiantes: 1 } }
        ]);
    }

    return {
        period: periodo,
        totalEstudiantes,
        totalAsignaturas,
        totalSecciones,
        matriculasActivas,
        seccionesLlenas,
        mayorDemanda
    };
};

// Ocupación de cada sección del período
const obtenerOcupacionSecciones = async (periodId) => {
    let idPeriodo = periodId;

    if (!idPeriodo || !esObjectId(idPeriodo)) {
        const periodo = await periodService.obtenerPeriodoActivo();
        if (!periodo) {
            return [];
        }
        idPeriodo = periodo._id;
    }

    const secciones = await Section.find({ periodId: idPeriodo })
        .populate('subjectId', 'code name credits')
        .sort({ sectionCode: 1 });

    return secciones.map((s) => ({
        id: s._id,
        subjectCode: s.subjectId ? s.subjectId.code : '',
        subjectName: s.subjectId ? s.subjectId.name : '',
        sectionCode: s.sectionCode,
        teacherName: s.teacherName,
        capacity: s.capacity,
        enrolledCount: s.enrolledCount,
        available: Math.max(s.capacity - s.enrolledCount, 0),
        occupancy: Math.round((s.enrolledCount / s.capacity) * 100),
        status: s.status
    })).sort((a, b) => a.subjectCode.localeCompare(b.subjectCode));
};

module.exports = {
    obtenerResumen,
    obtenerOcupacionSecciones
};
