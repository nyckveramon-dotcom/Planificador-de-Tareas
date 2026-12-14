//se instancia de taskManager
const taskManager = new TaskManager();

//Se conecta los elementos del HTML-tareas
const contenedorTareas = document.getElementById('contenedorTareas');
const formularioNuevaTarea = document.getElementById('formularioNuevaTarea');

//Se conecta con los demás elementos del HTML
const btnToggleSidebar = document.getElementById('btnToggleSidebar');
const sidebarPanel = document.getElementById('sidebarPanel');
const dashboardShell = document.getElementById('dashboardShell');
const horaActualEl = document.getElementById('horaActual');
const fechaActualEl = document.getElementById('fechaActual');
const textoFraseEl = document.getElementById('textoFrase');
const quoteCardEl = document.querySelector('.quote-card');
const btnMesAnterior = document.getElementById('btnMesAnterior');
const btnMesSiguiente = document.getElementById('btnMesSiguiente');
const mesAnioLabelEl = document.getElementById('mesAnioLabel');
const calendarioDiasEl = document.getElementById('calendarioDias');
const btnNuevoRecordatorio = document.getElementById('btnNuevoRecordatorio');
const listaRecordatoriosEl = document.getElementById('listaRecordatorios');
const tempPillEl = document.getElementById('tempActual');
const tempCardEl = document.querySelector('.temp-big');
const modalNuevoRecordatorioEl = document.getElementById('modalNuevoRecordatorio');
const formularioNuevoRecordatorio = document.getElementById('formularioNuevoRecordatorio');
const inputTextoRecordatorio = document.getElementById('textoRecordatorio');
const inputFechaTarea = document.getElementById('fechaTarea');
const modalNuevaTareaEl = document.getElementById('modalNuevaTarea');
const tituloModalTareaEl = document.getElementById('modalNuevaTareaLabel');
const btnSubmitTareaEl = formularioNuevaTarea?.querySelector('button[type="submit"]');

let cargandoFrase = false;
let fechaCalendario = new Date(); //Guarda el mes/año que se esta visualizando en el calendario
const STORAGE_RECORDATORIOS = 'planificador_recordatorios';//Clave para guardar recordatorios en el localStorage
let tareaEditandoId = null;

//frases motivacionales de respaldo por si la API no funciona
const frasesMotivacionales = [
    'La disciplina es el puente entre metas y logros. - Jim Rohn',
    'Pequeños pasos constantes construyen grandes resultados.',
    'No tienes que hacerlo todo hoy, solo avanzar un poco cada día.',
    'La claridad llega cuando empiezas a actuar, no cuando esperas.',
    'Cuidar tu enfoque y tu descanso también es parte del progreso.'
];

let indiceFrase = 0;

//carga inicial
taskManager.load();
renderizarTareas();
actualizarFechaYHora();
iniciarMenuColapsable();
iniciarFrases();
iniciarCalendario();
iniciarRecordatorios();
iniciarValidacionFechaTarea();
iniciarResetModalTarea();
actualizarTemperaturaAPI();

//Actualiza hora y fecha cada 60 segundos
setInterval(actualizarFechaYHora, 60000);

