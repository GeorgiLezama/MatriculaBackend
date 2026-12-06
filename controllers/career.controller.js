const careerService = require('../services/career.service');
const { manejarError } = require('../utils/errores');

const obtenerCarreras = async (req, res) => {

    try {

        const carreras = await careerService.obtenerCarreras();

        res.status(200).json({
            success: true,
            total: carreras.length,
            data: carreras
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener las carreras');

    }

};

module.exports = {
    obtenerCarreras
};
