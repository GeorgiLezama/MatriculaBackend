const jwt = require('jsonwebtoken');
const User = require('../models/Users');

// Verifica el token enviado en: Authorization: Bearer <token>
const verificarToken = async (req, res, next) => {

    const header = req.header('Authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Debe iniciar sesión para continuar'
        });
    }

    try {

        const datos = jwt.verify(token, process.env.JWT_SECRET);

        // Se consulta el usuario para confirmar que sigue existiendo y activo
        const usuario = await User.findById(datos.id);

        if (!usuario || usuario.status !== 'active') {
            return res.status(401).json({
                success: false,
                message: 'La sesión ya no es válida'
            });
        }

        req.usuario = {
            id: usuario._id.toString(),
            role: usuario.role
        };

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: 'La sesión expiró o no es válida, inicie sesión de nuevo'
        });

    }
};

// Permite el paso solo a los roles indicados: verificarRol('admin')
const verificarRol = (...roles) => {
    return (req, res, next) => {

        if (!req.usuario || !roles.includes(req.usuario.role)) {
            return res.status(403).json({
                success: false,
                message: 'No tiene permisos para realizar esta acción'
            });
        }

        next();
    };
};

module.exports = {
    verificarToken,
    verificarRol
};
