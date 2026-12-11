const mongoose = require('mongoose');

const ItemArancelamientoSchema = new mongoose.Schema({
    item: { type: Number },
    codigo: { type: String, default: '' },
    descripcion: { type: String, required: true },
    profesionalMatricula: { type: String, default: '' },
    profesionalNombre: { type: String, default: '' },
    profesionalEspecialidad: { type: String, default: '' },
    honorarios: { type: Number, default: 0 },
    gastos: { type: Number, default: 0 },
    medicacion: { type: Number, default: 0 },
    cantidad: { type: Number, required: true, default: 1 },
    precioUnitario: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    porcentajeRecargo: { type: Number, required: true, default: 0 },
    importeCobrar: { type: Number, required: true }
}, { _id: false });

const ComprobanteArancelamientoSchema = new mongoose.Schema({
    numeroComprobante: {
        type: String,
        unique: true,
        sparse: true
    },
    tipoDocumento: {
        type: String,
        default: 'Presupuesto'
    },
    fecha: {
        type: Date,
        default: Date.now
    },
    paciente: {
        type: String,
        required: true
    },
    dni: {
        type: String,
        required: true
    },
    referencia: {
        type: String,
        default: ''
    },
    profesionalMatricula: {
        type: String,
        default: ''
    },
    profesionalNombre: {
        type: String,
        default: ''
    },
    profesionalEspecialidad: {
        type: String,
        default: ''
    },
    tipoPaciente: {
        type: String,
        required: true
    },
    porcentajeRecargo: {
        type: Number,
        required: true,
        default: 0
    },
    observaciones: {
        type: String,
        default: ''
    },
    items: [ItemArancelamientoSchema],
    honorariosPorProfesional: [{
        _id: false,
        matricula: { type: String, default: '' },
        nombre: { type: String, default: '' },
        especialidad: { type: String, default: '' },
        totalHonorarios: { type: Number, default: 0 }
    }],
    totalHonorarios: {
        type: Number,
        default: 0
    },
    totalGastos: {
        type: Number,
        default: 0
    },
    totalMedicacion: {
        type: Number,
        default: 0
    },
    subtotalGeneral: {
        type: Number,
        required: true
    },
    totalRecargo: {
        type: Number,
        required: true,
        default: 0
    },
    totalACobrar: {
        type: Number,
        required: true
    },
    totalSinRedondear: {
        type: Number,
        default: 0
    },
    diferenciaRedondeo: {
        type: Number,
        default: 0
    },
    ajusteRedondeoEn: {
        type: String,
        default: ''
    },
    usuarioEmisor: {
        type: String,
        default: ''
    }
}, { timestamps: true });

module.exports = mongoose.model('ComprobanteArancelamiento', ComprobanteArancelamientoSchema);
