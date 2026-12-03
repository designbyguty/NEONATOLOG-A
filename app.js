let currentPatientId = null;
const STORAGE_KEY = 'neonatologia_pacientes_db';
const BG_STORAGE_KEY = 'neonatologia_custom_bg';

// Inicialización al abrir la app
document.addEventListener('DOMContentLoaded', () => {
    setTodayDate();
    loadPatientList();
    loadSavedBackground();
});

// Establecer la fecha actual por defecto
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('fechaActual').value = today;
}

// 1. CÁLCULO AUTOMÁTICO DE DÍAS DE VIDA
function calcularDiasVida() {
    const fnacVal = document.getElementById('fechaNacimiento').value;
    const factualVal = document.getElementById('fechaActual').value;
    const diasInput = document.getElementById('diasVida');

    if (fnacVal && factualVal) {
        const fnac = new Date(fnacVal + 'T00:00:00');
        const factual = new Date(factualVal + 'T00:00:00');
        
        const diffTime = factual - fnac;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) {
            diasInput.value = "Fecha inválida";
        } else if (diffDays === 0) {
            diasInput.value = "0 días (Recién nacido / Horas)";
        } else if (diffDays === 1) {
            diasInput.value = "1 día";
        } else {
            diasInput.value = `${diffDays} días`;
        }
    } else {
        diasInput.value = "";
    }
}

// Obtener base de datos local (Funciona 100% sin internet)
function getDatabase() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
}

function saveDatabase(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

// 3 y 4. GUARDAR, ACTUALIZAR Y MÚLTIPLES HOJAS POR PACIENTE
function getFormData() {
    return {
        cama: document.getElementById('cama').value,
        nombre: document.getElementById('nombre').value || 'Sin Nombre',
        edadGestacional: document.getElementById('edadGestacional').value,
        fechaNacimiento: document.getElementById('fechaNacimiento').value,
        fechaActual: document.getElementById('fechaActual').value,
        diasVida: document.getElementById('diasVida').value,
        dx: document.getElementById('dx').value,
        antecedentes: document.getElementById('antecedentes').value,
        actual: document.getElementById('actual').value,
        laboratorios: document.getElementById('laboratorios').value,
        cultivos: document.getElementById('cultivos').value,
        indicas: document.getElementById('indicas').value,
        pendientes: document.getElementById('pendientes').value,
        ultimaModificacion: new Date().toLocaleString()
    };
}

function savePatient() {
    const db = getDatabase();
    if (!currentPatientId) {
        currentPatientId = 'pac_' + Date.now();
    }
    db[currentPatientId] = getFormData();
    saveDatabase(db);
    loadPatientList();
    document.getElementById('patientSelector').value = currentPatientId;
    alert('Datos del paciente guardados correctamente en el dispositivo.');
}

// Guardar una copia (útil para evoluciones diarias manteniendo el historial)
function duplicatePatient() {
    const db = getDatabase();
    const newId = 'pac_' + Date.now();
    const data = getFormData();
    data.nombre = data.nombre + ' (Copia ' + data.fechaActual + ')';
    
    db[newId] = data;
    saveDatabase(db);
    currentPatientId = newId;
    loadPatientList();
    document.getElementById('patientSelector').value = currentPatientId;
    alert('Se ha creado una copia independiente de esta hoja.');
}

function createNewPatient() {
    currentPatientId = null;
    document.getElementById('neonatalForm').reset();
    document.getElementById('patientSelector').value = "";
    setTodayDate();
    document.getElementById('diasVida').value = "";
}

function loadPatientList() {
    const db = getDatabase();
    const selector = document.getElementById('patientSelector');
    selector.innerHTML = '<option value="">-- Nuevo Paciente --</option>';

    for (const id in db) {
        const p = db[id];
        const option = document.createElement('option');
        option.value = id;
        option.textContent = `Cama: ${p.cama || 'S/N'} - ${p.nombre} (${p.fechaActual})`;
        selector.appendChild(option);
    }
}

function loadPatient(id) {
    if (!id) {
        createNewPatient();
        return;
    }
    const db = getDatabase();
    const p = db[id];
    if (!p) return;

    currentPatientId = id;
    document.getElementById('cama').value = p.cama || '';
    document.getElementById('nombre').value = p.nombre || '';
    document.getElementById('edadGestacional').value = p.edadGestacional || '';
    document.getElementById('fechaNacimiento').value = p.fechaNacimiento || '';
    document.getElementById('fechaActual').value = p.fechaActual || '';
    document.getElementById('diasVida').value = p.diasVida || '';
    document.getElementById('dx').value = p.dx || '';
    document.getElementById('antecedentes').value = p.antecedentes || '';
    document.getElementById('actual').value = p.actual || '';
    document.getElementById('laboratorios').value = p.laboratorios || '';
    document.getElementById('cultivos').value = p.cultivos || '';
    document.getElementById('indicas').value = p.indicas || '';
    document.getElementById('pendientes').value = p.pendientes || '';
}

function deletePatient() {
    if (!currentPatientId) return;
    if (confirm('¿Seguro que deseas eliminar la hoja de este paciente?')) {
        const db = getDatabase();
        delete db[currentPatientId];
        saveDatabase(db);
        createNewPatient();
        loadPatientList();
    }
}

// 5. PERSONALIZACIÓN DE FONDOS (Predefinidos por ti o subidos por el usuario)
function changePresetBackground(theme) {
    localStorage.removeItem(BG_STORAGE_KEY); // Limpiar imagen personalizada
    document.body.style.backgroundImage = 'none';
    
    const themes = {
        default: '#e9eef2',
        blue: 'linear-gradient(135deg, #dbeafe 0%, #93c5fd 100%)',
        pink: 'linear-gradient(135deg, #fce7f3 0%, #f9a8d4 100%)',
        mint: 'linear-gradient(135deg, #d1fae5 0%, #6ee7b7 100%)'
    };
    
    document.body.style.background = themes[theme] || themes.default;
    localStorage.setItem('neonatologia_theme', theme);
}

function uploadCustomBackground(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const base64Image = e.target.result;
        document.body.style.backgroundImage = `url(${base64Image})`;
        try {
            localStorage.setItem(BG_STORAGE_KEY, base64Image);
        } catch (err) {
            alert('La imagen es muy pesada para guardarse permanentemente, pero se aplicará en esta sesión.');
        }
    };
    reader.readAsDataURL(file);
}