//Pinta todas las tarjetas de tareas dentro de #contenedorTareas
function renderizarTareas() {
    if (!contenedorTareas) return;
    contenedorTareas.innerHTML = '';

    taskManager.tasks.forEach(tarea => {
        const estaCompletada = tarea.status === 'DONE' || tarea.status === 'COMPLETADA';

        const iconoCheck = estaCompletada
            ? '<i class="bi bi-check-circle-fill text-success fs-5"></i>'
            : '<i class="bi bi-circle text-muted fs-5"></i>';

        const tarjetaHTML = `
            <div class="card border-0 shadow-sm rounded-4 p-3 mb-2" data-task-id="${tarea.id}">
                <div class="row align-items-center">

                    <!-- Izquierda: Círculo, Título, Descripción, Fecha y Hora -->
                    <div class="col-md-6 d-flex align-items-center gap-3">
                        <button type="button" class="btn p-0 border-0 bg-transparent btn-completar" data-id="${tarea.id}">
                            ${iconoCheck}
                        </button>
                        <div>
                            <h6 class="fw-bold mb-0 ${estaCompletada ? 'text-decoration-line-through text-muted' : ''}">${tarea.titulo}</h6>
                            <p class="text-muted small mb-1">${tarea.descripcion || ''}</p>
                            <div class="d-flex gap-3 text-muted small">
                                <span><i class="bi bi-calendar-event"></i> ${tarea.fecha}</span>
                                <span><i class="bi bi-clock"></i> ${tarea.hora}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Centro: Categoría, Prioridad y Estado -->
                    <div class="col-md-4 mt-2 mt-md-0">
                        <span class="badge bg-success bg-opacity-10 text-success px-3 py-1 rounded-pill fw-normal">
                            ${tarea.categoria}
                        </span>
                        <span class="badge bg-warning bg-opacity-10 text-dark px-2 py-1 rounded-pill fw-normal ms-1">
                            ${tarea.prioridad}
                        </span>
                        <span class="badge ${estaCompletada ? 'bg-primary bg-opacity-10 text-primary' : 'bg-secondary bg-opacity-10 text-secondary'} px-2 py-1 rounded-pill fw-normal ms-1">
                            ${estaCompletada ? 'Completada' : 'Por hacer'}
                        </span>
                    </div>

                    <!-- Derecha: Menú de tres puntos -->
                    <div class="col-md-2 text-md-end mt-2 mt-md-0">
                        <div class="dropdown d-inline-block">
                            <button class="btn btn-sm text-muted border-0 bg-transparent" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                                <i class="bi bi-three-dots-vertical"></i>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0 rounded-3">
                                <li>
                                    <button type="button" class="dropdown-item edit-button" data-task-id="${tarea.id}">
                                        Editar
                                    </button>
                                </li>
                                <li>
                                    <button type="button" class="dropdown-item text-danger delete-button" data-task-id="${tarea.id}">
                                        Eliminar
                                    </button>
                                </li>
                            </ul>
                        </div>
                    </div>

                </div>
            </div>
        `;

        contenedorTareas.innerHTML += tarjetaHTML;
    });

    //Se reasignan los eventos cada vez que se regeneren las tarjetas en el DOM
    activarEventosCheck();
    activarEventosEliminar();
    activarEventosEditar();
}

//Funcionalidad para cambiar el estado de una tarea entre 'PORHACER' y 'DONE' o 'COMPLETADA'
function activarEventosCheck() {
    const botonesCheck = document.querySelectorAll('.btn-completar');
    botonesCheck.forEach(btn => {
        btn.addEventListener('click', () => {
            const idTarea = parseInt(btn.getAttribute('data-id'));
            const tareaEncontrada = taskManager.getTaskById(idTarea);

            if (tareaEncontrada) {
                if (tareaEncontrada.status === 'DONE' || tareaEncontrada.status === 'COMPLETADA') {
                    tareaEncontrada.status = 'PORHACER';
                } else {
                    tareaEncontrada.status = 'DONE';
                }

                taskManager.save(); //Persiste el nuevo estado en localStorage
                renderizarTareas(); //Refresca la vista para mostrar el tachado
            }
        });
    });
}

