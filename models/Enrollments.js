const mongoose = require('mongoose');

// Cada asignatura dentro de la matrícula
const detalleSchema = new mongoose.Schema({
    sectionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Section',
        required: true
    },
    subjectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: true
    },
    credits: {
        type: Number,
        required: true
    },
    // enrolled: vigente | withdrawn: retirada
    status: {
        type: String,
        enum: ['enrolled', 'withdrawn'],
        default: 'enrolled'
    },
    enrolledAt: {
        type: Date,
        default: Date.now
    },
    withdrawnAt: {
        type: Date,
        default: null
    }
}, { _id: false });

const enrollmentSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true
    },
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    periodId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Period',
        required: true
    },
    // confirmed: tiene asignaturas vigentes | withdrawn: todas fueron retiradas
    status: {
        type: String,
        enum: ['confirmed', 'withdrawn'],
        default: 'confirmed'
    },
    enrolledAt: {
        type: Date,
        default: Date.now
    },
    totalCredits: {
        type: Number,
        default: 0
    },
    subjects: [detalleSchema]
}, {
    timestamps: true
});

// Un estudiante tiene una sola matrícula por período
enrollmentSchema.index({ studentId: 1, periodId: 1 }, { unique: true });

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
module.exports = Enrollment;
