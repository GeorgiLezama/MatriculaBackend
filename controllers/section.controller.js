const sectionService = require('../services/section.service');
const { manejarError } = require('../utils/errores');

const obtenerSecciones = async (req, res) => {

    try {

        const secciones = await sectionService.obtenerSecciones({
            search: req.query.search,
            careerId: req.query.careerId,
            soloDisponibles: req.query.available === 'true'
        });

        res.status(200).json({
            success: true,
            total: secciones.length,
            data: secciones
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener las secciones');

    }

};

module.exports = {
    obtenerSecciones
};
