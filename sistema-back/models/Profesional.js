const mongoose = require('mongoose');

const ProfesionalSchema = new mongoose.Schema({
    matricula: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    nombre: {
        type: String,
        required: true,
        trim: true
    },
    especialidad: {
        type: String,
        required: true,
        trim: true
    },
    subespecialidad: {
        type: String,
        default: '',
        trim: true
    },
    dedicacion: {
        type: String,
        default: '',
        trim: true
    },
    tipoAtencion: {
        type: String,
        default: '',
        trim: true
    },
    vigenciaEspecialidad: {
        type: String,
        default: '',
        trim: true
    },
    activo: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Profesional', ProfesionalSchema, 'profesionales');
