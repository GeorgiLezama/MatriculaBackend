const express = require('express');

const router = express.Router();

const periodController = require('../controllers/period.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/active', verificarToken, periodController.obtenerPeriodoActivo);

module.exports = router;
