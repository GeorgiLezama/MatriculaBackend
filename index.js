require('dotenv').config();

const express = require('express');
const cors = require('cors');

const conectarDB = require('./config/database');

const app = express();

app.use(cors({
    origin: [
        'http://localhost:5500',
        'http://127.0.0.1:5500'
    ]
}));


// Middleware para interpretar JSON
app.use(express.json());

// Conectar MongoDB
conectarDB();

const verificarApiKey = require('./middlewares/middleware');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const careerRoutes = require('./routes/career.routes');
const periodRoutes = require('./routes/period.routes');
const subjectRoutes = require('./routes/subject.routes');
const sectionRoutes = require('./routes/section.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');
const adminRoutes = require('./routes/admin.routes');


// Rutas
app.use('/api', verificarApiKey); //siempre debe ser la primera
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/careers', careerRoutes);
app.use('/api/periods', periodRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/sections', sectionRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/admin', adminRoutes);


// Ruta no encontrada
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada'
    });
});

// Errores no controlados (por ejemplo, JSON mal formado)
app.use((error, req, res, next) => {

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'El cuerpo de la petición no es un JSON válido'
        });
    }

    console.error(error);

    res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
    });
});


// Iniciar servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en puerto ${PORT}`);
});