function loadSavedBackground() {
    const customBg = localStorage.getItem(BG_STORAGE_KEY);
    if (customBg) {
        document.body.style.backgroundImage = `url(${customBg})`;
    } else {
        const savedTheme = localStorage.getItem('neonatologia_theme') || 'default';
        document.getElementById('presetBg').value = savedTheme;
        changePresetBackground(savedTheme);
    }
}

function getExportFilename(extension) {
    const nombre = (document.getElementById('nombre').value || 'paciente')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9áéíóúñ]+/gi, '_');
    const fecha = document.getElementById('fechaActual').value || 'sin_fecha';
    return `historia_neonatal_${nombre}_${fecha}.${extension}`;
}

async function captureSheetCanvas() {
    const sheet = document.getElementById('clinicalSheet');
    sheet.classList.add('exporting');

    try {
        return await html2canvas(sheet, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff'
        });
    } finally {
        sheet.classList.remove('exporting');
    }
}

async function exportAsImage() {
    if (typeof html2canvas === 'undefined') {
        alert('No se pudo cargar el generador de imagen. Verifica tu conexión o usa Imprimir/Guardar como PDF del navegador.');
        return;
    }

    const canvas = await captureSheetCanvas();
    const link = document.createElement('a');
    link.download = getExportFilename('png');
    link.href = canvas.toDataURL('image/png');
    link.click();
}

async function exportAsPDF() {
    if (typeof html2canvas === 'undefined' || !window.jspdf) {
        window.print();
        return;
    }

    const canvas = await captureSheetCanvas();
    const imgData = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const printableWidth = pageWidth - margin * 2;
    const printableHeight = (canvas.height * printableWidth) / canvas.width;

    let heightLeft = printableHeight;
    let position = margin;

    pdf.addImage(imgData, 'PNG', margin, position, printableWidth, printableHeight);
    heightLeft -= (pageHeight - margin * 2);

    while (heightLeft > 0) {
        position = heightLeft - printableHeight + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, position, printableWidth, printableHeight);
        heightLeft -= (pageHeight - margin * 2);
    }

    pdf.save(getExportFilename('pdf'));
}

// Menú desplegable de tres rayitas (Exportar y Tema/Fondo)
function toggleMoreMenu(event) {
    event.stopPropagation();
    const dropdown = document.getElementById('moreMenuDropdown');
    const btn = document.getElementById('moreMenuBtn');
    if (!dropdown || !btn) return;

    const isOpen = dropdown.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}

function closeMoreMenu() {
    const dropdown = document.getElementById('moreMenuDropdown');
    const btn = document.getElementById('moreMenuBtn');
    if (dropdown) dropdown.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
}

document.addEventListener('click', (event) => {
    const wrapper = document.querySelector('.more-menu-wrapper');
    if (wrapper && !wrapper.contains(event.target)) {
        closeMoreMenu();
    }
});

// Estado de suscripción (cámbialo a true para probar funciones PRO o conéctalo a tu usuario/BD)
const SUBSCRIPTION_STORAGE_KEY = 'neonatologia_has_subscription';

function hasActiveSubscription() {
    // A futuro: lee esto desde el perfil del usuario en tu base de datos (ej. userProfile.subscription_status === 'active')
    return localStorage.getItem(SUBSCRIPTION_STORAGE_KEY) === 'true';
}

