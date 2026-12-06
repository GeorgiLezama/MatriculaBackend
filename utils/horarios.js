// Convierte "13:30" en minutos desde la medianoche (810)
const horaAMinutos = (hora) => {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
};

// Dos bloques chocan si son el mismo día y sus horas se traslapan
const bloquesChocan = (a, b) => {
    if (a.day !== b.day) return false;
    return horaAMinutos(a.start) < horaAMinutos(b.end) &&
           horaAMinutos(b.start) < horaAMinutos(a.end);
};

// Devuelve true si algún bloque del horario A choca con alguno del horario B
const horariosChocan = (horarioA, horarioB) => {
    for (let a of horarioA) {
        for (let b of horarioB) {
            if (bloquesChocan(a, b)) return true;
        }
    }
    return false;
};

// Texto legible: "LU-MI 08:00-09:30"
const formatearHorario = (horario) => {
    if (!horario || horario.length === 0) return 'Sin horario';

    const grupos = {};
    for (let bloque of horario) {
        const clave = `${bloque.start}-${bloque.end}`;
        if (!grupos[clave]) grupos[clave] = [];
        grupos[clave].push(bloque.day);
    }

    return Object.keys(grupos)
        .map((horas) => `${grupos[horas].join('-')} ${horas}`)
        .join(' / ');
};

module.exports = {
    horaAMinutos,
    bloquesChocan,
    horariosChocan,
    formatearHorario
};