//Función para preparar el modal en modo edición cargando los datos actuales de la tarea seleccionada
function activarEventosEditar() {
    const botonesEditar = document.querySelectorAll('.edit-button');

    botonesEditar.forEach(btn => {
        btn.addEventListener('click', (event) => {
            const taskId = event.currentTarget.dataset.taskId;
            const tarea = taskManager.getTaskById(taskId);
            if (!tarea) return;

            //Marca que el formulario guardará cambios sobre esta tarea en vez de crear una nueva
            tareaEditandoId = tarea.id;

            //Rellena los campos con la información existente
            document.getElementById('tituloTarea').value = tarea.titulo || '';
            document.getElementById('descripcionTarea').value = tarea.descripcion || '';
            document.getElementById('categoriaTarea').value = tarea.categoria || '';
            document.getElementById('prioridadTarea').value = tarea.prioridad || '';

            if (inputFechaTarea) {
                const hoyISO = obtenerFechaHoyISO();
                inputFechaTarea.min = (tarea.fecha && tarea.fecha < hoyISO) ? tarea.fecha : hoyISO;
                inputFechaTarea.value = tarea.fecha || '';
            }

            //Limpia cualquier mensaje de error previo antes de mostrar el modal
            const partesHora = (tarea.hora || '').split(' - ');
            document.getElementById('horaInicio').value = partesHora[0]?.trim() || '';
            document.getElementById('horaFin').value = partesHora[1]?.trim() || '';

            if (tituloModalTareaEl) {
                tituloModalTareaEl.textContent = 'Editar tarea';
            }
            if (btnSubmitTareaEl) {
                btnSubmitTareaEl.textContent = 'Guardar cambios';
            }

            const alertaError = document.getElementById('alertaError');
            if (alertaError) {
                alertaError.textContent = 'Todos los campos con * son obligatorios';
                alertaError.classList.add('d-none');
            }

            if (modalNuevaTareaEl) {
                bootstrap.Modal.getOrCreateInstance(modalNuevaTareaEl).show();
            }
        });
    });
}
//Función para reestablecer el modal y el estado de edición cuando se cierra
function iniciarResetModalTarea() {
    if (!modalNuevaTareaEl || !formularioNuevaTarea) return;

    modalNuevaTareaEl.addEventListener('hidden.bs.modal', () => {
        tareaEditandoId = null; //Vuelve al modo "Crear tarea nueva"
        formularioNuevaTarea.reset();
        if (inputFechaTarea) {
            inputFechaTarea.min = obtenerFechaHoyISO();
        }
        if (tituloModalTareaEl) {
            tituloModalTareaEl.textContent = 'Nueva tarea';
        }
        if (btnSubmitTareaEl) {
            btnSubmitTareaEl.textContent = 'Guardar tarea';
        }
        const alertaError = document.getElementById('alertaError');
        if (alertaError) {
            alertaError.textContent = 'Todos los campos con * son obligatorios';
            alertaError.classList.add('d-none');
        }
    });
}
//Elimina una tarea con previa conformación del usuario y actualiza las tareas
function activarEventosEliminar() {
    const botonesEliminar = document.querySelectorAll('.delete-button');

    botonesEliminar.forEach(btn => {
        btn.addEventListener('click', (event) => {
            const confirmar = window.confirm('¿Deseas eliminar esta tarea?');
            if (!confirmar) return;

            const taskId = Number(event.currentTarget.dataset.taskId);
            taskManager.deleteTask(taskId);
            renderizarTareas();
            renderizarCalendario();
        });
    });
}

//Devuelve la fecha local de hoy en formato AAAA-MM-DD
function obtenerFechaHoyISO() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    //getMonth() empieza en 0 por eso se suma 1, padStart asegura dos digitos
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

//Función para validar la fecha mínima es decir que no se puedan escoger fechas del pasado
function iniciarValidacionFechaTarea() {
    if (inputFechaTarea) {
        inputFechaTarea.min = obtenerFechaHoyISO();
    }

    if (modalNuevaTareaEl) {
        modalNuevaTareaEl.addEventListener('show.bs.modal', () => {
            if (inputFechaTarea && tareaEditandoId === null) {
                inputFechaTarea.min = obtenerFechaHoyISO();
            }
        });
    }
}

