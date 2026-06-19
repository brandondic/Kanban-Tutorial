import { ToastManager } from './ui.js';
import { SupabaseService } from './supabase.js';
import { KanbanStorage, AUTH_MODE_KEY, DEFAULT_DATA } from './storage.js';
import { KanbanIdentity } from './identity.js';

export class AuthManager {
    static async init(board) {
        const landingPage = document.getElementById('landingPage');
        const appContainer = document.getElementById('appContainer');
        const googleBtn = document.getElementById('loginGoogleBtn');
        const guestBtn = document.getElementById('continueGuestBtn');
        const logoutBtn = document.getElementById('logoutBtn');

        const showApp = () => {
            if (landingPage) {
                landingPage.style.opacity = '0';
                setTimeout(() => {
                    landingPage.style.display = 'none';
                    if (appContainer) {
                        appContainer.style.display = 'flex';
                        appContainer.style.animation = 'fadeIn 0.5s ease forwards';
                    }
                }, 300);
            } else if (appContainer) {
                appContainer.style.display = 'flex';
            }
        };

        const showLanding = () => {
            if (appContainer) appContainer.style.display = 'none';
            if (landingPage) {
                landingPage.style.display = 'block';
                landingPage.style.opacity = '1';
            }
        };

        if (guestBtn) {
            guestBtn.onclick = () => {
                localStorage.setItem(AUTH_MODE_KEY, 'guest');
                showApp();
                AuthManager.updateHeaderUI(board, 'guest');
                board.renderBoard();
                ToastManager.showSuccess('Entraste como Invitado');
            };
        }

        if (googleBtn) {
            googleBtn.onclick = async () => {
                const sup = SupabaseService.getInstance();
                if (sup.client) {
                    try {
                        await sup.signInWithGoogle();
                    } catch (err) {
                        ToastManager.showAlert('Error al iniciar sesión: ' + err.message);
                    }
                } else {
                    ToastManager.showAlert('Supabase no configurado.');
                }
            };
        }

        const savedMode = localStorage.getItem(AUTH_MODE_KEY);
        const sup = SupabaseService.getInstance();
        let user = null;

        // DETECCIÓN DE TABLERO COMPARTIDO
        const urlParams = new URLSearchParams(window.location.search);
        const sharedBoardId = urlParams.get('board');
        if (sharedBoardId) {
            console.info('🔗 Cargando tablero compartido:', sharedBoardId);
            const sharedData = await sup.loadSharedBoard(sharedBoardId);
            if (sharedData) {
                board.setData(sharedData);
                ToastManager.showAlert('👀 Visualizando tablero compartido');
            } else {
                ToastManager.showError('El tablero compartido no existe o no es público');
            }
        }

        if (sup.client) {
            const urlParams_auth = new URLSearchParams(window.location.search);
            const authCode = urlParams_auth.get('code');
            if (authCode) {
                try {
                    const { data } = await sup.client.auth.exchangeCodeForSession(authCode);
                    if (data.session) user = data.session.user;
                } catch (err) { console.error(err); }
                window.history.replaceState(null, '', window.location.pathname);
            }

            sup.client.auth.onAuthStateChange(async (event, session) => {
                if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session) {
                    localStorage.setItem(AUTH_MODE_KEY, 'google');
                    showApp();
                    AuthManager.updateHeaderUI(board, 'google', session.user);
                    const cloudData = await sup.loadBoard();
                    if (cloudData) board.setData(cloudData);
                    else if (event === 'SIGNED_IN') board.setData(JSON.parse(JSON.stringify(DEFAULT_DATA)));
                } else if (event === 'SIGNED_OUT') {
                    showLanding();
                }
            });

            if (!user) {
                const sessionRes = await sup.client.auth.getSession();
                if (sessionRes.data?.session) user = sessionRes.data.session.user;
            }
        }

