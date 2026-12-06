const express = require('express');

const router = express.Router();

const careerController = require('../controllers/career.controller');

// Pública: el formulario de registro necesita la lista de carreras
router.get('/', careerController.obtenerCarreras);

module.exports = router;
