const modalCalendarioEl = document.getElementById('modalCalendarioTareas');
const modalMesAnioLabelEl = document.getElementById('modalMesAnioLabel');
const modalCalendarioDiasEl = document.getElementById('modalCalendarioDias');
const btnModalMesAnterior = document.getElementById('btnModalMesAnterior');
const btnModalMesSiguiente = document.getElementById('btnModalMesSiguiente');
const tituloTareasFechaEl = document.getElementById('tituloTareasFecha');
const listaTareasFechaEl = document.getElementById('listaTareasFecha');
const linkCalendarioSidebar = document.querySelector('a[href="#Calendario"]');

let fechaSeleccionadaModal = typeof obtenerFechaHoyISO === 'function'
    ? obtenerFechaHoyISO()
    : new Date().toISOString().split('T')[0];

function obtenerTareasPorFecha(fechaISO) {
    return (typeof taskManager !== 'undefined' && Array.isArray(taskManager.tasks))
        ? taskManager.tasks.filter(tarea => tarea.fecha === fechaISO)
        : [];
}

function renderizarTareasDelDiaModal(fechaISO) {
    if (!tituloTareasFechaEl || !listaTareasFechaEl) return;

    fechaSeleccionadaModal = fechaISO;
    tituloTareasFechaEl.textContent = `Tareas para el ${fechaISO}`;

    const tareasDelDia = obtenerTareasPorFecha(fechaISO);
    if (tareasDelDia.length === 0) {
        listaTareasFechaEl.innerHTML = '<p class="text-muted small mb-0">No hay tareas programadas para esta fecha.</p>';
        return;
    }

    listaTareasFechaEl.innerHTML = tareasDelDia.map(tarea => {
        const completada = tarea.status === 'DONE' || tarea.status === 'COMPLETADA';
        return `
            <div class="p-3 rounded-3 bg-light border">
                <div class="d-flex justify-content-between align-items-start gap-2">
                    <strong class="${completada ? 'text-decoration-line-through text-muted' : ''}">${tarea.titulo}</strong>
                    <span class="badge bg-success bg-opacity-10 text-success">${tarea.categoria}</span>
                </div>
                <p class="small text-muted mb-1">${tarea.descripcion || ''}</p>
                <div class="small text-muted">
                    <i class="bi bi-clock"></i> ${tarea.hora} · Prioridad: ${tarea.prioridad}
                </div>
            </div>
        `;
    }).join('');
}

function renderizarModalCalendario() {
    if (!modalCalendarioDiasEl || !modalMesAnioLabelEl) return;

    const baseFecha = typeof fechaCalendario !== 'undefined' ? fechaCalendario : new Date();
    const anio = baseFecha.getFullYear();
    const mes = baseFecha.getMonth();
    const mesesCortos = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    modalMesAnioLabelEl.textContent = `${mesesCortos[mes]} ${anio}`;

    const primerDiaSemana = new Date(anio, mes, 1).getDay();
    const totalDiasMes = new Date(anio, mes + 1, 0).getDate();
    const fechasConTareas = new Set(
        (typeof taskManager !== 'undefined' && Array.isArray(taskManager.tasks))
            ? taskManager.tasks.map(t => t.fecha)
            : []
    );

    let html = '';
    for (let i = 0; i < primerDiaSemana; i++) {
        html += '<span class="muted-day"></span>';
    }

    for (let dia = 1; dia <= totalDiasMes; dia++) {
        const mesStr = String(mes + 1).padStart(2, '0');
        const diaStr = String(dia).padStart(2, '0');
        const fechaISO = `${anio}-${mesStr}-${diaStr}`;

        const clases = ['day-cell'];
        if (fechaISO === fechaSeleccionadaModal) clases.push('active-day');
        if (fechasConTareas.has(fechaISO)) clases.push('has-dot');

        html += `<button type="button" class="${clases.join(' ')} border-0" data-fecha="${fechaISO}">${dia}</button>`;
    }

    modalCalendarioDiasEl.innerHTML = html;

    modalCalendarioDiasEl.querySelectorAll('[data-fecha]').forEach(btnDia => {
        btnDia.addEventListener('click', () => {
            renderizarTareasDelDiaModal(btnDia.dataset.fecha);
            renderizarModalCalendario();
        });
    });
}

function iniciarModalCalendario() {
    if (linkCalendarioSidebar && modalCalendarioEl) {
        linkCalendarioSidebar.addEventListener('click', (e) => {
            e.preventDefault();
            fechaSeleccionadaModal = typeof obtenerFechaHoyISO === 'function'
                ? obtenerFechaHoyISO()
                : new Date().toISOString().split('T')[0];

            if (typeof fechaCalendario !== 'undefined') {
                fechaCalendario = new Date();
            }

            renderizarModalCalendario();
            renderizarTareasDelDiaModal(fechaSeleccionadaModal);
            bootstrap.Modal.getOrCreateInstance(modalCalendarioEl).show();
        });
    }

    btnModalMesAnterior?.addEventListener('click', () => {
        if (typeof fechaCalendario !== 'undefined') {
            fechaCalendario.setMonth(fechaCalendario.getMonth() - 1);
        }
        renderizarModalCalendario();
    });

    btnModalMesSiguiente?.addEventListener('click', () => {
        if (typeof fechaCalendario !== 'undefined') {
            fechaCalendario.setMonth(fechaCalendario.getMonth() + 1);
        }
        renderizarModalCalendario();
    });
}

iniciarModalCalendario();