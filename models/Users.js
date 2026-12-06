const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        trim: true
    },
    lastName: {
        type: String,
        required: [true, 'Los apellidos son obligatorios'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'El correo es obligatorio'],
        unique: true,
        lowercase: true,
        trim: true
    },
    accountNumber: {
        type: String,
        required: [true, 'El número de cuenta es obligatorio'],
        unique: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true,
        select: false // nunca se devuelve en las consultas
    },
    phone: {
        type: String,
        default: ''
    },
    careerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Career'
    },
    role: {
        type: String,
        enum: ['student', 'admin'],
        default: 'student'
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },
    // Historial académico de prueba: asignaturas ya aprobadas (para prerrequisitos)
    approvedSubjectIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
    }]
}, {
    timestamps: true
});

const User = mongoose.model('User', userSchema);
module.exports = User;
