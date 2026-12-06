const mongoose = require('mongoose');

const careerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'El nombre de la carrera es obligatorio'],
        trim: true
    },
    code: {
        type: String,
        required: [true, 'El código de la carrera es obligatorio'],
        unique: true,
        uppercase: true,
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
});

const Career = mongoose.model('Career', careerSchema);
module.exports = Career;
