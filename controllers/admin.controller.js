const subjectService = require('../services/subject.service');
const sectionService = require('../services/section.service');
const periodService = require('../services/period.service');
const userService = require('../services/user.service');
const enrollmentService = require('../services/enrollment.service');
const reportService = require('../services/report.service');
const { manejarError } = require('../utils/errores');

/* ===================== ASIGNATURAS ===================== */

const obtenerAsignaturas = async (req, res) => {

    try {

        const asignaturas = await subjectService.obtenerAsignaturas({
            search: req.query.search,
            careerId: req.query.careerId,
            incluirInactivas: true
        });

        res.status(200).json({
            success: true,
            total: asignaturas.length,
            data: asignaturas
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener las asignaturas');

    }

};

const crearAsignatura = async (req, res) => {

    try {

        const nuevaAsignatura = await subjectService.crearAsignatura(req.body);

        res.status(201).json({
            success: true,
            message: 'Asignatura creada correctamente',
            data: nuevaAsignatura
        });

    } catch (error) {

        manejarError(res, error, 'Error al crear la asignatura');

    }

};

const actualizarAsignatura = async (req, res) => {

    try {

        const asignatura = await subjectService.actualizarAsignatura(req.params.id, req.body);

        if (!asignatura) {
            return res.status(404).json({
                success: false,
                message: 'Asignatura no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Asignatura actualizada correctamente',
            data: asignatura
        });

    } catch (error) {

        manejarError(res, error, 'Error al actualizar la asignatura');

    }

};

const cambiarEstadoAsignatura = async (req, res) => {

    try {

        const asignatura = await subjectService.cambiarEstadoAsignatura(req.params.id, req.body.status);

        if (!asignatura) {
            return res.status(404).json({
                success: false,
                message: 'Asignatura no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            message: asignatura.status === 'active' ? 'Asignatura activada' : 'Asignatura desactivada',
            data: asignatura
        });

    } catch (error) {

        manejarError(res, error, 'Error al cambiar el estado de la asignatura');

    }

};

/* ===================== SECCIONES ===================== */

const obtenerSecciones = async (req, res) => {

    try {

        const secciones = await sectionService.obtenerSecciones({
            periodId: req.query.periodId,
            search: req.query.search,
            incluirInactivas: true
        });

        res.status(200).json({
            success: true,
            total: secciones.length,
            data: secciones
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener las secciones');

    }

};

const crearSeccion = async (req, res) => {

    try {

        const nuevaSeccion = await sectionService.crearSeccion(req.body);

        res.status(201).json({
            success: true,
            message: 'Sección creada correctamente',
            data: nuevaSeccion
        });

    } catch (error) {

        manejarError(res, error, 'Error al crear la sección');

    }

};

const actualizarSeccion = async (req, res) => {

    try {

        const seccion = await sectionService.actualizarSeccion(req.params.id, req.body);

        if (!seccion) {
            return res.status(404).json({
                success: false,
                message: 'Sección no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Sección actualizada correctamente',
            data: seccion
        });

    } catch (error) {

        manejarError(res, error, 'Error al actualizar la sección');

    }

};

const cambiarEstadoSeccion = async (req, res) => {

    try {

        const seccion = await sectionService.cambiarEstadoSeccion(req.params.id, req.body.status);

        if (!seccion) {
            return res.status(404).json({
                success: false,
                message: 'Sección no encontrada'
            });
        }

        res.status(200).json({
            success: true,
            message: seccion.status === 'active' ? 'Sección activada' : 'Sección desactivada',
            data: seccion
        });

    } catch (error) {

        manejarError(res, error, 'Error al cambiar el estado de la sección');

    }

};

/* ===================== PERÍODOS ===================== */

const obtenerPeriodos = async (req, res) => {

    try {

        const periodos = await periodService.obtenerPeriodos();

        res.status(200).json({
            success: true,
            total: periodos.length,
            data: periodos
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener los períodos');

    }

};

const crearPeriodo = async (req, res) => {

    try {

        const nuevoPeriodo = await periodService.crearPeriodo(req.body);

        res.status(201).json({
            success: true,
            message: 'Período creado correctamente',
            data: nuevoPeriodo
        });

    } catch (error) {

        manejarError(res, error, 'Error al crear el período');

    }

};

const actualizarPeriodo = async (req, res) => {

    try {

        const periodo = await periodService.actualizarPeriodo(req.params.id, req.body);

        if (!periodo) {
            return res.status(404).json({
                success: false,
                message: 'Período no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Período actualizado correctamente',
            data: periodo
        });

    } catch (error) {

        manejarError(res, error, 'Error al actualizar el período');

    }

};

const cambiarEstadoPeriodo = async (req, res) => {

    try {

        const periodo = await periodService.cambiarEstadoPeriodo(req.params.id, req.body.status);

        if (!periodo) {
            return res.status(404).json({
                success: false,
                message: 'Período no encontrado'
            });
        }

        res.status(200).json({
            success: true,
            message: periodo.status === 'open' ? 'Período de matrícula abierto' : 'Período cerrado',
            data: periodo
        });

    } catch (error) {

        manejarError(res, error, 'Error al cambiar el estado del período');

    }

};

/* ===================== ESTUDIANTES Y MATRÍCULAS ===================== */

const obtenerEstudiantes = async (req, res) => {

    try {

        const estudiantes = await userService.obtenerEstudiantes({ search: req.query.search });

        res.status(200).json({
            success: true,
            total: estudiantes.length,
            data: estudiantes
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener los estudiantes');

    }

};

const obtenerMatriculas = async (req, res) => {

    try {

        const matriculas = await enrollmentService.obtenerMatriculas({ periodId: req.query.periodId });

        res.status(200).json({
            success: true,
            total: matriculas.length,
            data: matriculas
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener las matrículas');

    }

};

/* ===================== REPORTES ===================== */

const obtenerResumen = async (req, res) => {

    try {

        const resumen = await reportService.obtenerResumen();

        res.status(200).json({
            success: true,
            data: resumen
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener el resumen');

    }

};

const obtenerOcupacionSecciones = async (req, res) => {

    try {

        const ocupacion = await reportService.obtenerOcupacionSecciones(req.query.periodId);

        res.status(200).json({
            success: true,
            total: ocupacion.length,
            data: ocupacion
        });

    } catch (error) {

        manejarError(res, error, 'Error al obtener la ocupación de secciones');

    }

};

module.exports = {
    obtenerAsignaturas,
    crearAsignatura,
    actualizarAsignatura,
    cambiarEstadoAsignatura,
    obtenerSecciones,
    crearSeccion,
    actualizarSeccion,
    cambiarEstadoSeccion,
    obtenerPeriodos,
    crearPeriodo,
    actualizarPeriodo,
    cambiarEstadoPeriodo,
    obtenerEstudiantes,
    obtenerMatriculas,
    obtenerResumen,
    obtenerOcupacionSecciones
};