        if (user) {
            localStorage.setItem(AUTH_MODE_KEY, 'google');
            showApp();
            AuthManager.updateHeaderUI(board, 'google', user);
            if (sup.client) {
                const cloudData = await sup.loadBoard();
                if (cloudData) board.setData(cloudData);
            }
        } else if (savedMode === 'guest') {
            showApp();
            AuthManager.updateHeaderUI(board, 'guest');
        } else {
            showLanding();
        }
    }

    static updateHeaderUI(board, mode, user = null) {
        const envBadge = document.getElementById('envBadge');
        const storageLabel = document.querySelector('.storage-label');
        const logoutBtn = document.getElementById('logoutBtn');
        const shareBtn = document.getElementById('shareBtn');
        const collTools = document.getElementById('collaborationTools');

        if (mode === 'google' && user) {
            if (logoutBtn) logoutBtn.style.display = 'flex';
            if (shareBtn) {
                shareBtn.style.display = 'flex';
                shareBtn.onclick = async () => {
                    const sup = SupabaseService.getInstance();
                    const boardData = board.data;
                    const shareId = await sup.saveBoard(boardData);
                    if (shareId) {
                        const url = `${window.location.origin}${window.location.pathname}?board=${shareId}`;
                        navigator.clipboard.writeText(url);
                        ToastManager.showSuccess('Enlace de colaboración copiado al portapapeles');
                    } else {
                        ToastManager.showError('No se pudo generar el enlace');
                    }
                };
            }
            if (collTools) collTools.style.display = 'flex';
            if (envBadge) {
                envBadge.textContent = '🌐 Cloud';
                envBadge.className = 'env-badge cloud';
                envBadge.style.display = 'inline-flex';
            }
            if (storageLabel) storageLabel.textContent = 'Sincronizado con Supabase';
            KanbanIdentity.renderGoogleUser(user, `Bienvenido, ${user.user_metadata?.full_name || user.email}`);
            if (logoutBtn) {
                logoutBtn.onclick = async () => {
                    await SupabaseService.getInstance().signOut();
                    localStorage.removeItem(AUTH_MODE_KEY);
                    window.location.reload();
                };
            }
        } else if (mode === 'guest') {
            if (logoutBtn) logoutBtn.style.display = 'flex';
            if (shareBtn) shareBtn.style.display = 'none';
            if (collTools) collTools.style.display = 'none';
            if (envBadge) {
                envBadge.textContent = '🛡️ Invitado';
                envBadge.className = 'env-badge local';
                envBadge.style.display = 'inline-flex';
            }
            if (storageLabel) storageLabel.textContent = 'Modo Invitado';
            if (logoutBtn) {
                logoutBtn.onclick = () => {
                    localStorage.removeItem(AUTH_MODE_KEY);
                    window.location.reload();
                };
            }
        }
    }

    static isGuest() {
        return localStorage.getItem(AUTH_MODE_KEY) === 'guest';
    }
}

