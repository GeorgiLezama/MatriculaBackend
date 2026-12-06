const mongoose = require('mongoose');
const REGLAS = require('../config/reglas');

const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]{2,50}$/;
const REGEX_CUENTA = /^\d{11}$/;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const REGEX_CODIGO_ASIGNATURA = /^[A-Z]{2,4}-?\d{3,4}$/;
const REGEX_CODIGO_SECCION = /^\d{4}$/;

const esObjectId = (valor) => mongoose.Types.ObjectId.isValid(valor);

// Quita espacios repetidos y espacios al inicio/final
const limpiarTexto = (valor) => {
    if (typeof valor !== 'string') return '';
    return valor.trim().replace(/\s+/g, ' ');
};

const esCorreoInstitucional = (correo) => {
    const regex = /^[a-z0-9._-]+@[a-z0-9.-]+$/;
    return regex.test(correo) && correo.endsWith(REGLAS.DOMINIO_CORREO);
};

// Evita que el texto de búsqueda se interprete como expresión regular
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const esFechaValida = (valor) => {
    const fecha = new Date(valor);
    return valor !== undefined && valor !== null && valor !== '' && !isNaN(fecha.getTime());
};

module.exports = {
    REGEX_NOMBRE,
    REGEX_CUENTA,
    REGEX_HORA,
    REGEX_CODIGO_ASIGNATURA,
    REGEX_CODIGO_SECCION,
    esObjectId,
    limpiarTexto,
    esCorreoInstitucional,
    escaparRegex,
    esFechaValida
};