// Maneja el envío del formulario para CREAR o ACTUALIZAR una tarea
if (formularioNuevaTarea) {
    formularioNuevaTarea.addEventListener('submit', function (e) {
        e.preventDefault();//Evita que la página se recargue al enviar el formulario

        const nuevoTitulo = document.getElementById('tituloTarea').value;
        const nuevaDescripcion = document.getElementById('descripcionTarea').value;
        const horaInicio = document.getElementById('horaInicio').value;
        const horaFin = document.getElementById('horaFin').value;
        const nuevaFecha = document.getElementById('fechaTarea').value;
        const nuevaCategoria = document.getElementById('categoriaTarea').value;
        const nuevaPrioridad = document.getElementById('prioridadTarea').value;
        const alertaError = document.getElementById('alertaError');

        //Se envía un objeto previo para validar que todos los campos obligatorios tengan valor
        const esValido = validFormFieldInput({
            titulo: nuevoTitulo,
            descripcion: nuevaDescripcion,
            horaInicio: horaInicio,
            horaFin: horaFin,
            fecha: nuevaFecha,
            categoria: nuevaCategoria,
            prioridad: nuevaPrioridad
        });

        if (!esValido) {
            alertaError.textContent = 'Todos los campos con * son obligatorios';
            alertaError.classList.remove('d-none');
            return;
        }

        //Validar que no se elija una fecha pasada, pero mantener la fecha pasada si se va a editar la tarea
        const hoyISO = obtenerFechaHoyISO();
        const tareaActual = tareaEditandoId !== null ? taskManager.getTaskById(tareaEditandoId) : null;
        const conservarFechaPasada = tareaActual && tareaActual.fecha === nuevaFecha && nuevaFecha < hoyISO;

        if (nuevaFecha < hoyISO && !conservarFechaPasada) {
            alertaError.textContent = 'No puedes seleccionar una fecha del pasado.';
            alertaError.classList.remove('d-none');
            return;
        }

        alertaError.textContent = 'Todos los campos con * son obligatorios';
        alertaError.classList.add('d-none');

        const horario = `${horaInicio} - ${horaFin}`;

        //Se guarda el objeto según si estamos editando o creando
        if (tareaEditandoId !== null) {
            taskManager.updateTask(
                tareaEditandoId,
                nuevoTitulo,
                nuevaDescripcion,
                horario,
                nuevaFecha,
                nuevaCategoria,
                nuevaPrioridad
            );
            tareaEditandoId = null;
        } else {
            taskManager.addTask(
                nuevoTitulo,
                nuevaDescripcion,
                horario,
                nuevaFecha,
                nuevaCategoria,
                nuevaPrioridad
            );
            taskManager.save();
        }

        //Refrescar las vistas y cerrar el modal
        renderizarTareas();
        renderizarCalendario();

        formularioNuevaTarea.reset();
        const modalElement = document.getElementById('modalNuevaTarea');
        const modalBootstrap = bootstrap.Modal.getInstance(modalElement);
        modalBootstrap?.hide();
    });
}
//Verifica que ningun campo obligatorio este vacío o con la opción por defecto "Seleccionar"
function validFormFieldInput(data) {
    if (
        !data.titulo || data.titulo.trim() === "" ||
        !data.descripcion || data.descripcion.trim() === "" ||
        !data.horaInicio || data.horaInicio.trim() === "" ||
        !data.horaFin || data.horaFin.trim() === "" ||
        !data.fecha || data.fecha.trim() === "" ||
        !data.categoria || data.categoria === "Seleccionar" || data.categoria === "" ||
        !data.prioridad || data.prioridad === "Seleccionar" || data.prioridad === ""
    ) {
        return false;
    }
    return true;
}

//Función para la interactividad del menu colapsable
function iniciarMenuColapsable() {
    if (!btnToggleSidebar || !sidebarPanel || !dashboardShell) return;

    btnToggleSidebar.addEventListener('click', () => {
        sidebarPanel.classList.toggle('is-collapsed');
        dashboardShell.classList.toggle('sidebar-collapsed');
    });
}

