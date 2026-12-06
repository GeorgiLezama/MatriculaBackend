const express = require('express');

const router = express.Router();

const subjectController = require('../controllers/subject.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, subjectController.obtenerAsignaturas);

module.exports = router;
