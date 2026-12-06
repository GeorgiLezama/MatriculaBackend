const express = require('express');

const router = express.Router();

const authController = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

// Públicas
router.post('/register', authController.registrar);
router.post('/login', authController.iniciarSesion);

// Requieren sesión
router.get('/me', verificarToken, authController.obtenerSesion);
router.put('/me', verificarToken, authController.actualizarPerfil);
router.put('/me/password', verificarToken, authController.cambiarPassword);

module.exports = router;
