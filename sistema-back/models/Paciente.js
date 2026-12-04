const {mongoose, Schema} = require ('mongoose');
const PacienteSchema = mongoose.Schema({
    dni:{
        type: Number,
        required:true
    },
    nombre:{
        type: String,
        required:true
    },
    telefono:{
        type: String,
        required:true
    },
    passw:{
        type: String,
        required:true
    },
    strikes:{
        type: Number,
        required:false,
        default:0
    },
    email:{
        type: String,
        required:false,
        default:""
    },
    rol:{
        type: String,
        required:false,
        default: 'paciente'
    },
    rolesAdicionales:{
        type: [String],
        required: false,
        default: [],
        validate: {
            validator: function (arr) {
                return Array.isArray(arr) && arr.length <= 3;
            },
            message: 'Un usuario puede tener como máximo 3 roles adicionales'
        }
    },
    resetPasswordToken:{
        type: String,
        required: false
    },
    resetPasswordExpires:{
        type: Date,
        required: false
    }
});

module.exports = mongoose.model('Paciente',PacienteSchema);