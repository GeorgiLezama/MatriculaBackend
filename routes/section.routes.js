const express = require('express');

const router = express.Router();

const sectionController = require('../controllers/section.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, sectionController.obtenerSecciones);

module.exports = router;
