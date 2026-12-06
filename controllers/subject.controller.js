const subjectService = require('../services/subject.service');
const { manejarError } = require('../utils/errores');

const obtenerAsignaturas = async (req, res) => {

    try {

        const asignaturas = await subjectService.obtenerAsignaturas({
            search: req.query.search,
            careerId: req.query.careerId
        });

        res.status(200).json({
            success: true,
            total: asignaturas.length,
            data: asignaturas
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener las asignaturas');

    }

};

module.exports = {
    obtenerAsignaturas
};
