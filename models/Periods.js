const mongoose = require('mongoose');

const periodSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'El nombre del período es obligatorio'],
        trim: true
    },
    code: {
        type: String,
        required: [true, 'El código del período es obligatorio'],
        unique: true,
        uppercase: true,
        trim: true
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    enrollmentStart: {
        type: Date,
        required: true
    },
    enrollmentEnd: {
        type: Date,
        required: true
    },
    withdrawalDeadline: {
        type: Date,
        required: true
    },
    // planned: creado sin abrir | open: matrícula activa | closed: cerrado
    status: {
        type: String,
        enum: ['planned', 'open', 'closed'],
        default: 'planned'
    }
}, {
    timestamps: true
});

const Period = mongoose.model('Period', periodSchema);
module.exports = Period;
