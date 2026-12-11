const express = require('express');
const router = express.Router();
const arancelamientoController = require('../controllers/arancelamientoController');

router.use(arancelamientoController.extractUserIfPresent);

router.get('/nomenclador', arancelamientoController.obtenerNomenclador);
router.post('/nomenclador', arancelamientoController.crearPrestacion);
router.get('/nomenclador/:id', arancelamientoController.obtenerPrestacionPorId);
router.put('/nomenclador/:id', arancelamientoController.actualizarPrestacion);
router.delete('/nomenclador/:id', arancelamientoController.eliminarPrestacion);

router.post('/comprobantes', arancelamientoController.crearComprobante);
router.get('/comprobantes', arancelamientoController.obtenerComprobantes);
router.get('/comprobantes/:id', arancelamientoController.obtenerComprobantePorId);
router.delete('/comprobantes/:id', arancelamientoController.eliminarComprobante);

router.get('/informes/mas-solicitadas', arancelamientoController.obtenerPrestacionesMasSolicitadas);
router.get('/paciente/:dni', arancelamientoController.buscarPacientePorDni);
router.get('/profesionales', arancelamientoController.obtenerProfesionales);
router.post('/profesionales', arancelamientoController.crearProfesional);
router.get('/profesionales/:matricula', arancelamientoController.buscarProfesionalPorMatricula);
router.put('/profesionales/:id', arancelamientoController.actualizarProfesional);
router.delete('/profesionales/:id', arancelamientoController.eliminarProfesional);

router.get('/obras-sociales', arancelamientoController.obtenerObrasSocialesArancel);
router.post('/obras-sociales', arancelamientoController.crearObraSocialArancel);
router.put('/obras-sociales/:id', arancelamientoController.actualizarObraSocialArancel);
router.delete('/obras-sociales/:id', arancelamientoController.eliminarObraSocialArancel);

module.exports = router;