//Formatea y muestra la hora y fecha actual
function actualizarFechaYHora() {
    const ahora = new Date();

    if (horaActualEl) {
        horaActualEl.textContent = ahora.toLocaleTimeString('es-CO', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    }

    if (fechaActualEl) {
        const fechaFormateada = ahora.toLocaleDateString('es-CO', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        //Pone en mayuscula la primera letra del día de la semana
        fechaActualEl.textContent = fechaFormateada.charAt(0).toUpperCase() + fechaFormateada.slice(1);
    }
}

// Consulta una frase motivacional en español desde una API externa; si falla, usa el arreglo local
async function obtenerFraseDesdeAPI() {
    try {
        const respuesta = await fetch('https://www.positive-api.online/phrase/esp');
        if (!respuesta.ok) {
            throw new Error('No se pudo obtener la frase');
        }

        const data = await respuesta.json();
        const item = Array.isArray(data)
            ? data[Math.floor(Math.random() * data.length)]
            : data;

        const frase = item?.phrase || item?.frase || item?.quote || item?.text;
        const autor = item?.author || item?.autor;

        if (!frase) {
            throw new Error('Formato de respuesta no reconocido');
        }
        return autor ? `${frase} - ${autor}` : frase;
    } catch (error) {
        // Avanza de forma circular por frasesMotivacionales para no repetir siempre la primera
        const fraseLocal = frasesMotivacionales[indiceFrase];
        indiceFrase = (indiceFrase + 1) % frasesMotivacionales.length;
        return fraseLocal;
    }
}

// Controla el estado de carga mientras se obtiene la siguiente frase
async function mostrarSiguienteFrase() {
    if (!textoFraseEl || cargandoFrase) return;
    cargandoFrase = true;
    textoFraseEl.textContent = 'Buscando una frase...';
    textoFraseEl.textContent = await obtenerFraseDesdeAPI();
    cargandoFrase = false;
}

// Carga la primera frase y permite cambiarla al hacer clic en la tarjeta
function iniciarFrases() {
    if (!textoFraseEl) return;
    mostrarSiguienteFrase();

    if (quoteCardEl) {
        quoteCardEl.style.cursor = 'pointer';
        quoteCardEl.addEventListener('click', mostrarSiguienteFrase);
    }
}

//Dibuja los días del mes en el widget de calendario y marca los días con tareas
function renderizarCalendario() {
    if (!calendarioDiasEl || !mesAnioLabelEl) return;

    const anio = fechaCalendario.getFullYear();
    const mes = fechaCalendario.getMonth();
    const hoy = new Date();

    const mesesCortos = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    mesAnioLabelEl.textContent = `${mesesCortos[mes]} ${anio}`;

    // 0 = domingo, 6 = sábado; el día 0 del mes siguiente da la cantidad total de días del mes actual
    const primerDiaSemana = new Date(anio, mes, 1).getDay();
    const totalDiasMes = new Date(anio, mes + 1, 0).getDate();

    // Set permite consultar en O(1) si una fecha tiene al menos una tarea asignada
    const fechasConTareas = new Set(
        (taskManager.tasks || []).map(t => t.fecha)
    );

    let htmlDias = '';

    // Espacios vacíos antes del día 1 para alinear con el día de la semana correspondiente
    for (let i = 0; i < primerDiaSemana; i++) {
        htmlDias += `<span class="muted-day"></span>`;
    }

    for (let dia = 1; dia <= totalDiasMes; dia++) {
        const mesStr = String(mes + 1).padStart(2, '0');
        const diaStr = String(dia).padStart(2, '0');
        const fechaISO = `${anio}-${mesStr}-${diaStr}`;

        const esHoy =
            dia === hoy.getDate() &&
            mes === hoy.getMonth() &&
            anio === hoy.getFullYear();

        const tieneTarea = fechasConTareas.has(fechaISO);
        const clases = ['day-cell'];
        if (esHoy) clases.push('active-day');
        if (tieneTarea) clases.push('has-dot');

        htmlDias += `<span class="${clases.join(' ')}" title="${fechaISO}">${dia}</span>`;
    }

    calendarioDiasEl.innerHTML = htmlDias;
}

//Inicializa el calendario del widget y permite avanzar hacia un mes anterior o posterior
function iniciarCalendario() {
    renderizarCalendario();

    if (btnMesAnterior) {
        btnMesAnterior.addEventListener('click', () => {
            fechaCalendario.setMonth(fechaCalendario.getMonth() - 1);
            renderizarCalendario();
        });
    }

    if (btnMesSiguiente) {
        btnMesSiguiente.addEventListener('click', () => {
            fechaCalendario.setMonth(fechaCalendario.getMonth() + 1);
            renderizarCalendario();
        });
    }
}

// Lee los recordatorios guardados en localStorage; si no hay nada, toma los iniciales del HTML
function obtenerRecordatoriosGuardados() {
    const guardado = localStorage.getItem(STORAGE_RECORDATORIOS);
    if (guardado) {
        try {
            return JSON.parse(guardado);
        } catch (e) {
            return [];
        }
    }

    if (!listaRecordatoriosEl) return [];
    return Array.from(listaRecordatoriosEl.querySelectorAll('.reminder-item')).map((label, idx) => ({
        id: Date.now() + idx,
        texto: label.querySelector('span')?.textContent.trim() || 'Recordatorio',
        completado: Boolean(label.querySelector('input[type="checkbox"]')?.checked)
    }));
}

// Serializa y guarda el arreglo de recordatorios en localStorage
function guardarRecordatorios(items) {
    localStorage.setItem(STORAGE_RECORDATORIOS, JSON.stringify(items));
}

// Pinta la lista de recordatorios y conecta sus eventos de completar y eliminar
function renderizarRecordatorios() {
    if (!listaRecordatoriosEl) return;
    const items = obtenerRecordatoriosGuardados();
    guardarRecordatorios(items);

    listaRecordatoriosEl.innerHTML = '';

    items.forEach(item => {
        const li = document.createElement('li');
        li.className = 'd-flex justify-content-between align-items-center gap-2';
        li.innerHTML = `
            <label class="reminder-item flex-grow-1 mb-0">
                <input type="checkbox" class="form-check-input" ${item.completado ? 'checked' : ''}>
                <span class="${item.completado ? 'text-decoration-line-through text-muted' : ''}">${item.texto}</span>
            </label>
            <button type="button"
                class="btn btn-sm border-0 bg-transparent text-muted p-1 btn-eliminar-recordatorio"
                data-id="${item.id}"
                aria-label="Eliminar recordatorio"
                title="Eliminar recordatorio">
                <i class="bi bi-trash3"></i>
            </button>
        `;

        const checkbox = li.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', () => {
            const actualizados = obtenerRecordatoriosGuardados().map(recordatorio =>
                recordatorio.id === item.id ? { ...recordatorio, completado: checkbox.checked } : recordatorio
            );
            guardarRecordatorios(actualizados);
            renderizarRecordatorios();
        });

        const btnEliminar = li.querySelector('.btn-eliminar-recordatorio');
        btnEliminar.addEventListener('click', (e) => {
            e.stopPropagation();
            eliminarRecordatorio(item.id);
        });

        listaRecordatoriosEl.appendChild(li);
    });
}

