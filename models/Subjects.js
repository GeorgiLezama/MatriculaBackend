const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'El código es obligatorio'],
        unique: true,
        uppercase: true,
        trim: true
    },
    name: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        trim: true
    },
    credits: {
        type: Number,
        required: [true, 'Los créditos son obligatorios'],
        min: 1,
        max: 6
    },
    description: {
        type: String,
        default: ''
    },
    prerequisiteIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
    }],
    careerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Career',
        required: [true, 'La carrera es obligatoria']
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, {
    timestamps: true
});

const Subject = mongoose.model('Subject', subjectSchema);
module.exports = Subject;
