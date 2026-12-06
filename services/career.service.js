const Career = require('../models/Careers');

const obtenerCarreras = async () => {

    //consulta a mongo DB
    const carreras = await Career.find({ status: 'active' }).sort({ name: 1 });

    return carreras;

};

module.exports = {
    obtenerCarreras
};
