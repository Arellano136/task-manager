const db = new PouchDB('tareas');
const inputNombre = document.getElementById('nombre');
const inputFecha = document.getElementById('fecha');
const btnAdd = document.getElementById('btnAdd');

// Cargar tareas al iniciar
loadTasks();

btnAdd.addEventListener('click', async () => {
    if (!inputNombre.value || !inputFecha.value) {
        alert('Por favor completa todos los campos');
        return;
    }

    const tarea = {
        _id: new Date().toISOString(),
        nombre: inputNombre.value,
        fecha: inputFecha.value,
        completed: false
    };

    try {
        await db.put(tarea);
        inputNombre.value = '';
        inputFecha.value = '';
        showToast('✓ Tarea agregada correctamente', 'success');
        loadTasks();
    } catch (err) {
        console.error('Error al agregar tarea:', err);
        showToast('✗ Error al agregar tarea', 'error');
    }
});

// Cambiar el estado de una tarea
async function toggleTask(id) {
    try {
        const doc = await db.get(id);
        doc.completed = !doc.completed;
        await db.put(doc);
        const mensaje = doc.completed ? '✓ Tarea completada' : '⟲ Tarea marcada como pendiente';
        showToast(mensaje, 'success');
        loadTasks();
    } catch (err) {
        console.error('Error al cambiar estado:', err);
        showToast('✗ Error al cambiar estado', 'error');
    }
}

async function loadTasks() {
    try {
        const result = await db.allDocs({ include_docs: true });
        const tareas = result.rows.map(row => row.doc);

        // Limpiar contenedores
        document.getElementById('container-pending').innerHTML = '';
        document.getElementById('container-completed').innerHTML = '';

        // Agrupar por estado
        const pending = tareas.filter(t => !t.completed);
        const completed = tareas.filter(t => t.completed);

        // Renderizar tareas
        renderTasks(pending, false, document.getElementById('container-pending'));
        renderTasks(completed, true, document.getElementById('container-completed'));
    } catch (err) {
        console.error('Error al cargar tareas:', err);
    }
}

function renderTasks(tareas, isCompleted, container) {
    if (tareas.length === 0) {
        container.innerHTML = `<p class="text-white/50 text-center py-4 text-xs">No hay tareas</p>`;
        return;
    }

    container.innerHTML = tareas.map(tarea => `
                <div class="glass-card p-3 rounded-lg transition-all ${isCompleted ? 'completed' : ''}">
                    <div class="flex gap-3 items-start">
                     <i class="fa-solid fa-clipboard text-white text-lg"></i>
                    <div class="flex-1 min-w-0">
                            <h4 class="text-white font-semibold text-sm ${isCompleted ? 'line-through opacity-60' : ''}">
                                ${tarea.nombre}
                            </h4>
                            <p class="text-white/70 text-xs mt-1">
                                <i class="fa-solid fa-calendar-days me-1"></i>${formatDate(tarea.fecha)}
                            </p>
                        </div>
                     <p class="text-white/70 text-xs mt-1"> Marcar como ${isCompleted ? 'pendiente' : 'completada'} </p>
                        <input type="checkbox" class="checkbox mt-1" ${isCompleted ? 'checked' : ''} 
                               onchange="toggleTask('${tarea._id}')">
                     
                    </div>
                </div>
            `).join('');
}

function formatDate(dateString) {
    const options = { month: 'short', day: 'numeric' };
    return new Date(dateString + 'T00:00:00').toLocaleDateString('es-ES', options);
}

// Actualiza tareas automáticamente cada 2 segundos
setInterval(loadTasks, 2000);

// Función para mostrar toasts
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toastId = 'toast-' + Date.now();

    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = `toast ${bgColor} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 max-w-sm`;
    toast.innerHTML = `
                <i class="fa-solid ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
                <span>${message}</span>
            `;

    container.appendChild(toast);

    // Animar salida después de 3 segundos
    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
