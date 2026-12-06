const mongoose = require('mongoose');

const bloqueHorarioSchema = new mongoose.Schema({
    day: {
        type: String,
        enum: ['LU', 'MA', 'MI', 'JU', 'VI', 'SA'],
        required: true
    },
    start: {
        type: String, // "08:00"
        required: true
    },
    end: {
        type: String, // "09:30"
        required: true
    }
}, { _id: false });

const sectionSchema = new mongoose.Schema({
    subjectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: [true, 'La asignatura es obligatoria']
    },
    periodId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Period',
        required: [true, 'El período es obligatorio']
    },
    sectionCode: {
        type: String,
        required: [true, 'El código de sección es obligatorio'],
        trim: true
    },
    teacherName: {
        type: String,
        required: [true, 'El docente es obligatorio'],
        trim: true
    },
    schedule: {
        type: [bloqueHorarioSchema],
        validate: [(valor) => valor.length > 0, 'La sección debe tener al menos un horario']
    },
    classroom: {
        type: String,
        required: [true, 'El aula es obligatoria'],
        trim: true
    },
    capacity: {
        type: Number,
        required: [true, 'El cupo es obligatorio'],
        min: 1
    },
    enrolledCount: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, {
    timestamps: true
});

// No puede repetirse la misma sección de una asignatura en un período
sectionSchema.index({ periodId: 1, subjectId: 1, sectionCode: 1 }, { unique: true });

const Section = mongoose.model('Section', sectionSchema);
module.exports = Section;