export class AnalyticsManager {
    constructor(data) { this.data = data; }
    init() {
        const dashBtn = document.getElementById('dashboardBtn');
        const closeBtn = document.getElementById('closeDashboardBtn');
        const overlay = document.getElementById('dashboardModalOverlay');
        if (dashBtn && overlay) dashBtn.onclick = () => { overlay.style.display = 'flex'; this.renderCharts(); };
        if (closeBtn && overlay) closeBtn.onclick = () => overlay.style.display = 'none';
    }
    renderCharts() { this.renderBurndown(); this.renderLeadTime(); }
    renderBurndown() {
        const canvas = document.getElementById('burndownChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (this.burndownChart) this.burndownChart.destroy();
        const labels = []; const actualData = []; const idealData = [];
        const now = new Date();
        const allTasks = [];
        this.data.columns.forEach(c => allTasks.push(...c.tasks));
        for (let i = 6; i >= 0; i--) {
            const d = new Date(); d.setDate(now.getDate() - i);
            labels.push(d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));
            const dayEnd = d.setHours(23, 59, 59, 999);
            actualData.push(allTasks.filter(t => t.createdAt <= dayEnd && (!t.completedAt || t.completedAt > dayEnd)).length);
        }
        const initialTotal = actualData[0] || allTasks.length;
        for (let i = 0; i < 7; i++) idealData.push(Math.max(0, initialTotal - (initialTotal / 6) * i));
        this.burndownChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    { label: 'Pendientes', data: actualData, borderColor: '#6366f1', backgroundColor: '#6366f122', fill: true, tension: 0.4 },
                    { label: 'Ideal', data: idealData, borderColor: '#94a3b8', borderDash: [5, 5], fill: false }
                ]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { y: { beginAtZero: true, ticks: { color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' } } } }
        });
    }
    renderLeadTime() {
        const canvas = document.getElementById('leadTimeChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (this.leadTimeChart) this.leadTimeChart.destroy();
        const completedTasks = [];
        this.data.columns.forEach(c => c.tasks.forEach(t => { if (t.completedAt) completedTasks.push(t); }));
        const last7Days = [];
        const now = new Date();
        for (let i = 6; i >= 0; i--) {
            const d = new Date(); d.setDate(now.getDate() - i);
            last7Days.push(d.toDateString());
        }
        const dataPoints = last7Days.map(dayStr => {
            const tasksOnDay = completedTasks.filter(t => new Date(t.completedAt).toDateString() === dayStr);
            if (tasksOnDay.length === 0) return 0;
            return (tasksOnDay.reduce((acc, t) => acc + (t.completedAt - t.createdAt), 0) / tasksOnDay.length) / (1000 * 60 * 60 * 24);
        });
        this.leadTimeChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: last7Days.map(d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })),
                datasets: [{ label: 'Promedio Días', data: dataPoints, backgroundColor: '#10b981', borderRadius: 6 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { y: { beginAtZero: true, ticks: { color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' } } } }
        });
    }
}

export class InfoManager {
    static init() {
        const infoBtn = document.getElementById('infoBtn');
        const closeBtn = document.getElementById('closeInfoBtn');
        const overlay = document.getElementById('infoModalOverlay');
        if (infoBtn && overlay) infoBtn.onclick = () => overlay.style.display = 'flex';
        if (closeBtn && overlay) closeBtn.onclick = () => overlay.style.display = 'none';
    }
}

export class BackupManager {
    constructor(board) { this.board = board; }
    init() {
        const backupBtn = document.getElementById('backupBtn');
        const closeBtn = document.getElementById('closeBackupBtn');
        const overlay = document.getElementById('backupModalOverlay');
        if (backupBtn && overlay) backupBtn.onclick = () => overlay.style.display = 'flex';
        if (closeBtn && overlay) closeBtn.onclick = () => overlay.style.display = 'none';
        const exportJsonBtn = document.getElementById('exportJsonBtn');
        const exportExcelBtn = document.getElementById('exportExcelBtn');
        const importJsonInput = document.getElementById('importJsonInput');
        const importExcelInput = document.getElementById('importExcelInput');
        if (exportJsonBtn) exportJsonBtn.onclick = () => this.exportJSON();
        if (exportExcelBtn) exportExcelBtn.onclick = () => this.exportExcel();
        if (importJsonInput) importJsonInput.onchange = (e) => this.importJSON(e);
        if (importExcelInput) importExcelInput.onchange = (e) => this.importExcel(e);
    }
    exportJSON() {
        const dataStr = JSON.stringify(this.board.data, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `kanban_backup_${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
    }
    async exportExcel() {
        if (typeof XLSX === 'undefined') return ToastManager.showAlert('Librería Excel no cargada.');
        const rows = [];
        this.board.data.columns.forEach(col => {
            col.tasks.forEach(task => {
                rows.push({ 'Columna': col.title || col.id, 'Título': task.title, 'Descripción': task.description || '', 'Color': task.color || '', 'Fecha Creación': new Date(task.createdAt).toLocaleString(), 'Fecha Finalización': task.completedAt ? new Date(task.completedAt).toLocaleString() : '' });
            });
        });
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Tareas");
        XLSX.writeFile(workbook, `kanban_export_${new Date().toISOString().slice(0, 10)}.xlsx`);
    }
    importJSON(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                if (data?.columns) {
                    this.board.setData(data);
                    this.board.persist();
                    ToastManager.showAlert('¡Importado!');
                    document.getElementById('backupModalOverlay').style.display = 'none';
                }
            } catch (err) { ToastManager.showAlert('JSON inválido'); }
            e.target.value = '';
        };
        reader.readAsText(file);
    }
    importExcel(e) {
        if (typeof XLSX === 'undefined') return ToastManager.showAlert('Librería Excel no cargada.');
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(firstSheet);
                if (rows.length === 0) return ToastManager.showAlert('Excel vacío');
                const newColumns = [];
                const colMap = {};
                rows.forEach(row => {
                    const colName = row['Columna'] || 'Sin Columna';
                    if (!colMap[colName]) {
                        colMap[colName] = { id: 'col_' + Date.now() + Math.random().toString(36).substr(2, 5), title: colName, tasks: [] };
                        newColumns.push(colMap[colName]);
                    }
                    colMap[colName].tasks.push({
                        id: 'task_' + Date.now() + Math.random().toString(36).substr(2, 5),
                        title: row['Título'] || 'Tarea sin título',
                        description: row['Descripción'] || '',
                        color: row['Color'] || undefined,
                        createdAt: row['Fecha Creación'] ? new Date(row['Fecha Creación']).getTime() : Date.now(),
                        completedAt: row['Fecha Finalización'] ? new Date(row['Fecha Finalización']).getTime() : undefined
                    });
                });
                this.board.setData({ columns: newColumns });
                this.board.persist();
                ToastManager.showAlert('¡Importado desde Excel!');
                document.getElementById('backupModalOverlay').style.display = 'none';
            } catch (err) { ToastManager.showAlert('Error al importar Excel'); }
            e.target.value = '';
        };
        reader.readAsArrayBuffer(file);
    }
}

export class TourManager {
    constructor(board) {
        this.board = board;
        this.steps = [
            { element: null, msg: "¡Bienvenido a Kanban Tutorial! 🎓 Aprenderás a dominar esta herramienta en un momento.", title: "Mini Tutorial" },
            { element: '.add-column-placeholder', msg: "Aquí puedes crear nuevas columnas.", title: "1. Organiza tus Fases" },
            { element: '.add-task-btn', msg: "En cada columna encontrarás un botón '+'.", title: "2. Crea tus Tareas" },
            { element: '#dashboardBtn', msg: "Toca la gráfica 📈 para ver tu progreso.", title: "3. Mira tus Estadísticas" },
            { element: '#backupBtn', msg: "Usa el botón de descarga 📥 para respaldar tus datos.", title: "4. Respalda tus Datos" },
            { element: null, msg: "¡Ya estás listo! Organiza tus proyectos. 🎉", title: "¡Fin del Tutorial!" }
        ];
        this.currentStep = 0;
    }
    init() {
        const startBtn = document.getElementById('startTourBtn');
        if (startBtn) startBtn.onclick = () => {
            document.getElementById('infoModalOverlay').style.display = 'none';
            this.start();
        };
    }
    start() { this.currentStep = 0; this.showStep(); }
    showStep() {
        const step = this.steps[this.currentStep];
        document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
        if (step.element) {
            const target = document.querySelector(step.element);
            if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); target.classList.add('tour-highlight'); }
        }
        const isLast = this.currentStep === this.steps.length - 1;
        ToastManager.showConfirm(`<strong>${step.title}</strong><br>${step.msg}`, () => {
            this.currentStep++;
            if (this.currentStep < this.steps.length) this.showStep(); else this.finish();
        }, isLast ? '¡Vamos!' : 'Siguiente');
    }
    finish() {
        document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
        ToastManager.showAlert('¡Tutorial completado!');
    }
}
