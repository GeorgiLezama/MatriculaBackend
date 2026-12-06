const express = require('express');

const router = express.Router();

const enrollmentController = require('../controllers/enrollment.controller');
const { verificarToken, verificarRol } = require('../middlewares/auth.middleware');

// Todas las rutas requieren sesión
router.use(verificarToken);

router.get('/me', verificarRol('student'), enrollmentController.obtenerMiMatricula);
router.get('/me/history', verificarRol('student'), enrollmentController.obtenerHistorial);
router.post('/', verificarRol('student'), enrollmentController.confirmarMatricula);
router.post('/:id/withdraw', verificarRol('student'), enrollmentController.retirarAsignatura);

// El administrador también puede ver comprobantes; el servicio valida que el estudiante sea el dueño
router.get('/:id/receipt', verificarRol('student', 'admin'), enrollmentController.obtenerComprobante);

module.exports = router;