function setSubscriptionStatus(isActive) {
    localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, isActive ? 'true' : 'false');
    updateProMenuState();
}

function notifySubscriptionRequired() {
    alert('Esta función está disponible únicamente con suscripción activa.');
}

// Actualiza el aspecto visual del menú ☰ según la suscripción
function updateProMenuState() {
    const active = hasActiveSubscription();
    const proItems = document.querySelectorAll('#moreMenuDropdown [data-pro-feature="true"]');

    proItems.forEach((el) => {
        el.classList.toggle('is-locked', !active);
        el.setAttribute('aria-disabled', active ? 'false' : 'true');
    });
}

// Intercepta el input de archivo si no hay suscripción
function handleImportClick(event) {
    closeMoreMenu();
    if (!hasActiveSubscription()) {
        event.preventDefault();
        notifySubscriptionRequired();
    }
}

// Abre el modal con checkboxes de todos los pacientes guardados
function openExportModal() {
    if (!hasActiveSubscription()) {
        notifySubscriptionRequired();
        return;
    }

    const db = getDatabase();
    const ids = Object.keys(db);
    const listContainer = document.getElementById('exportPatientList');

    if (ids.length === 0) {
        alert('No hay pacientes guardados para exportar.');
        return;
    }

    listContainer.innerHTML = '';

    ids.forEach((id) => {
        const p = db[id];
        const row = document.createElement('label');
        row.className = 'export-patient-item';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'export-patient-checkbox';
        checkbox.value = id;
        checkbox.checked = true; // Marcados por defecto; el usuario puede desmarcar

        const info = document.createElement('span');
        info.textContent = `Cama: ${p.cama || 'S/N'} — ${p.nombre || 'Sin Nombre'} (${p.fechaActual || 'Sin fecha'})`;

        row.appendChild(checkbox);
        row.appendChild(info);
        listContainer.appendChild(row);
    });

    document.getElementById('exportModal').style.display = 'flex';
}

function closeExportModal() {
    const modal = document.getElementById('exportModal');
    if (modal) modal.style.display = 'none';
}

function toggleAllExportSelection(checked) {
    document.querySelectorAll('.export-patient-checkbox').forEach((cb) => {
        cb.checked = checked;
    });
}

function confirmExportSelectedPatients() {
    if (!hasActiveSubscription()) {
        notifySubscriptionRequired();
        return;
    }

    const selectedIds = Array.from(document.querySelectorAll('.export-patient-checkbox:checked'))
        .map((cb) => cb.value);

    if (selectedIds.length === 0) {
        alert('Selecciona al menos un paciente para exportar.');
        return;
    }

    const db = getDatabase();
    const selectedData = {};

    selectedIds.forEach((id) => {
        if (db[id]) {
            selectedData[id] = db[id];
        }
    });

    const payload = {
        app: 'neonatologia_clinica',
        version: 1,
        exportedAt: new Date().toISOString(),
        patients: selectedData
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const fecha = new Date().toISOString().split('T')[0];

    const link = document.createElement('a');
    link.href = url;
    link.download = `pacientes_neonatologia_${fecha}.json`;
    link.click();

    URL.revokeObjectURL(url);
    closeExportModal();
}

function importPatientsJSON(event) {
    if (!hasActiveSubscription()) {
        notifySubscriptionRequired();
        event.target.value = '';
        return;
    }

    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const parsed = JSON.parse(e.target.result);
            // Acepta tanto el formato { patients: { ... } } como un diccionario directo { pac_...: { ... } }
            const incomingPatients = parsed && parsed.patients && typeof parsed.patients === 'object'
                ? parsed.patients
                : parsed;

            if (!incomingPatients || typeof incomingPatients !== 'object' || Array.isArray(incomingPatients)) {
                alert('El archivo JSON no tiene un formato válido de pacientes.');
                return;
            }

            const db = getDatabase();
            let importedCount = 0;

            Object.keys(incomingPatients).forEach((id, index) => {
                const patient = incomingPatients[id];
                if (patient && typeof patient === 'object') {
                    const targetId = db[id] ? `${id}_imp_${Date.now()}_${index}` : id;
                    db[targetId] = patient;
                    importedCount++;
                }
            });

            if (importedCount === 0) {
                alert('No se encontraron registros de pacientes en el archivo.');
                return;
            }

            saveDatabase(db);
            loadPatientList();
            alert(`Se importaron ${importedCount} registro(s) correctamente.`);
        } catch (err) {
            alert('Error al leer el archivo JSON. Verifica que no esté dañado.');
        } finally {
            event.target.value = '';
        }
    };

    reader.readAsText(file);
}

// Asegúrate de llamar a updateProMenuState() dentro de tu DOMContentLoaded inicial
document.addEventListener('DOMContentLoaded', () => {
    updateProMenuState();
});

setSubscriptionStatus(true)
