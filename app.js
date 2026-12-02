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