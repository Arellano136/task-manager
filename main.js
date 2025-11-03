// Registrar el Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(registration => {
                console.log('✓ Service Worker registrado:', registration);
                
                // Escuchar cambios en el estado de conexión
                if (navigator.onLine) {
                    showStatusToast('Aplicación online', 'success');
                } else {
                    showStatusToast(' Aplicación offline', 'error');
                }
            })
            .catch(err => {
                console.error('✗ Error al registrar Service Worker:', err);
            });
    });

    // Mensajes del Service Worker
    navigator.serviceWorker.addEventListener('message', event => {
        if (event.data.type === 'SYNC_TASKS') {
            console.log(event.data.message);
        }
    });
}

// Escuchar cambios en la conexión
window.addEventListener('online', () => {
    showStatusToast('Nuevamente online - Sincronizando tareas...', 'success');
    console.log('Online - Sincronizando datos');
    
    // Aquí puedes agregar lógica para sincronizar tareas con el servidor
    syncTasksWithServer();
});

window.addEventListener('offline', () => {
    showStatusToast('Sin conexión - Usando modo offline', 'warning');
    console.log('Offline - Usando cache local');
});

// Función para mostrar estado de conexión
function showStatusToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toastId = 'toast-status-' + Date.now();
    
    const bgColor = type === 'success' ? 'bg-green-500' : type === 'warning' ? 'bg-yellow-500' : 'bg-red-500';
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = `toast ${bgColor} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 max-w-sm text-sm`;
    toast.innerHTML = `<span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

// Función para sincronizar tareas con servidor (cuando esté online)
async function syncTasksWithServer() {
    try {
        // Obtener todas las tareas de PouchDB
        const db = new PouchDB('tareas');
        const result = await db.allDocs({ include_docs: true });
        const tareas = result.rows.map(row => row.doc);

        // Aquí envías las tareas a tu servidor (ejemplo con fetch)
        const response = await fetch('/api/sync-tasks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ tareas })
        });

        if (response.ok) {
            console.log('✓ Tareas sincronizadas con el servidor');
            showStatusToast('✓ Tareas sincronizadas', 'success');
        }
    } catch (err) {
        console.error('Error al sincronizar:', err);
        // Si hay error, las tareas seguirán en el cache local
    }
}

// Usar Background Sync si está disponible
if ('serviceWorker' in navigator && 'SyncManager' in window) {
    window.addEventListener('online', () => {
        navigator.serviceWorker.ready.then(registration => {
            registration.sync.register('sync-tasks').catch(err => {
                console.warn('Background Sync no disponible:', err);
            });
        });
    });
}