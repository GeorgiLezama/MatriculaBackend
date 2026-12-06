// Datos de prueba para la demostración.
// Ejecutar con: npm run seed
// ¡OJO! Borra los datos existentes de las colecciones del sistema.

require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/Users');
const Career = require('../models/Careers');
const Subject = require('../models/Subjects');
const Period = require('../models/Periods');
const Section = require('../models/Sections');
const Enrollment = require('../models/Enrollments');
const EnrollmentEvent = require('../models/EnrollmentEvents');

// Fechas relativas al día en que se ejecuta el seed
const DIA = 24 * 60 * 60 * 1000;
const hoy = new Date();
const enDias = (dias) => new Date(hoy.getTime() + dias * DIA);

// Construye el horario: bloques('LU-MA-MI-JU', '08:00', '09:00')
const bloques = (dias, start, end) => dias.split('-').map((day) => ({ day, start, end }));

async function ejecutarSeed() {
    try {

        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB conectado, cargando datos de prueba...');

        // 1. Limpiar colecciones
        await Promise.all([
            User.deleteMany({}),
            Career.deleteMany({}),
            Subject.deleteMany({}),
            Period.deleteMany({}),
            Section.deleteMany({}),
            Enrollment.deleteMany({}),
            EnrollmentEvent.deleteMany({})
        ]);

        // Asegurar índices únicos (correo, cuenta, códigos)
        await Promise.all([
            User.syncIndexes(),
            Career.syncIndexes(),
            Subject.syncIndexes(),
            Period.syncIndexes(),
            Section.syncIndexes(),
            Enrollment.syncIndexes()
        ]);

        // 2. Carreras
        const sistemas = await Career.create({
            name: 'Ingeniería en Sistemas',
            code: 'IS',
            description: 'Carrera de Ingeniería en Sistemas'
        });

        const administracion = await Career.create({
            name: 'Administración de Empresas',
            code: 'AE',
            description: 'Carrera de Administración de Empresas'
        });

        // 3. Asignaturas (se crean en orden para poder referenciar prerrequisitos)
        const asignaturas = {};

        const crearAsignatura = async (code, name, credits, careerId, prerrequisitos = []) => {
            asignaturas[code] = await Subject.create({
                code,
                name,
                credits,
                careerId,
                description: `Asignatura ${name}`,
                prerequisiteIds: prerrequisitos.map((c) => asignaturas[c]._id)
            });
        };

        await crearAsignatura('MM-110', 'Matemática I', 5, sistemas._id);
        await crearAsignatura('MM-201', 'Cálculo I', 5, sistemas._id, ['MM-110']);
        await crearAsignatura('IS-110', 'Introducción a la Ingeniería en Sistemas', 3, sistemas._id);
        await crearAsignatura('IS-210', 'Programación I', 4, sistemas._id, ['IS-110']);
        await crearAsignatura('IS-310', 'Algoritmos y Estructuras de Datos', 4, sistemas._id, ['IS-210']);
        await crearAsignatura('IS-410', 'Programación Orientada a Objetos', 4, sistemas._id, ['IS-210']);
        await crearAsignatura('IS-501', 'Base de Datos I', 4, sistemas._id, ['IS-310']);
        await crearAsignatura('IS-513', 'Programación Web', 4, sistemas._id, ['IS-410']);
        await crearAsignatura('IS-603', 'Ingeniería de Software', 4, sistemas._id, ['IS-501']);
        await crearAsignatura('IS-702', 'Sistemas Expertos', 4, sistemas._id, ['IS-410']);
        await crearAsignatura('EG-011', 'Español General', 4, sistemas._id);
        await crearAsignatura('FF-101', 'Filosofía', 4, sistemas._id);
        await crearAsignatura('SC-101', 'Sociología', 4, sistemas._id);
        await crearAsignatura('AE-101', 'Introducción a la Administración', 4, administracion._id);

        // 4. Períodos
        await Period.create({
            name: 'II Período 2026',
            code: '2026-II',
            startDate: enDias(-150),
            endDate: enDias(-30),
            enrollmentStart: enDias(-160),
            enrollmentEnd: enDias(-150),
            withdrawalDeadline: enDias(-120),
            status: 'closed'
        });

        const periodo = await Period.create({
            name: 'III Período 2026',
            code: '2026-III',
            startDate: enDias(-3),
            endDate: enDias(110),
            enrollmentStart: enDias(-7),
            enrollmentEnd: enDias(30),
            withdrawalDeadline: enDias(20),
            status: 'open'
        });

        // 5. Secciones del período abierto
        const secciones = {};

        const crearSeccion = async (clave, codigoAsignatura, sectionCode, teacherName, classroom, capacity, schedule) => {
            secciones[clave] = await Section.create({
                subjectId: asignaturas[codigoAsignatura]._id,
                periodId: periodo._id,
                sectionCode,
                teacherName,
                classroom,
                capacity,
                schedule
            });
        };

        await crearSeccion('MM-110-0700', 'MM-110', '0700', 'Lic. Marta Rivera', 'B2-101', 40, bloques('LU-MA-MI-JU-VI', '07:00', '08:00'));
        await crearSeccion('MM-201-0700', 'MM-201', '0700', 'Ing. Óscar Mejía', 'B2-102', 35, bloques('LU-MA-MI-JU-VI', '07:00', '08:00'));
        await crearSeccion('MM-201-1500', 'MM-201', '1500', 'Ing. Óscar Mejía', 'B2-102', 35, bloques('LU-MA-MI-JU-VI', '15:00', '16:00'));
        await crearSeccion('IS-110-0700', 'IS-110', '0700', 'Ing. Laura Zelaya', 'LAB-1', 30, bloques('LU-MA-MI-JU', '07:00', '08:00'));
        await crearSeccion('IS-210-0900', 'IS-210', '0900', 'Ing. Carlos Aguilar', 'LAB-2', 30, bloques('LU-MA-MI-JU', '09:00', '10:00'));
        await crearSeccion('IS-310-1000', 'IS-310', '1000', 'Ing. Carlos Aguilar', 'LAB-2', 30, bloques('LU-MA-MI-JU', '10:00', '11:00'));
        await crearSeccion('IS-410-1100', 'IS-410', '1100', 'Ing. Sofía Paz', 'LAB-3', 30, bloques('LU-MA-MI-JU', '11:00', '12:00'));
        await crearSeccion('IS-501-0800', 'IS-501', '0800', 'Ing. Ramón Castillo', 'LAB-1', 30, bloques('LU-MA-MI-JU', '08:00', '09:00'));
        await crearSeccion('IS-501-1400', 'IS-501', '1400', 'Ing. Ramón Castillo', 'LAB-1', 25, bloques('LU-MI', '14:00', '16:00'));
        await crearSeccion('IS-513-0800', 'IS-513', '0800', 'Ing. Daniel Flores', 'LAB-4', 30, bloques('LU-MA-MI-JU', '08:00', '09:00'));
        await crearSeccion('IS-513-1700', 'IS-513', '1700', 'Ing. Daniel Flores', 'LAB-4', 30, bloques('MA-JU', '17:00', '19:00'));
        await crearSeccion('IS-603-1300', 'IS-603', '1300', 'Ing. Patricia Lagos', 'B1-201', 30, bloques('LU-MA-MI-JU', '13:00', '14:00'));
        await crearSeccion('IS-702-1000', 'IS-702', '1000', 'Ing. Daniel Flores', 'LAB-4', 25, bloques('MA-JU', '10:00', '12:00'));
        await crearSeccion('IS-702-1800', 'IS-702', '1800', 'Ing. Daniel Flores', 'LAB-4', 25, bloques('LU-MI', '18:00', '20:00'));
        await crearSeccion('EG-011-1200', 'EG-011', '1200', 'Lic. Gloria Banegas', 'B3-105', 40, bloques('LU-MI', '12:00', '14:00'));
        await crearSeccion('FF-101-1300', 'FF-101', '1300', 'Lic. Mario Osorto', 'B3-106', 40, bloques('MA-JU', '13:00', '15:00'));
        // Sección con cupo 1 que quedará llena (para demostrar la regla de cupos)
        await crearSeccion('SC-101-0800', 'SC-101', '0800', 'Lic. Andrea Núñez', 'B3-107', 1, bloques('SA', '08:00', '12:00'));
        await crearSeccion('SC-101-1600', 'SC-101', '1600', 'Lic. Andrea Núñez', 'B3-107', 35, bloques('VI', '16:00', '20:00'));
        await crearSeccion('AE-101-0900', 'AE-101', '0900', 'Lic. Héctor Sevilla', 'C1-110', 40, bloques('LU-MA-MI-JU', '09:00', '10:00'));

        // 6. Usuarios de prueba (datos ficticios)
        const admin = await User.create({
            firstName: 'Admin',
            lastName: 'Registro',
            email: 'admin@unah.hn',
            accountNumber: '10000000001',
            passwordHash: await bcrypt.hash('Admin2026', 10),
            role: 'admin'
        });

        const estudiante = await User.create({
            firstName: 'Ana',
            lastName: 'Martínez López',
            email: 'estudiante@unah.hn',
            accountNumber: '20211000123',
            passwordHash: await bcrypt.hash('Estudiante2026', 10),
            careerId: sistemas._id,
            role: 'student',
            // Historial académico de prueba
            approvedSubjectIds: ['MM-110', 'IS-110', 'IS-210', 'IS-310', 'IS-410'].map((c) => asignaturas[c]._id)
        });

        const estudiante2 = await User.create({
            firstName: 'Carlos',
            lastName: 'López Díaz',
            email: 'carlos.lopez@unah.hn',
            accountNumber: '20201000456',
            passwordHash: await bcrypt.hash('Estudiante2026', 10),
            careerId: sistemas._id,
            role: 'student',
            approvedSubjectIds: ['MM-110', 'IS-110'].map((c) => asignaturas[c]._id)
        });

        // 7. Matrícula de Carlos: ocupa el único cupo de SC-101 sección 0800
        const seccionesCarlos = ['SC-101-0800', 'IS-210-0900'];

        const matriculaCarlos = await Enrollment.create({
            code: `MAT-2026III-${estudiante2.accountNumber}`,
            studentId: estudiante2._id,
            periodId: periodo._id,
            enrolledAt: enDias(-2),
            subjects: seccionesCarlos.map((clave) => ({
                sectionId: secciones[clave]._id,
                subjectId: secciones[clave].subjectId,
                credits: asignaturas[clave.slice(0, 6)].credits,
                status: 'enrolled',
                enrolledAt: enDias(-2)
            })),
            totalCredits: seccionesCarlos.reduce((t, clave) => t + asignaturas[clave.slice(0, 6)].credits, 0)
        });

        for (let clave of seccionesCarlos) {
            await Section.updateOne({ _id: secciones[clave]._id }, { $inc: { enrolledCount: 1 } });
            await EnrollmentEvent.create({
                enrollmentId: matriculaCarlos._id,
                studentId: estudiante2._id,
                sectionId: secciones[clave]._id,
                subjectId: secciones[clave].subjectId,
                action: 'enroll',
                reason: 'Matrícula confirmada',
                performedBy: estudiante2._id
            });
        }

        console.log('\nDatos de prueba cargados correctamente');
        console.log('---------------------------------------');
        console.log('Administrador: admin@unah.hn / Admin2026');
        console.log('Estudiante:    estudiante@unah.hn (cuenta 20211000123) / Estudiante2026');
        console.log('Estudiante 2:  carlos.lopez@unah.hn (cuenta 20201000456) / Estudiante2026');
        console.log(`Período abierto: ${periodo.name} (${periodo.code})`);

        await mongoose.disconnect();
        process.exit(0);

    } catch (error) {
        console.error('Error al cargar los datos de prueba:', error.message);
        await mongoose.disconnect();
        process.exit(1);
    }
}

ejecutarSeed();
