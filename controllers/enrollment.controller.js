const enrollmentService = require('../services/enrollment.service');
const { manejarError } = require('../utils/errores');

const obtenerMiMatricula = async (req, res) => {

    try {

        const matricula = await enrollmentService.obtenerMiMatricula(req.usuario.id);

        res.status(200).json({
            success: true,
            data: matricula
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener la matrícula');

    }

};

const obtenerHistorial = async (req, res) => {

    try {

        const historial = await enrollmentService.obtenerHistorial(req.usuario.id);

        res.status(200).json({
            success: true,
            data: historial
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener el historial');

    }

};

const confirmarMatricula = async (req, res) => {

    try {

        const matricula = await enrollmentService.confirmarMatricula(
            req.usuario.id,
            req.body.sectionIds
        );

        res.status(201).json({
            success: true,
            message: 'Matrícula confirmada correctamente',
            data: matricula
        });

    } catch (error) {

        manejarError(res, error, 'Error al confirmar la matrícula');

    }

};

const retirarAsignatura = async (req, res) => {

    try {

        const matricula = await enrollmentService.retirarAsignatura(
            req.usuario.id,
            req.params.id,
            req.body.sectionId,
            req.body.reason
        );

        res.status(200).json({
            success: true,
            message: 'Asignatura retirada correctamente',
            data: matricula
        });

    } catch (error) {

        manejarError(res, error, 'Error al retirar la asignatura');

    }

};

const obtenerComprobante = async (req, res) => {

    try {

        const comprobante = await enrollmentService.obtenerComprobante(req.usuario, req.params.id);

        res.status(200).json({
            success: true,
            data: comprobante
        });

    } catch (error) {

        manejarError(res, error, 'Error al generar el comprobante');

    }

};

module.exports = {
    obtenerMiMatricula,
    obtenerHistorial,
    confirmarMatricula,
    retirarAsignatura,
    obtenerComprobante
};
