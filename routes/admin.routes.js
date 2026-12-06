const express = require('express');

const router = express.Router();

const adminController = require('../controllers/admin.controller');
const { verificarToken, verificarRol } = require('../middlewares/auth.middleware');

// Todas las rutas de administración requieren sesión con rol admin
router.use(verificarToken, verificarRol('admin'));

// Asignaturas
router.get('/subjects', adminController.obtenerAsignaturas);
router.post('/subjects', adminController.crearAsignatura);
router.put('/subjects/:id', adminController.actualizarAsignatura);
router.patch('/subjects/:id/status', adminController.cambiarEstadoAsignatura);

// Secciones
router.get('/sections', adminController.obtenerSecciones);
router.post('/sections', adminController.crearSeccion);
router.put('/sections/:id', adminController.actualizarSeccion);
router.patch('/sections/:id/status', adminController.cambiarEstadoSeccion);

// Períodos
router.get('/periods', adminController.obtenerPeriodos);
router.post('/periods', adminController.crearPeriodo);
router.put('/periods/:id', adminController.actualizarPeriodo);
router.patch('/periods/:id/status', adminController.cambiarEstadoPeriodo);

// Estudiantes y matrículas
router.get('/students', adminController.obtenerEstudiantes);
router.get('/enrollments', adminController.obtenerMatriculas);

// Reportes
router.get('/reports/summary', adminController.obtenerResumen);
router.get('/reports/sections', adminController.obtenerOcupacionSecciones);

module.exports = router;
