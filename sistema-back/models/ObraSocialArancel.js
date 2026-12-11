const mongoose = require('mongoose');

const ObraSocialArancelSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    observacion: {
        type: String,
        default: '',
        trim: true
    },
    activo: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('ObraSocialArancel', ObraSocialArancelSchema, 'obras_sociales_arancel');
