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

async function savePatient() {
    const db = getDatabase();
    if (!currentPatientId) {
        currentPatientId = 'pac_' + Date.now();
    }
    const patientData = getFormData();
    db[currentPatientId] = patientData;
    saveDatabase(db);
    loadPatientList();
    document.getElementById('patientSelector').value = currentPatientId;

    if (currentUser && isProSubscriber) {
        await pushPatientToCloud(currentPatientId, patientData);
        alert('Datos del paciente guardados y sincronizados en la nube ✅');
    } else {
        alert('Datos del paciente guardados localmente en este dispositivo.');
    }
}

// Guardar una copia (útil para evoluciones diarias manteniendo el historial)
async function duplicatePatient() {
    const db = getDatabase();
    const newId = 'pac_' + Date.now();
    const data = getFormData();
    data.nombre = data.nombre + ' (Copia ' + data.fechaActual + ')';
    
    db[newId] = data;
    saveDatabase(db);
    currentPatientId = newId;
    loadPatientList();
    document.getElementById('patientSelector').value = currentPatientId;

    if (currentUser && isProSubscriber) {
        await pushPatientToCloud(newId, data);
        alert('Copia creada y sincronizada en la nube ✅');
    } else {
        alert('Se ha creado una copia independiente en este dispositivo.');
    }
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

async function deletePatient() {
    if (!currentPatientId) return;
    if (confirm('¿Seguro que deseas eliminar la hoja de este paciente?')) {
        const idToDelete = currentPatientId;
        const db = getDatabase();
        delete db[idToDelete];
        saveDatabase(db);

        if (currentUser && isProSubscriber) {
            await supabaseClient
                .from('patients')
                .delete()
                .eq('user_id', currentUser.id)
                .eq('local_id', idToDelete);
        }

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
    reader.onload = async function (e) {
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

// Configuración de Supabase y Stripe
const SUPABASE_URL = 'https://vqqubilxkudqydhcfply.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxcXViaWx4a3VkcXlkaGNmcGx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjA4MDcsImV4cCI6MjExMTc5NjgwN30.Zql-9JhT_lPDq29zTCY9CbDzcwmEdLvRWFxaAlUut9k';
const STRIPE_PAYMENT_LINK = 'https://buy.stripe.com/test_dRmcN50wJ4h53SMaK55kk00';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let isProSubscriber = false;

// Al cargar la app, verificar sesión y suscripción
document.addEventListener('DOMContentLoaded', async () => {
    await checkUserSession();
});

async function checkUserSession() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    currentUser = session ? session.user : null;

    if (currentUser) {
        // Consultar si tiene suscripción activa en la tabla subscriptions
        const { data: sub } = await supabaseClient
            .from('subscriptions')
            .select('status, current_period_end')
            .eq('user_id', currentUser.id)
            .maybeSingle();

        const isValidDate = !sub?.current_period_end || new Date(sub.current_period_end) > new Date();
        isProSubscriber = sub && (sub.status === 'active' || sub.status === 'trialing') && isValidDate;
    } else {
        isProSubscriber = false;
    }

    updateAuthUI();
    updateProMenuState();

    // Si es suscriptor PRO, descargar y sincronizar sus pacientes desde la nube
    if (isProSubscriber) {
        await syncCloudToLocal();
    }
}

function hasActiveSubscription() {
    return isProSubscriber;
}

function updateAuthUI() {
    const loggedOutView = document.getElementById('authLoggedOutView');
    const loggedInView = document.getElementById('authLoggedInView');
    const menuAuthText = document.getElementById('menuAuthText');

    if (currentUser) {
        loggedOutView.style.display = 'none';
        loggedInView.style.display = 'flex';
        document.getElementById('userEmailDisplay').textContent = currentUser.email;
        document.getElementById('subscriptionStatusDisplay').textContent = isProSubscriber ? 'PRO Activo ✅' : 'Gratuito (Sin sincronización)';
        document.getElementById('subscribeBtn').style.display = isProSubscriber ? 'none' : 'flex';
        if (menuAuthText) menuAuthText.textContent = isProSubscriber ? 'Mi Cuenta PRO' : 'Mi Cuenta (Actualizar)';
    } else {
        loggedOutView.style.display = 'flex';
        loggedInView.style.display = 'none';
        if (menuAuthText) menuAuthText.textContent = 'Iniciar Sesión / Plan PRO';
    }
}

// Registro, Login y Logout
async function handleSignUp() {
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    if (!email || password.length < 6) return alert('Ingresa un correo válido y contraseña de al menos 6 caracteres.');

    const { error } = await supabaseClient.auth.signUp({ email, password });
    if (error) return alert('Error al registrarse: ' + error.message);

    alert('Registro exitoso. Revisa tu correo para confirmar o inicia sesión.');
    await checkUserSession();
}

async function handleLogin() {
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) return alert('Error al iniciar sesión: ' + error.message);

    await checkUserSession();
    closeAuthModal();
}

async function handleLogout() {
    await supabaseClient.auth.signOut();
    currentUser = null;
    isProSubscriber = false;
    
    // Limpiar la vista y los datos locales de la sesión anterior para no mezclar cuentas
    localStorage.removeItem(STORAGE_KEY);
    createNewPatient();
    loadPatientList();

    updateAuthUI();
    updateProMenuState();
    closeAuthModal();
}

// Redirigir a Stripe pasando el ID del usuario para vincular el pago automáticamente
function redirectToStripeCheckout() {
    if (!currentUser) return alert('Primero inicia sesión o regístrate.');
    const checkoutUrl = `${STRIPE_PAYMENT_LINK}?client_reference_id=${currentUser.id}&prefilled_email=${encodeURIComponent(currentUser.email)}`;
    window.location.href = checkoutUrl;
}

function openAuthModal() { document.getElementById('authModal').style.display = 'flex'; }
function closeAuthModal() { document.getElementById('authModal').style.display = 'none'; }

// --- SINCRONIZACIÓN HÍBRIDA (LOCAL + NUBE) ---

async function syncCloudToLocal() {
    if (!currentUser || !isProSubscriber) return;

    const { data: cloudPatients, error } = await supabaseClient
        .from('patients')
        .select('*')
        .eq('user_id', currentUser.id);

    if (error) {
        console.error('Error al descargar pacientes de Supabase:', error.message);
        return;
    }

    const db = getDatabase();
    const cloudIds = new Set();

    // 1. Descargar lo que está en la nube hacia este dispositivo
    (cloudPatients || []).forEach(cp => {
        cloudIds.add(cp.local_id);
        db[cp.local_id] = {
            cama: cp.cama,
            nombre: cp.nombre,
            fechaNacimiento: cp.fecha_nacimiento,
            fechaActual: cp.fecha_actual,
            diasVida: cp.dias_vida,
            edadGestacional: cp.edad_gestacional,
            dx: cp.dx,
            antecedentes: cp.antecedentes,
            actual: cp.actual,
            laboratorios: cp.laboratorios,
            cultivos: cp.cultivos,
            indicas: cp.indicas,
            pendientes: cp.pendientes,
            ultimaModificacion: cp.ultima_modificacion
        };
    });

    // 2. Si tenías pacientes creados localmente antes de iniciar sesión, subirlos a la nube
    for (const localId of Object.keys(db)) {
        if (!cloudIds.has(localId)) {
            await pushPatientToCloud(localId, db[localId]);
        }
    }

    saveDatabase(db);
    loadPatientList();
    if (currentPatientId && db[currentPatientId]) {
        document.getElementById('patientSelector').value = currentPatientId;
    }
}

async function pushPatientToCloud(localId, patientData) {
    if (!currentUser || !isProSubscriber) return;

    const { error } = await supabaseClient.from('patients').upsert({
        user_id: currentUser.id,
        local_id: localId,
        cama: patientData.cama,
        nombre: patientData.nombre,
        fecha_nacimiento: patientData.fechaNacimiento,
        fecha_actual: patientData.fechaActual,
        dias_vida: patientData.diasVida,
        edad_gestacional: patientData.edadGestacional,
        dx: patientData.dx,
        antecedentes: patientData.antecedentes,
        actual: patientData.actual,
        laboratorios: patientData.laboratorios,
        cultivos: patientData.cultivos,
        indicas: patientData.indicas,
        pendientes: patientData.pendientes,
        ultima_modificacion: patientData.ultimaModificacion,
        updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,local_id' });

    if (error) {
        console.error('Error al subir paciente a Supabase:', error.message);
    }
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').then(reg => {
        reg.update();
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
    });
}