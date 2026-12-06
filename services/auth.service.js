const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/Users');
const Career = require('../models/Careers');
const { crearError } = require('../utils/errores');
const {
    REGEX_NOMBRE,
    REGEX_CUENTA,
    esObjectId,
    limpiarTexto,
    esCorreoInstitucional
} = require('../utils/validaciones');

const REGEX_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Datos del usuario que sí se pueden enviar al frontend (sin passwordHash)
const formatearUsuario = (usuario) => {
    return {
        id: usuario._id,
        firstName: usuario.firstName,
        lastName: usuario.lastName,
        email: usuario.email,
        accountNumber: usuario.accountNumber,
        phone: usuario.phone,
        role: usuario.role,
        status: usuario.status,
        career: usuario.careerId && usuario.careerId.name ? {
            id: usuario.careerId._id,
            name: usuario.careerId.name,
            code: usuario.careerId.code
        } : null,
        approvedSubjects: (usuario.approvedSubjectIds || [])
            .filter((s) => s && s.code)
            .map((s) => ({ id: s._id, code: s.code, name: s.name })),
        createdAt: usuario.createdAt
    };
};

const generarToken = (usuario) => {
    return jwt.sign(
        { id: usuario._id.toString(), role: usuario.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES || '8h' }
    );
};

const registrarEstudiante = async (datos) => {

    // 1. Normalizar los datos recibidos
    const firstName = limpiarTexto(datos.firstName);
    const lastName = limpiarTexto(datos.lastName);
    const email = limpiarTexto(datos.email).toLowerCase();
    const accountNumber = limpiarTexto(datos.accountNumber);
    const careerId = datos.careerId;
    const password = typeof datos.password === 'string' ? datos.password : '';

    // 2. Validar
    const errores = [];

    if (!REGEX_NOMBRE.test(firstName)) {
        errores.push('El nombre solo puede contener letras (2 a 50 caracteres)');
    } else if (!REGEX_NOMBRE.test(lastName)) {
        errores.push('Los apellidos solo pueden contener letras (2 a 50 caracteres)');
    } else if (!esCorreoInstitucional(email)) {
        errores.push('Debe usar su correo institucional (@unah.hn)');
    } else if (!REGEX_CUENTA.test(accountNumber)) {
        errores.push('El número de cuenta debe tener 11 dígitos');
    } else if (!esObjectId(careerId)) {
        errores.push('Debe seleccionar una carrera válida');
    } else if (!REGEX_PASSWORD.test(password)) {
        errores.push('La contraseña debe tener al menos 8 caracteres, con letras y números');
    }

    if (errores.length > 0) {
        throw crearError(errores[0], 400);
    }

    const carrera = await Career.findOne({ _id: careerId, status: 'active' });
    if (!carrera) {
        throw crearError('La carrera seleccionada no existe', 400);
    }

    // 3. Verificar que correo y cuenta no estén registrados
    const existeCorreo = await User.findOne({ email: email });
    if (existeCorreo) {
        throw crearError('Ya existe una cuenta con ese correo institucional', 409);
    }

    const existeCuenta = await User.findOne({ accountNumber: accountNumber });
    if (existeCuenta) {
        throw crearError('Ya existe una cuenta con ese número de cuenta', 409);
    }

    // 4. Guardar con la contraseña cifrada
    const passwordHash = await bcrypt.hash(password, 10);

    const nuevoUsuario = await User.create({
        firstName,
        lastName,
        email,
        accountNumber,
        passwordHash,
        careerId,
        role: 'student'
    });

    await nuevoUsuario.populate('careerId', 'name code');

    return formatearUsuario(nuevoUsuario);
};

const iniciarSesion = async (datos) => {

    // Se puede entrar con correo o con número de cuenta
    const identificador = limpiarTexto(datos.usuario).toLowerCase();
    const password = typeof datos.password === 'string' ? datos.password : '';

    if (!identificador || !password) {
        throw crearError('Ingrese su correo o número de cuenta y su contraseña', 400);
    }

    const usuario = await User.findOne({
        $or: [
            { email: identificador },
            { accountNumber: identificador }
        ]
    }).select('+passwordHash')
        .populate('careerId', 'name code')
        .populate('approvedSubjectIds', 'code name');

    // Mismo mensaje para usuario inexistente o contraseña incorrecta
    if (!usuario) {
        throw crearError('Credenciales incorrectas', 401);
    }

    const passwordCorrecta = await bcrypt.compare(password, usuario.passwordHash);
    if (!passwordCorrecta) {
        throw crearError('Credenciales incorrectas', 401);
    }

    if (usuario.status !== 'active') {
        throw crearError('Su cuenta está desactivada, comuníquese con registro', 403);
    }

    return {
        token: generarToken(usuario),
        usuario: formatearUsuario(usuario)
    };
};

const obtenerPerfil = async (id) => {
    const usuario = await User.findById(id)
        .populate('careerId', 'name code')
        .populate('approvedSubjectIds', 'code name');

    if (!usuario) {
        throw crearError('Usuario no encontrado', 404);
    }

    return formatearUsuario(usuario);
};

// El estudiante solo puede cambiar su teléfono; los datos académicos los maneja registro
const actualizarPerfil = async (id, datos) => {
    const phone = limpiarTexto(datos.phone);

    if (phone && !/^[0-9+\- ]{8,15}$/.test(phone)) {
        throw crearError('El teléfono no tiene un formato válido', 400);
    }

    await User.findByIdAndUpdate(id, { phone: phone });

    return obtenerPerfil(id);
};

const cambiarPassword = async (id, datos) => {
    const actual = typeof datos.currentPassword === 'string' ? datos.currentPassword : '';
    const nueva = typeof datos.newPassword === 'string' ? datos.newPassword : '';

    if (!REGEX_PASSWORD.test(nueva)) {
        throw crearError('La nueva contraseña debe tener al menos 8 caracteres, con letras y números', 400);
    }

    const usuario = await User.findById(id).select('+passwordHash');
    const correcta = await bcrypt.compare(actual, usuario.passwordHash);

    if (!correcta) {
        throw crearError('La contraseña actual es incorrecta', 400);
    }

    usuario.passwordHash = await bcrypt.hash(nueva, 10);
    await usuario.save();
};

module.exports = {
    formatearUsuario,
    registrarEstudiante,
    iniciarSesion,
    obtenerPerfil,
    actualizarPerfil,
    cambiarPassword
};
