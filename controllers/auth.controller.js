const authService = require('../services/auth.service');
const { manejarError } = require('../utils/errores');

const registrar = async (req, res) => {

    try {

        const nuevoUsuario = await authService.registrarEstudiante(req.body);

        res.status(201).json({
            success: true,
            message: 'Cuenta creada correctamente, ya puede iniciar sesión',
            data: nuevoUsuario
        });

    } catch (error) {

        manejarError(res, error, 'Error al registrar la cuenta');

    }

};

const iniciarSesion = async (req, res) => {

    try {

        const sesion = await authService.iniciarSesion(req.body);

        res.status(200).json({
            success: true,
            message: `Bienvenido, ${sesion.usuario.firstName}`,
            data: sesion
        });

    } catch (error) {

        manejarError(res, error, 'Error al iniciar sesión');

    }

};

const obtenerSesion = async (req, res) => {

    try {

        const usuario = await authService.obtenerPerfil(req.usuario.id);

        res.status(200).json({
            success: true,
            data: usuario
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener los datos de la sesión');

    }

};

const actualizarPerfil = async (req, res) => {

    try {

        const usuario = await authService.actualizarPerfil(req.usuario.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Perfil actualizado correctamente',
            data: usuario
        });

    } catch (error) {

        manejarError(res, error, 'Error al actualizar el perfil');

    }

};

const cambiarPassword = async (req, res) => {

    try {

        await authService.cambiarPassword(req.usuario.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Contraseña actualizada correctamente'
        });

    } catch (error) {

        manejarError(res, error, 'Error al cambiar la contraseña');

    }

};

module.exports = {
    registrar,
    iniciarSesion,
    obtenerSesion,
    actualizarPerfil,
    cambiarPassword
};
