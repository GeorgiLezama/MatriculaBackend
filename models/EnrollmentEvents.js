const mongoose = require('mongoose');

// Historial de movimientos: cada matrícula o retiro queda registrado
const enrollmentEventSchema = new mongoose.Schema({
    enrollmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Enrollment',
        required: true
    },
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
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
    action: {
        type: String,
        enum: ['enroll', 'withdraw'],
        required: true
    },
    reason: {
        type: String,
        default: ''
    },
    performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: { createdAt: true, updatedAt: false }
});

const EnrollmentEvent = mongoose.model('EnrollmentEvent', enrollmentEventSchema);
module.exports = EnrollmentEvent;
