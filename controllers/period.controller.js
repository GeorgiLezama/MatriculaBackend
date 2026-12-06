const periodService = require('../services/period.service');
const { manejarError } = require('../utils/errores');

const obtenerPeriodoActivo = async (req, res) => {

    try {

        const info = await periodService.obtenerInfoPeriodoActivo();

        res.status(200).json({
            success: true,
            data: info
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener el período activo');

    }

};

module.exports = {
    obtenerPeriodoActivo
};