// Filtra y elimina un recordatorio por su ID
function eliminarRecordatorio(id) {
    const actualizados = obtenerRecordatoriosGuardados().filter(
        recordatorio => String(recordatorio.id) !== String(id)
    );
    guardarRecordatorios(actualizados);
    renderizarRecordatorios();
}

// Configura el modal para agregar nuevos recordatorios y su envío
function iniciarRecordatorios() {
    renderizarRecordatorios();

    if (btnNuevoRecordatorio && modalNuevoRecordatorioEl) {
        btnNuevoRecordatorio.addEventListener('click', () => {
            if (inputTextoRecordatorio) {
                inputTextoRecordatorio.value = '';
            }
            const modalBootstrap = bootstrap.Modal.getOrCreateInstance(modalNuevoRecordatorioEl);
            modalBootstrap.show();

            modalNuevoRecordatorioEl.addEventListener('shown.bs.modal', () => {
                inputTextoRecordatorio?.focus();
            }, { once: true });
        });
    }

    if (formularioNuevoRecordatorio && inputTextoRecordatorio) {
        formularioNuevoRecordatorio.addEventListener('submit', (e) => {
            e.preventDefault();
            const texto = inputTextoRecordatorio.value.trim();
            if (!texto) return;

            const items = obtenerRecordatoriosGuardados();
            items.push({
                id: Date.now(),
                texto,
                completado: false
            });
            guardarRecordatorios(items);
            renderizarRecordatorios();

            inputTextoRecordatorio.value = '';
            const modalBootstrap = bootstrap.Modal.getInstance(modalNuevoRecordatorioEl);
            modalBootstrap?.hide();
        });
    }
}

// API de temperatura (Open-Meteo - Soacha) usa 23°C como respaldo si falla
async function actualizarTemperaturaAPI() {
    const lat = 4.5794;
    const lon = -74.2168;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`;

    try {
        const respuesta = await fetch(url);
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

        const data = await respuesta.json();
        const temp = Math.round(data?.current?.temperature_2m);

        if (typeof temp === 'number' && !Number.isNaN(temp)) {
            if (tempPillEl) tempPillEl.textContent = `${temp}°C`;
            if (tempCardEl) tempCardEl.textContent = `${temp}°C`;
            console.log('Temperatura Soacha (Open-Meteo):', `${temp}°C`);
        }
    } catch (error) {
        console.warn('Fallo Open-Meteo, usando respaldo:', error);
        if (tempPillEl) tempPillEl.textContent = '23°C';
        if (tempCardEl) tempCardEl.textContent = '23°C';
    }
}