// Core Constants & Configuration
// ----------------------------------------------------------------------------

const STORAGE_KEY = 'kanban_data';
const PRESENCE_KEY = 'kanban_presence';
const THEME_KEY = 'kanban_theme';
const IDENTITY_KEY = 'kanban_identity';
const AUTH_MODE_KEY = 'kanban_auth_mode'; // 'guest' or 'google'
const LS_LIMIT_BYTES = 5 * 1024 * 1024; // 5MB limit approximation

const DEFAULT_DATA = {
    columns: [
        { id: 'todo', title: 'Por Hacer', tasks: [] },
        { id: 'in-progress', title: 'En Progreso', tasks: [] },
        { id: 'done', title: 'Completado', tasks: [] }
    ]
};


// ----------------------------------------------------------------------------
// LocalStorage & Cookie Management
// ----------------------------------------------------------------------------

class KanbanStorage {

    // --- Data Persistence ---
    static loadData() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                const data = JSON.parse(stored);
                if (data && data.columns) {
                    this.migrateData(data);
                    return data;
                }
                return DEFAULT_DATA;
            } catch (e) {
                console.error("Error parsing localstorage data");
                return DEFAULT_DATA;
            }
        }
        return DEFAULT_DATA;
    }

    static migrateData(data) {
        if (!data || !data.columns) return;
        data.columns.forEach(col => {
            if (!col.tasks) col.tasks = [];
            col.tasks.forEach(task => {
                if (!task.createdAt) task.createdAt = Date.now();
                // If it's in the last column and has no completedAt, set it
                if (col.id === data.columns[data.columns.length - 1].id && !task.completedAt) {
                    task.completedAt = Date.now();
                }
            });
        });
    }

    static saveData(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch(e) {
            console.error("Error guardando en LocalStorage:", e);
        }
    }

    // --- Capacity Meter ---
    static getStoragePercentage() {
        let totalBytes = 0;
        try {
            for (let x in localStorage) {
                if (localStorage.hasOwnProperty(x)) {
                    totalBytes += (localStorage[x].length + x.length) * 2;
                }
            }
        } catch(e) {}
        return Math.min((totalBytes / LS_LIMIT_BYTES) * 100, 100);
    }

    // --- Cookie Utilities ---
    static setCookie(name, value, days = 365) {
        try {
            const d = new Date();
            d.setTime(d.getTime() + (days * 24 * 60 * 60 * 1000));
            let expires = "expires=" + d.toUTCString();
            document.cookie = name + "=" + value + ";" + expires + ";path=/";
        } catch(e) {
            console.info("Cookies no disponibles en este entorno.");
        }
    }

    static getCookie(name) {
        try {
            let nameEQ = name + "=";
            let ca = document.cookie.split(';');
            for (let i = 0; i < ca.length; i++) {
                let c = ca[i];
                while (c.charAt(0) === ' ') c = c.substring(1, c.length);
                if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
            }
        } catch(e) {}
        return null;
    }
}



// ----------------------------------------------------------------------------
// Identity Management
// ----------------------------------------------------------------------------

class KanbanIdentity {

    static ANIMALS = ['Panda', 'Zorro', 'Tigre', 'Lobo', 'Oso', 'Koala', 'León', 'Búho', 'Gato', 'Zebra'];
    static COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];

    static initOrLoadIdentity() {
        let identity;
        
        try {
            // Priority 1: Cookies, Priority 2: LocalStorage
            const cookieIdentity = KanbanStorage.getCookie(IDENTITY_KEY);
            const lsIdentity = localStorage.getItem(IDENTITY_KEY);
            
            if (cookieIdentity) {
                identity = JSON.parse(cookieIdentity);
                // Restore to LS fallback
                if(!lsIdentity) localStorage.setItem(IDENTITY_KEY, cookieIdentity);
            } else if (lsIdentity) {
                identity = JSON.parse(lsIdentity);
                KanbanStorage.setCookie(IDENTITY_KEY, lsIdentity);
            }
        } catch (e) {
            console.warn("Error restoring identity:", e);
        }
        
        if (!identity) {
            identity = this.generateNewIdentity();
            const idStr = JSON.stringify(identity);
            KanbanStorage.setCookie(IDENTITY_KEY, idStr);
            localStorage.setItem(IDENTITY_KEY, idStr);
        }

        return identity;
    }

    static renderCurrentUser(identity) {
        const avatar = document.getElementById('userAvatar');
        const name = document.getElementById('userName');
        if (avatar) avatar.style.backgroundColor = identity.color;
        if (name) name.textContent = identity.name;
    }

    static renderGoogleUser(user) {
        const avatar = document.getElementById('userAvatar');
        const name = document.getElementById('userName');
        if (avatar) {
            avatar.style.backgroundColor = 'transparent';
            avatar.innerHTML = `<img src="${user.user_metadata.avatar_url}" style="width:100%; height:100%; border-radius:50%;" />`;
        }
        if (name) name.textContent = user.user_metadata.full_name || user.email;
    }

    static generateNewIdentity() {
        const animal = this.ANIMALS[Math.floor(Math.random() * this.ANIMALS.length)];
        const color = this.COLORS[Math.floor(Math.random() * this.COLORS.length)];
        return { name: `Anónimo ${animal}`, color };
    }

    static renderGoogleUser(user, welcomeText = '') {
        const currentUserEl = document.getElementById('currentUser');
        if (!currentUserEl) return;

        const avatarUrl = user.user_metadata?.avatar_url;
        const fullName = user.user_metadata?.full_name || user.email;

        currentUserEl.innerHTML = `
            <div class="user-identity">
                <img src="${avatarUrl}" alt="${fullName}" class="user-avatar">
                <span class="user-name" id="userName">${welcomeText || fullName}</span>
            </div>
        `;
    }

    static renderCurrentUser(identity) {
        const currentUserEl = document.getElementById('currentUser');
        if (currentUserEl) {
            // charAt(8) grabs the first letter of the animal assuming "Anónimo " prefix
            currentUserEl.innerHTML = `
                <div class="avatar" style="background-color: ${identity.color}" title="${identity.name}">
                    ${identity.name.charAt(8)}
                </div>
                <span class="current-user-name">Tú (${identity.name})</span>
            `;
        }
    }
}




// ----------------------------------------------------------------------------
// Custom UI Managers (Toasts / Prompts)
// ----------------------------------------------------------------------------

class ToastManager {
    static showPrompt(message, initialValue, onConfirm) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
                <div class="toast-message">${message}</div>
                <input type="text" id="toastInput" value="${initialValue}" style="width:100%; border:1px solid #4f46e5; border-radius:4px; padding:4px 8px; background:rgba(0,0,0,0.1); color:inherit;" autofocus>
                <div class="toast-actions" style="justify-content: flex-end; margin-top:4px;">
                    <button class="toast-btn cancel-btn">Cancelar</button>
                    <button class="toast-btn confirm-btn confirm">Aceptar</button>
                </div>
            </div>
        `;

        container.appendChild(toast);
        
        requestAnimationFrame(() => toast.classList.add('show'));

        const input = toast.querySelector('#toastInput');
        const cancelBtn = toast.querySelector('.cancel-btn');
        const confirmBtn = toast.querySelector('.confirm-btn');

        const close = () => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        };

        cancelBtn.onclick = close;
        confirmBtn.onclick = () => {
            onConfirm(input.value);
            close();
        };

        input.onkeydown = (e) => {
            if (e.key === 'Enter') confirmBtn.click();
            if (e.key === 'Escape') cancelBtn.click();
        };
        input.focus();
    }

    static showConfirm(message, onConfirm, confirmText = 'Aceptar') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <div class="toast-message" style="text-align: center;">${message}</div>
            <div class="toast-actions" style="justify-content: center; width: 100%;">
                <button class="toast-btn cancel-btn">Cerrar</button>
                <button class="toast-btn confirm-btn confirm">${confirmText}</button>
            </div>
        `;

        container.appendChild(toast);
        
        requestAnimationFrame(() => toast.classList.add('show'));

        const cancelBtn = toast.querySelector('.cancel-btn');
        const confirmBtn = toast.querySelector('.confirm-btn');

        const close = () => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        };

        cancelBtn.onclick = close;
        confirmBtn.onclick = () => {
            onConfirm();
            close();
        };
    }

    static showAlert(message) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
                <div class="toast-message">${message}</div>
                <div class="toast-actions" style="justify-content: flex-end; margin-top:4px;">
                    <button class="toast-btn confirm-btn confirm">Aceptar</button>
                </div>
            </div>
        `;

        container.appendChild(toast);
        
        requestAnimationFrame(() => toast.classList.add('show'));

        const confirmBtn = toast.querySelector('.confirm-btn');

        const close = () => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        };

        confirmBtn.onclick = close;
        // Auto-cerrar después de 3 segundos
        setTimeout(close, 3000);
    }
}

// ----------------------------------------------------------------------------
// Supabase & Authentication Managers
// ----------------------------------------------------------------------------

// ----------------------------------------------------------------------------
// Environment Isolation (Local vs Cloud)
// ----------------------------------------------------------------------------

/**
 * CONFIGURACIÓN DE SUPABASE:
 * - Si estás en LOCAL (doble clic al HTML): Se usará el modo Invitado automáticamente.
 * - Si estás en CLOUD (Netlify/Vite): Se usarán las variables de entorno si están presentes.
 * 
 * NOTA: Puedes pegar tus llaves aquí directamente para probarlas en local si lo deseas.
 */
const getSafeConfig = () => {
    const config = { url: '', key: '' };
    try {
        // Leemos del archivo 'config.js' (Pure Vanilla)
        if (typeof window !== 'undefined' && window.CONFIG) {
            config.url = window.CONFIG.SUPABASE_URL || '';
            config.key = window.CONFIG.SUPABASE_ANON_KEY || '';
        }
    } catch (e) {}

    return config;
};

const _CONF = getSafeConfig();
const SUPABASE_URL = _CONF.url;
const SUPABASE_ANON_KEY = _CONF.key;

class SupabaseService {
    static instance;

    constructor() {
        if (typeof supabase !== 'undefined' && SUPABASE_URL && SUPABASE_ANON_KEY) {
            try {
                this.client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
                    auth: {
                        flowType: 'pkce',
                        detectSessionInUrl: true,
                        autoRefreshToken: true,
                        persistSession: true
                    }
                });
            } catch (e) {
                console.warn("Supabase initialization failed:", e);
                this.client = null;
            }
        } else {
            this.client = null;
        }
    }

    static getInstance() {
        if (!SupabaseService.instance) {
            SupabaseService.instance = new SupabaseService();
        }
        return SupabaseService.instance;
    }

    async signInWithGoogle() {
        if (!this.client) return;
        
        // PKCE flow: Supabase redirigirá de vuelta con ?code= (sin tokens en la URL)
        const origin = window.location.origin;
        const isLocal = origin === 'null' || origin.startsWith('file');
        const redirectUrl = isLocal ? undefined : origin + '/';

        const { error } = await this.client.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: redirectUrl,
                queryParams: {
                    access_type: 'offline',
                    prompt: 'consent'
                }
            }
        });
        if (error) throw error;
    }

    async signOut() {
        if (!this.client) return;
        await this.client.auth.signOut();
        localStorage.removeItem(AUTH_MODE_KEY);
        window.location.reload();
    }

    async getUser() {
        if (!this.client) return null;
        try {
            const { data: { user } } = await this.client.auth.getUser();
            return user;
        } catch(e) {
            return null;
        }
    }

    async saveBoard(data) {
        const user = await this.getUser();
        if (!user || !this.client) return;

        const { error } = await this.client
            .from('boards')
            .upsert({ 
                user_id: user.id, 
                data: data,
                title: 'Kanban Tutorial - Mi Tablero'
            }, { onConflict: 'user_id' });

        if (error) console.error("Error saving to Supabase:", error);
    }

    async loadBoard() {
        const user = await this.getUser();
        if (!user || !this.client) return null;

        const { data, error } = await this.client
            .from('boards')
            .select('data')
            .eq('user_id', user.id)
            .maybeSingle();

        if (error) {
            console.error("Error loading from Supabase:", error);
            return null;
        }
        return data ? data.data : null;
    }
}

class AuthManager {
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
                        // Pequeño trigger para animar la entrada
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

        // --- 1. Asignar listeners inmediatos ---
        if (guestBtn) {
            guestBtn.onclick = () => {
                localStorage.setItem(AUTH_MODE_KEY, 'guest');
                showApp();
                
                // REACTIVIDAD INSTANTÁNEA: Actualizar UI cabecera y renderizar tablero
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
                        console.error('Error al iniciar sesión:', err);
                        ToastManager.showAlert('No se pudo redirigir a Google: ' + err.message);
                    }
                } else {
                    ToastManager.showAlert('Supabase no está configurado. Revisa tus variables.');
                }
            };
        }

        // --- 2. Proceder con la lógica asíncrona de sesión ---
        const savedMode = localStorage.getItem(AUTH_MODE_KEY);
        const sup = SupabaseService.getInstance();
        let user = null;

        if (sup.client) {
            // ─── PKCE: Detectar ?code= en la URL (flujo seguro) ───
            const urlParams = new URLSearchParams(window.location.search);
            const authCode = urlParams.get('code');

            if (authCode) {
                console.info('🔑 Código PKCE detectado, intercambiando por sesión...');
                try {
                    const { data, error } = await sup.client.auth.exchangeCodeForSession(authCode);
                    if (error) {
                        console.error('Error al intercambiar código PKCE:', error);
                    } else if (data.session) {
                        user = data.session.user;
                        console.info('✅ Sesión establecida para:', user.email);
                    }
                } catch (err) {
                    console.error('Excepción durante PKCE exchange:', err);
                }
                // Limpiar la URL (quitar ?code=...)
                window.history.replaceState(null, '', window.location.pathname);
            }

            // ─── FALLBACK: Detectar #access_token en la URL (flujo implícito legacy) ───
            if (!user) {
                const hashParams = new URLSearchParams(window.location.hash.substring(1));
                const hashAccessToken = hashParams.get('access_token');
                const hashRefreshToken = hashParams.get('refresh_token');

                if (hashAccessToken && hashRefreshToken) {
                    console.info('🔑 Tokens hash detectados (fallback), estableciendo sesión...');
                    try {
                        const { data, error } = await sup.client.auth.setSession({
                            access_token: hashAccessToken,
                            refresh_token: hashRefreshToken
                        });
                        if (error) {
                            console.error('Error al establecer sesión desde hash:', error);
                        } else if (data.session) {
                            user = data.session.user;
                            console.info('✅ Sesión establecida (hash) para:', user.email);
                        }
                    } catch (err) {
                        console.error('Excepción al parsear tokens del hash:', err);
                    }
                    window.history.replaceState(null, '', window.location.pathname);
                }
            }

            // Escuchar cambios FUTUROS de autenticación (logout, refresh, etc.)
            sup.client.auth.onAuthStateChange(async (event, session) => {
                console.info('Auth event:', event);
                if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session) {
                    localStorage.setItem(AUTH_MODE_KEY, 'google');
                    showApp();
                    AuthManager.updateHeaderUI(board, 'google', session.user);
                    
                    const cloudData = await sup.loadBoard();
                    if (cloudData) {
                        board.setData(cloudData);
                    } else if (event === 'SIGNED_IN') {
                        board.setData(JSON.parse(JSON.stringify(DEFAULT_DATA)));
                    }
                } else if (event === 'SIGNED_OUT') {
                    showLanding();
                }
            });

            // Si no obtuvimos user del hash/code, intentar recuperar sesión existente
            if (!user) {
                try {
                    const sessionRes = await sup.client.auth.getSession();
                    if (sessionRes.data && sessionRes.data.session) {
                        user = sessionRes.data.session.user;
                    }
                } catch (err) {
                    console.info('No hay sesión previa:', err);
                }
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

    /**
     * Actualiza la cabecera (Badges, Logout, Nombre) instantáneamente.
     */
    static updateHeaderUI(board, mode, user = null) {
        const envBadge = document.getElementById('envBadge');
        const storageLabel = document.querySelector('.storage-label');
        const logoutBtn = document.getElementById('logoutBtn');
        const nameEl = document.getElementById('userName');

        if (mode === 'google' && user) {
            // UI MODO CLOUD
            if (logoutBtn) logoutBtn.style.display = 'flex';
            document.getElementById('shareBtn').style.display = 'flex';
            document.getElementById('collaborationTools').style.display = 'flex';

            if (envBadge) {
                envBadge.textContent = '🌐 Cloud';
                envBadge.className = 'env-badge cloud';
                envBadge.style.display = 'inline-flex';
            }
            if (storageLabel) storageLabel.textContent = 'Sincronizado con Supabase';

            const fullName = user.user_metadata?.full_name || user.email || 'Usuario';
            KanbanIdentity.renderGoogleUser(user, `Bienvenido, ${fullName}`);

            if (logoutBtn) {
                logoutBtn.onclick = async () => {
                    const sup = SupabaseService.getInstance();
                    await sup.signOut();
                    localStorage.removeItem(AUTH_MODE_KEY);
                    window.location.reload();
                };
            }
        } else if (mode === 'guest') {
            // UI MODO LOCAL
            if (logoutBtn) logoutBtn.style.display = 'flex';
            document.getElementById('shareBtn').style.display = 'none';
            document.getElementById('collaborationTools').style.display = 'none';

            if (envBadge) {
                envBadge.textContent = '🛡️ Invitado';
                envBadge.className = 'env-badge local';
                envBadge.style.display = 'inline-flex';
            }
            
            if (AuthManager.isGuest()) {
                const storageLabel = document.querySelector('.storage-label');
                const nameEl = document.getElementById('userName');
                if (storageLabel) storageLabel.textContent = 'Modo Invitado';
                
                if (nameEl) nameEl.textContent = 'Bienvenido (Invitado)';
            }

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

class AnalyticsManager {
    burndownChart = null;
    leadTimeChart = null;

    constructor(data) {
        this.data = data;
    }

    init() {
        const dashBtn = document.getElementById('dashboardBtn');
        const closeBtn = document.getElementById('closeDashboardBtn');
        const overlay = document.getElementById('dashboardModalOverlay');

        if (dashBtn && overlay) {
            dashBtn.onclick = () => {
                overlay.style.display = 'flex';
                this.renderCharts();
            };
        }

        if (closeBtn && overlay) {
            closeBtn.onclick = () => overlay.style.display = 'none';
        }
    }

    renderCharts() {
        this.renderBurndown();
        this.renderLeadTime();
    }

    renderBurndown() {
        const canvas = document.getElementById('burndownChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (this.burndownChart) this.burndownChart.destroy();

        const labels = [];
        const actualData = [];
        const idealData = [];

        const now = new Date();
        const allTasks = [];
        this.data.columns.forEach(c => allTasks.push(...c.tasks));

        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            const dateStr = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
            labels.push(dateStr);

            const dayEnd = d.setHours(23, 59, 59, 999);
            const openTasks = allTasks.filter(t => t.createdAt <= dayEnd && (!t.completedAt || t.completedAt > dayEnd));
            actualData.push(openTasks.length);
        }

        const initialTotal = (actualData[0] !== undefined) ? actualData[0] : allTasks.length;
        for (let i = 0; i < 7; i++) {
            idealData.push(Math.max(0, initialTotal - (initialTotal / 6) * i));
        }

        this.burndownChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Tareas Pendientes',
                        data: actualData,
                        borderColor: '#6366f1',
                        backgroundColor: '#6366f122',
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'Línea Ideal',
                        data: idealData,
                        borderColor: '#94a3b8',
                        borderDash: [5, 5],
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#94a3b8', font: { family: 'Inter' } } }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                    x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
                }
            }
        });
    }

    renderLeadTime() {
        const canvas = document.getElementById('leadTimeChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (this.leadTimeChart) this.leadTimeChart.destroy();

        const completedTasks = [];
        this.data.columns.forEach(c => {
            c.tasks.forEach(t => {
                if (t.completedAt) completedTasks.push(t);
            });
        });

        const last7Days = [];
        const now = new Date();
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            last7Days.push(d.toDateString());
        }

        const dataPoints = last7Days.map(dayStr => {
            const tasksOnDay = completedTasks.filter(t => new Date(t.completedAt).toDateString() === dayStr);
            if (tasksOnDay.length === 0) return 0;
            const totalLeadTime = tasksOnDay.reduce((acc, t) => acc + (t.completedAt - t.createdAt), 0);
            return (totalLeadTime / tasksOnDay.length) / (1000 * 60 * 60 * 24);
        });

        this.leadTimeChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: last7Days.map(d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })),
                datasets: [{
                    label: 'Promedio Días',
                    data: dataPoints,
                    backgroundColor: '#10b981',
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#94a3b8', font: { family: 'Inter' } } }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                    x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
                }
            }
        });
    }
}

class InfoManager {
    static init() {
        const infoBtn = document.getElementById('infoBtn');
        const closeBtn = document.getElementById('closeInfoBtn');
        const overlay = document.getElementById('infoModalOverlay');

        if (infoBtn && overlay) {
            infoBtn.onclick = () => overlay.style.display = 'flex';
        }

        if (closeBtn && overlay) {
            closeBtn.onclick = () => overlay.style.display = 'none';
        }
    }
}

class BackupManager {
    constructor(board) {
        this.board = board;
    }

    init() {
        const backupBtn = document.getElementById('backupBtn');
        const closeBtn = document.getElementById('closeBackupBtn');
        const overlay = document.getElementById('backupModalOverlay');

        if (backupBtn && overlay) {
            backupBtn.onclick = () => overlay.style.display = 'flex';
        }

        if (closeBtn && overlay) {
            closeBtn.onclick = () => overlay.style.display = 'none';
        }

        // Action buttons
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
        link.download = `kanban_tutorial_backup_${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
    }

    async exportExcel() {
        if (typeof XLSX === 'undefined') {
            ToastManager.showAlert('Error: La librería de Excel no se ha cargado.');
            return;
        }

        const rows = [];
        this.board.data.columns.forEach(col => {
            col.tasks.forEach(task => {
                rows.push({
                    'Columna': col.title || col.id,
                    'Título': task.title,
                    'Descripción': task.description || '',
                    'Color': task.color || '',
                    'Fecha Creación': new Date(task.createdAt).toLocaleString(),
                    'Fecha Finalización': task.completedAt ? new Date(task.completedAt).toLocaleString() : ''
                });
            });
        });

        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Tareas");
        XLSX.writeFile(workbook, `kanban_tutorial_export_${new Date().toISOString().slice(0, 10)}.xlsx`);
    }

    importJSON(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                if (data && data.columns && Array.isArray(data.columns)) {
                    this.board.setData(data);
                    this.board.persist();
                    ToastManager.showAlert('¡Tablero importado con éxito!');
                    document.getElementById('backupModalOverlay').style.display = 'none';
                } else {
                    throw new Error('Formato JSON inválido');
                }
            } catch (err) {
                ToastManager.showAlert('Error al importar JSON: Formato no válido.');
            }
            e.target.value = ''; // Reset
        };
        reader.readAsText(file);
    }

    importExcel(e) {
        if (typeof XLSX === 'undefined') {
            ToastManager.showAlert('Error: La librería de Excel no se ha cargado.');
            return;
        }

        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(firstSheet);

                if (rows.length === 0) {
                    ToastManager.showAlert('El archivo Excel está vacío.');
                    return;
                }

                // Reconstruct Kanban Structure
                const newColumns = [];
                const colMap = {};

                rows.forEach(row => {
                    const colName = row['Columna'] || 'Sin Columna';
                    if (!colMap[colName]) {
                        colMap[colName] = {
                            id: 'col_' + Date.now() + Math.random().toString(36).substr(2, 5),
                            title: colName,
                            tasks: []
                        };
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

                if (newColumns.length > 0) {
                    this.board.setData({ columns: newColumns });
                    this.board.persist();
                    ToastManager.showAlert('¡Tablero importado desde Excel con éxito!');
                    document.getElementById('backupModalOverlay').style.display = 'none';
                }
            } catch (err) {
                console.error(err);
                ToastManager.showAlert('Error al importar Excel.');
            }
            e.target.value = ''; // Reset
        };
        reader.readAsArrayBuffer(file);
    }
}

class TourManager {
    constructor(board) {
        this.board = board;
        this.steps = [
            {
                element: null,
                msg: "¡Bienvenido a Kanban Tutorial! 🎓 Aprenderás a dominar esta herramienta en un momento.",
                title: "Mini Tutorial"
            },
            {
                element: '.add-column-placeholder',
                msg: "Aquí puedes crear nuevas columnas. Define tus fases, como 'Pendiente', 'Haciendo' o 'Revisión'.",
                title: "1. Organiza tus Fases"
            },
            {
                element: '.add-task-btn', 
                msg: "En cada columna encontrarás un botón '+'. Sirve para añadir tareas con colores y descripciones personalizadas.",
                title: "2. Crea tus Tareas"
            },
            {
                element: '#dashboardBtn',
                msg: "Toca el icono de la gráfica 📈 para ver tu progreso. ¡Analiza cuánto tiempo tardas en completar cada tarea!",
                title: "3. Mira tus Estadísticas"
            },
            {
                element: '#backupBtn',
                msg: "Recuerda usar el botón de descarga 📥 para guardar tus tableros en Excel o JSON. ¡Tus datos siempre contigo!",
                title: "4. Respalda tus Datos"
            },
            {
                element: null,
                msg: "¡Ya estás listo! Organiza tus proyectos y colabora en tiempo real con tu cuenta de Google. 🎉",
                title: "¡Fin del Tutorial!"
            }
        ];
        this.currentStep = 0;
    }

    init() {
        const startBtn = document.getElementById('startTourBtn');
        if (startBtn) {
            startBtn.onclick = () => {
                InfoManager.init(); // Close modal via InfoManager is tricky, let's do it directly
                document.getElementById('infoModalOverlay').style.display = 'none';
                this.start();
            };
        }
    }

    start() {
        this.currentStep = 0;
        this.showStep();
    }

    showStep() {
        const step = this.steps[this.currentStep];
        
        // Remove previous highlights
        document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));

        let target = null;
        if (step.element) {
            target = document.querySelector(step.element);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                target.classList.add('tour-highlight');
            }
        }

        const isLast = this.currentStep === this.steps.length - 1;

        ToastManager.showConfirm(
            `<strong>${step.title}</strong><br>${step.msg}`,
            () => {
                this.currentStep++;
                if (this.currentStep < this.steps.length) {
                    this.showStep();
                } else {
                    this.finish();
                }
            },
            isLast ? '¡Vamos!' : 'Siguiente'
        );
    }

    finish() {
        document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
        ToastManager.showAlert('¡Tutorial completado! Que tengas un gran flujo de trabajo.');
    }
}


// ----------------------------------------------------------------------------
// Main Kanban Board App
// ----------------------------------------------------------------------------


class KanbanBoard {
    currentDraggedTaskId = null;
    currentDraggedFromColId = null;
    currentColForNewTask = null;
    currentTheme = 'light';

    constructor() {
        this.tabId = 'tab_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        this.loadTheme();
        
        // Initial load from local (fallback)
        this.data = KanbanStorage.loadData();
        this.userIdentity = KanbanIdentity.initOrLoadIdentity();
        KanbanIdentity.renderCurrentUser(this.userIdentity);
        
        this.renderBoard();
        this.updateStorageMeter();
        this.setupModal();
        this.setupTaskDetailModal();
        this.setupThemeToggle();
        this.setupSearch();
        
        this.setupRealtimeSync();
        this.startPresenceHeartbeat();

        // Managers
        new AnalyticsManager(this.data).init();
        InfoManager.init();
        new BackupManager(this).init();
        new TourManager(this).init();

        // New Auth Logic
        AuthManager.init(this);
    }

    setData(newData) {
        this.data = newData;
        this.renderBoard();
        this.updateStorageMeter();
    }

    async persist() {
        if (AuthManager.isGuest()) {
            // SOLO GUARDAR EN LOCAL STORAGE SI ES INVITADO
            KanbanStorage.saveData(this.data);
        } else {
            // SOLO GUARDAR EN LA NUBE SI ES USUARIO GOOGLE
            const sup = SupabaseService.getInstance();
            if (sup.client) {
                await sup.saveBoard(this.data);
            }
        }
    }

    // --- Theme ---
    loadTheme() {
        const savedTheme = KanbanStorage.getCookie(THEME_KEY) || localStorage.getItem(THEME_KEY) || 'light';
        if (savedTheme === 'light') {
            this.currentTheme = 'light';
            document.body.classList.add('light-mode');
        } else {
            this.currentTheme = 'dark';
            document.body.classList.remove('light-mode');
        }
    }

    setupThemeToggle() {
        const btn = document.getElementById('themeToggleBtn');
        const sun = document.getElementById('themeIconSun');
        const moon = document.getElementById('themeIconMoon');

        if (sun && moon) {
            sun.style.display = this.currentTheme === 'light' ? 'block' : 'none';
            moon.style.display = this.currentTheme === 'light' ? 'none' : 'block';
        }

        if (btn) {
            btn.onclick = () => {
                const isLight = document.body.classList.toggle('light-mode');
                this.currentTheme = isLight ? 'light' : 'dark';
                
                KanbanStorage.setCookie(THEME_KEY, this.currentTheme);
                localStorage.setItem(THEME_KEY, this.currentTheme);

                if (sun && moon) {
                    sun.style.display = isLight ? 'block' : 'none';
                    moon.style.display = isLight ? 'none' : 'block';
                }
            };
        }
    }

    setupSearch() {
        const searchInput = document.getElementById('taskSearchInput');
        if (!searchInput) return;

        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const allTasks = document.querySelectorAll('.task-card');
            
            allTasks.forEach(taskEl => {
                const title = taskEl.querySelector('.task-title')?.textContent.toLowerCase() || '';
                const desc = taskEl.querySelector('.task-desc')?.textContent.toLowerCase() || '';
                
                if (title.includes(term) || desc.includes(term)) {
                    taskEl.style.display = 'block';
                } else {
                    taskEl.style.display = 'none';
                }
            });
        });
    }

    // --- Real-Time Sync & Presence ---
    setupRealtimeSync() {
        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY) {
                this.data = KanbanStorage.loadData();
                this.renderBoard();
                this.updateStorageMeter();
            } else if (e.key === PRESENCE_KEY) {
                this.renderPresence();
            }
        });
    }

    startPresenceHeartbeat() {
        this.pingPresence();
        this.renderPresence();

        setInterval(() => this.pingPresence(), 2000);
        setInterval(() => this.renderPresence(), 3000);

        window.addEventListener('beforeunload', () => this.removePresence());
    }

    pingPresence() {
        const presenceStr = localStorage.getItem(PRESENCE_KEY);
        let presenceObj = presenceStr ? JSON.parse(presenceStr) : {};
        
        presenceObj[this.tabId] = {
            identity: this.userIdentity,
            lastSeen: Date.now()
        };

        localStorage.setItem(PRESENCE_KEY, JSON.stringify(presenceObj));
    }

    removePresence() {
        const presenceStr = localStorage.getItem(PRESENCE_KEY);
        if (presenceStr) {
            let presenceObj = JSON.parse(presenceStr);
            delete presenceObj[this.tabId];
            localStorage.setItem(PRESENCE_KEY, JSON.stringify(presenceObj));
        }
    }

    renderPresence() {
        const avatarsGroupEl = document.getElementById('avatarsGroup');
        if (!avatarsGroupEl) return;

        const presenceStr = localStorage.getItem(PRESENCE_KEY);
        if (!presenceStr) {
            avatarsGroupEl.innerHTML = '';
            return;
        }

        let presenceObj = JSON.parse(presenceStr);
        const now = Date.now();
        let changed = false;

        for (const tid in presenceObj) {
            if (now - presenceObj[tid].lastSeen > 6000) {
                delete presenceObj[tid];
                changed = true;
            }
        }

        if (changed) {
            localStorage.setItem(PRESENCE_KEY, JSON.stringify(presenceObj));
        }

        const uniqueOthers = new Map();
        for (const tid in presenceObj) {
            if (tid !== this.tabId) {
                const iden = presenceObj[tid].identity;
                if (iden.name !== this.userIdentity.name) {
                    uniqueOthers.set(iden.name, iden);
                }
            }
        }

        let html = '';
        let zIndex = uniqueOthers.size + 1;
        
        uniqueOthers.forEach((iden) => {
            html += `<div class="avatar" style="background-color: ${iden.color}; z-index: ${zIndex}" title="${iden.name}">${iden.name.charAt(8)}</div>`;
            zIndex--;
        });

        avatarsGroupEl.innerHTML = html;
    }

    updateStorageMeter() {
        if (!AuthManager.isGuest()) return;
        const percentage = KanbanStorage.getStoragePercentage();
        const valueEl = document.getElementById('storageValue');
        
        if (valueEl) {
            valueEl.textContent = `${percentage.toFixed(2)}%`;
        }
    }

    // --- Rendering ---
    renderBoard() {
        const boardEl = document.getElementById('board');
        if (!boardEl) return;
        boardEl.innerHTML = '';

        this.data.columns.forEach(col => {
            const colEl = document.createElement('div');
            colEl.className = 'column';
            colEl.dataset.colId = col.id;

            const headerEl = document.createElement('div');
            headerEl.className = 'column-header';
            headerEl.innerHTML = `
                <div class="column-title">
                    <span class="editable-title" style="${!col.title ? 'opacity: 0.5; font-style: italic;' : ''}" title="Clic para editar">${col.title ? this.escapeHtml(col.title) : 'escriba aqui'}</span>
                    <span class="column-count">${col.tasks.length}</span>
                </div>
                <div class="column-header-actions">
                    <button class="col-btn add-task-btn" title="Añadir Tarea">+</button>
                    ${col.tasks.length === 0 ? `<button class="col-btn delete-col-btn" title="Eliminar columna vacía">🗑️</button>` : ''}
                </div>
            `;
            
            // Edit title logic
            const titleSpan = headerEl.querySelector('.editable-title');
            titleSpan.onclick = () => this.editColumnTitle(col.id, titleSpan);

            // Delete empty column logic
            if (col.tasks.length === 0) {
                const deleteBtn = headerEl.querySelector('.delete-col-btn');
                deleteBtn.onclick = () => this.deleteColumn(col.id);
            }

            const btn = headerEl.querySelector('.add-task-btn');
            btn.onclick = () => this.openModal(col.id);

            const listEl = document.createElement('div');
            listEl.className = 'task-list';
            listEl.dataset.colId = col.id;

            col.tasks.forEach(task => {
                const taskEl = this.createTaskElement(task, col.id);
                listEl.appendChild(taskEl);
            });

            listEl.addEventListener('dragover', this.handleDragOver.bind(this));
            listEl.addEventListener('dragenter', this.handleDragEnter.bind(this));
            listEl.addEventListener('dragleave', this.handleDragLeave.bind(this));
            listEl.addEventListener('drop', this.handleDrop.bind(this));

            colEl.appendChild(headerEl);
            colEl.appendChild(listEl);
            boardEl.appendChild(colEl);
        });

        // Add Column Placeholder
        const addColEl = document.createElement('div');
        addColEl.className = 'add-column-placeholder';
        addColEl.innerHTML = '<span>+ Añadir Columna</span>';
        addColEl.onclick = () => this.addNewColumn();
        boardEl.appendChild(addColEl);
    }

    addNewColumn() {
        const newColId = 'col_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 5);
        this.data.columns.push({
            id: newColId,
            title: '',
            tasks: []
        });
        KanbanStorage.saveData(this.data);
        this.persist();
        this.renderBoard();

        const newColEl = document.querySelector(`.column[data-col-id="${newColId}"]`);
        if (newColEl) {
            const titleSpan = newColEl.querySelector('.editable-title');
            if (titleSpan) {
                this.editColumnTitle(newColId, titleSpan);
            }
        }
    }

    editColumnTitle(colId, spanEl) {
        const colIndex = this.data.columns.findIndex(c => c.id === colId);
        if (colIndex === -1) return;

        const currentTitle = this.data.columns[colIndex].title;
        const inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.className = 'edit-title-input';
        inputEl.placeholder = 'escriba aqui';
        inputEl.value = currentTitle;

        spanEl.replaceWith(inputEl);
        inputEl.focus();

        const saveTitle = () => {
            const newTitle = inputEl.value.trim();
            if (newTitle !== currentTitle) {
                this.data.columns[colIndex].title = newTitle;
                KanbanStorage.saveData(this.data);
            }
            this.renderBoard(); // Re-render to restore span regardless of save
        };

        // Save on Enter or click outside
        inputEl.onblur = saveTitle;
        inputEl.onkeydown = (e) => {
            if (e.key === 'Enter') {
                inputEl.blur(); // Triggers onblur
            } else if (e.key === 'Escape') {
                inputEl.value = currentTitle; // Restore old value so onblur doesn't save change
                inputEl.blur();
            }
        };
    }

    deleteColumn(colId) {
        ToastManager.showConfirm('¿Estás seguro de que quieres eliminar esta columna vacía?', () => {
            this.data.columns = this.data.columns.filter(c => c.id !== colId);
            this.persist();
            this.renderBoard();
        });
    }

    createTaskElement(task, colId) {
        const el = document.createElement('div');
        el.className = 'task-card';
        if (task.color) {
            el.style.borderLeft = `4px solid ${task.color}`;
            // Optional: subtle background tint
            el.style.backgroundColor = `${task.color}15`; 
        }
        el.draggable = true;
        el.dataset.taskId = task.id;
        el.dataset.colId = colId;

        el.innerHTML = `
            <div class="task-title">${this.escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-desc">${this.escapeHtml(task.description)}</div>` : ''}
            <div class="task-actions">
                <button class="delete-task" title="Eliminar">&times;</button>
            </div>
        `;

        const delBtn = el.querySelector('.delete-task');
        delBtn.onclick = (e) => {
            e.stopPropagation();
            this.deleteTask(colId, task.id);
        };

        el.addEventListener('dragstart', this.handleDragStart.bind(this));
        el.addEventListener('dragend', this.handleDragEnd.bind(this));
        el.addEventListener('dblclick', () => this.openTaskDetailModal(colId, task.id));

        return el;
    }

    // --- Modal ---
    setupModal() {
        const cancelBtn = document.getElementById('cancelTaskBtn');
        const saveBtn = document.getElementById('saveTaskBtn');
        
        // Add color picker to modal
        const modal = document.querySelector('#taskModalToggle .modal');
        if (modal && !document.getElementById('newTaskColorPicker')) {
            const pickerCont = document.createElement('div');
            pickerCont.id = 'newTaskColorPicker';
            pickerCont.className = 'color-picker-container';
            pickerCont.innerHTML = '<label class="detail-label" style="width:100%">Color de la tarjeta</label>';
            
            const colors = ['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', 'transparent'];
            colors.forEach(c => {
                const opt = document.createElement('div');
                opt.className = 'color-option' + (c === 'transparent' ? ' active' : '');
                opt.style.backgroundColor = c === 'transparent' ? 'rgba(255,255,255,0.1)' : c;
                opt.dataset.color = c;
                opt.onclick = () => {
                    pickerCont.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
                    opt.classList.add('active');
                };
                pickerCont.appendChild(opt);
            });
            modal.insertBefore(pickerCont, modal.querySelector('.modal-actions'));
        }

        if (cancelBtn) cancelBtn.onclick = () => this.closeModal();
        if (saveBtn) saveBtn.onclick = () => this.saveNewTask();
    }

    openModal(colId) {
        this.currentColForNewTask = colId;
        const modal = document.getElementById('taskModalToggle');
        const titleInput = document.getElementById('taskTitle');
        const descInput = document.getElementById('taskDesc');
        
        if (modal) modal.style.display = 'flex';
        if (titleInput) {
            titleInput.value = '';
            titleInput.focus();
        }
        if (descInput) descInput.value = '';
    }

    closeModal() {
        this.currentColForNewTask = null;
        const modal = document.getElementById('taskModalToggle');
        if (modal) modal.style.display = 'none';
    }

    saveNewTask() {
        if (!this.currentColForNewTask) return;

        const titleInput = document.getElementById('taskTitle');
        const descInput = document.getElementById('taskDesc');

        const title = titleInput?.value.trim() || '';
        const desc = descInput?.value.trim() || '';

        if (!title) {
            ToastManager.showAlert('El título es obligatorio');
            return;
        }

        const colIndex = this.data.columns.findIndex(c => c.id === this.currentColForNewTask);
        if (colIndex !== -1) {
            const colorOpt = document.querySelector('#newTaskColorPicker .color-option.active');
            const color = colorOpt?.dataset.color || 'transparent';

            this.data.columns[colIndex].tasks.push({
                id: 'task_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
                title,
                description: desc,
                color: color === 'transparent' ? undefined : color,
                createdAt: Date.now()
            });
            this.persist();
            this.renderBoard();
            this.closeModal();
            this.updateStorageMeter();
        }
    }

    deleteTask(colId, taskId) {
        ToastManager.showConfirm('¿Estás seguro de que quieres eliminar esta tarea?', () => {
            const colIndex = this.data.columns.findIndex(c => c.id === colId);
            if (colIndex !== -1) {
                this.data.columns[colIndex].tasks = this.data.columns[colIndex].tasks.filter(t => t.id !== taskId);
                this.persist();
                this.renderBoard();
                this.updateStorageMeter();
            }
        });
    }

    // --- Task Detail Modal (Trello Style) ---
    currentDetailTaskId = null;
    currentDetailColId = null;

    setupTaskDetailModal() {
        const closeBtn = document.getElementById('closeDetailBtn');
        const saveBtn = document.getElementById('saveDetailBtn');
        const fileInput = document.getElementById('taskAttachmentInput');
        
        if (closeBtn) closeBtn.onclick = () => this.closeTaskDetailModal();
        if (saveBtn) saveBtn.onclick = () => this.saveTaskDetails();
        if (fileInput) fileInput.addEventListener('change', this.handleFileUpload.bind(this));
        
        // Add color picker to detail modal
        const detailSide = document.querySelector('.detail-side-col');
        if (detailSide && !document.getElementById('detailTaskColorPicker')) {
            const pickerCont = document.createElement('div');
            pickerCont.id = 'detailTaskColorPicker';
            pickerCont.className = 'color-picker-container';
            pickerCont.style.marginTop = '1rem';
            pickerCont.innerHTML = '<label class="detail-label" style="width:100%">Color Tarjeta</label>';
            
            const colors = ['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', 'transparent'];
            colors.forEach(c => {
                const opt = document.createElement('div');
                opt.className = 'color-option';
                opt.style.backgroundColor = c === 'transparent' ? 'rgba(255,255,255,0.1)' : c;
                opt.dataset.color = c;
                opt.onclick = () => {
                    pickerCont.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
                    opt.classList.add('active');
                };
                pickerCont.appendChild(opt);
            });
            detailSide.appendChild(pickerCont);
        }

        this.setupRichTextEditor();
    }

    setupRichTextEditor() {
        const formatBtns = document.querySelectorAll('.format-btn');
        formatBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault(); // Prevents losing focus on the editor
                const command = btn.dataset.command;
                if (!command) return;
                
                if (command === 'createLink') {
                    const url = prompt('Introduce el enlace (Ej. https://...):');
                    if (url) document.execCommand(command, false, url);
                } else {
                    document.execCommand(command, false, undefined);
                }
                
                // Update active state visual
                this.updateFormatButtonsState();
            });
        });

        const editor = document.getElementById('detailTaskDescEditor');
        if (editor) {
            editor.addEventListener('keyup', () => this.updateFormatButtonsState());
            editor.addEventListener('mouseup', () => this.updateFormatButtonsState());
        }

        // Send button in the editor footer
        const sendBtn = document.querySelector('.editor-send-btn');
        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.saveTaskDetails());
        }
    }

    updateFormatButtonsState() {
        const formatBtns = document.querySelectorAll('.format-btn');
        formatBtns.forEach(btn => {
            const command = btn.dataset.command;
            if (command && document.queryCommandState(command)) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    openTaskDetailModal(colId, taskId) {
        this.currentDetailColId = colId;
        this.currentDetailTaskId = taskId;

        const col = this.data.columns.find(c => c.id === colId);
        if (!col) return;
        
        const task = col.tasks.find(t => t.id === taskId);
        if (!task) return;

        const modal = document.getElementById('taskDetailModalOverlay');
        const titleInput = document.getElementById('detailTaskTitle');
        const descEditor = document.getElementById('detailTaskDescEditor');
        
        if (modal) modal.style.display = 'flex';
        if (titleInput) titleInput.value = task.title;
        if (descEditor) descEditor.innerHTML = task.description || '';

        // Reset and set active color
        const picker = document.getElementById('detailTaskColorPicker');
        if (picker) {
            picker.querySelectorAll('.color-option').forEach(o => {
                o.classList.remove('active');
                if (o.dataset.color === (task.color || 'transparent')) {
                    o.classList.add('active');
                }
            });
        }

        this.renderAttachments(task.attachments || []);
    }

    closeTaskDetailModal() {
        this.currentDetailTaskId = null;
        this.currentDetailColId = null;
        const modal = document.getElementById('taskDetailModalOverlay');
        if (modal) modal.style.display = 'none';
    }

    saveTaskDetails() {
        if (!this.currentDetailColId || !this.currentDetailTaskId) return;

        const titleInput = document.getElementById('detailTaskTitle');
        const descEditor = document.getElementById('detailTaskDescEditor');

        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        if (colIndex !== -1) {
            const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
            if (taskIndex !== -1) {
                const title = titleInput.value.trim();
                if (!title) {
                    ToastManager.showAlert('El título no puede estar vacío');
                    return;
                }
                
                const colorOpt = document.querySelector('#detailTaskColorPicker .color-option.active');
                const color = colorOpt?.dataset.color || 'transparent';

                this.data.columns[colIndex].tasks[taskIndex].title = title;
                this.data.columns[colIndex].tasks[taskIndex].description = descEditor.innerHTML.trim();
                this.data.columns[colIndex].tasks[taskIndex].color = color === 'transparent' ? undefined : color;
                
                this.persist();
                this.renderBoard();
                this.closeTaskDetailModal();
                this.updateStorageMeter();
            }
        }
    }

    handleFileUpload(e) {
        const input = e.target;
        if (!input.files || input.files.length === 0) return;
        if (!this.currentDetailColId || !this.currentDetailTaskId) return;

        const file = input.files[0];
        
        // Comprobar porcentaje de almacenamiento primero antes de la carga pesada
        const currentStorage = KanbanStorage.getStoragePercentage();
        if (currentStorage >= 95) {
            ToastManager.showAlert('Almacenamiento casi lleno (>95%). Por favor, elimina otras tareas o archivos antes de subir más.');
            input.value = '';
            return;
        }

        // Limite estricto de 500KB por archivo
        const maxSize = 500 * 1024; 
        if (file.size > maxSize) {
            ToastManager.showAlert('El archivo es demasiado grande. El límite es 500KB.');
            input.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result;
            
            const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
            if (colIndex !== -1) {
                const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
                if (taskIndex !== -1) {
                    const task = this.data.columns[colIndex].tasks[taskIndex];
                    if (!task.attachments) task.attachments = [];
                    
                    task.attachments.push({
                        id: 'att_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                        name: file.name,
                        type: file.type,
                        dataUrl: dataUrl
                    });

                    // Intentar guardar para verificar si no superamos la cuota global
                    try {
                        this.persist();
                        this.renderAttachments(task.attachments);
                        this.renderBoard();
                        this.updateStorageMeter();
                    } catch (err) {
                        ToastManager.showAlert('Almacenamiento lleno. Por favor, elimina otras tareas o archivos.');
                        task.attachments.pop(); // Revertir en memoria
                    }
                }
            }
            input.value = ''; // Reset input
        };
        reader.readAsDataURL(file);
    }

    renderAttachments(attachments) {
        const container = document.getElementById('detailAttachmentsList');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (attachments.length === 0) {
            container.innerHTML = '<span style="color:var(--text-secondary); font-size:0.85rem;">No hay archivos adjuntos.</span>';
            return;
        }

        attachments.forEach(att => {
            const isImage = att.type.startsWith('image/');
            const el = document.createElement('div');
            el.className = 'attachment-item';
            
            const previewHtml = isImage 
                ? `<img src="${att.dataUrl}" class="att-preview-img" alt="${this.escapeHtml(att.name)}">`
                : `<div class="att-preview-doc">📄</div>`;

            el.innerHTML = `
                <a href="${att.dataUrl}" download="${this.escapeHtml(att.name)}" class="att-link" target="_blank" title="Haz clic para descargar o ver">
                    ${previewHtml}
                    <span class="att-name">${this.escapeHtml(att.name)}</span>
                </a>
                <button class="delete-att-btn" title="Eliminar adjunto">&times;</button>
            `;

            const delBtn = el.querySelector('.delete-att-btn');
            delBtn.onclick = (e) => {
                e.stopPropagation();
                ToastManager.showConfirm('¿Eliminar este archivo?', () => {
                    this.deleteAttachment(att.id);
                });
            };

            container.appendChild(el);
        });
    }

    deleteAttachment(attId) {
        if (!this.currentDetailColId || !this.currentDetailTaskId) return;

        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        if (colIndex !== -1) {
            const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
            if (taskIndex !== -1) {
                const task = this.data.columns[colIndex].tasks[taskIndex];
                if (task.attachments) {
                    task.attachments = task.attachments.filter(a => a.id !== attId);
                    this.persist();
                    this.renderAttachments(task.attachments);
                    this.updateStorageMeter();
                }
            }
        }
    }

    // --- Drag and Drop ---
    handleDragStart(e) {
        const target = e.target;
        this.currentDraggedTaskId = target.dataset.taskId || null;
        this.currentDraggedFromColId = target.dataset.colId || null;
        
        target.classList.add('dragging');
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', this.currentDraggedTaskId || '');
        }
    }

    handleDragEnd(e) {
        const target = e.target;
        target.classList.remove('dragging');
        this.currentDraggedTaskId = null;
        this.currentDraggedFromColId = null;

        document.querySelectorAll('.column').forEach(c => c.classList.remove('drag-over'));
    }

    handleDragOver(e) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    }

    handleDragEnter(e) {
        e.preventDefault();
        const list = e.currentTarget;
        const col = list.closest('.column');
        if (col) col.classList.add('drag-over');
    }

    handleDragLeave(e) {
        const list = e.currentTarget;
        const col = list.closest('.column');
        if (col) col.classList.remove('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        const list = e.currentTarget;
        const col = list.closest('.column');
        if (col) col.classList.remove('drag-over');

        const toColId = list.dataset.colId;
        if (!toColId || !this.currentDraggedTaskId || !this.currentDraggedFromColId) return;

        if (toColId === this.currentDraggedFromColId) return; // Dropped in same column

        const fromColIndex = this.data.columns.findIndex(c => c.id === this.currentDraggedFromColId);
        const toColIndex = this.data.columns.findIndex(c => c.id === toColId);

        if (fromColIndex !== -1 && toColIndex !== -1) {
            const taskIndex = this.data.columns[fromColIndex].tasks.findIndex(t => t.id === this.currentDraggedTaskId);
            if (taskIndex !== -1) {
                const [task] = this.data.columns[fromColIndex].tasks.splice(taskIndex, 1);
                
                // If moved to "Done" (last column), set completedAt
                if (toColIndex === this.data.columns.length - 1) {
                    task.completedAt = Date.now();
                } else {
                    task.completedAt = undefined;
                }

                this.data.columns[toColIndex].tasks.push(task);
                
                this.persist();
                this.renderBoard();
                this.updateStorageMeter();
            }
        }
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}


// Initialize when DOM is parsed
document.addEventListener('DOMContentLoaded', () => {
    new KanbanBoard();
    
    // --- Scroll Reveal Animation ---
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    });

    reveals.forEach(el => observer.observe(el));
});
// --- Cookie Consent Logic ---
document.addEventListener('DOMContentLoaded', () => {
    const cookieBanner = document.getElementById('cookieBanner');
    const acceptCookiesBtn = document.getElementById('acceptCookiesBtn');

    if (cookieBanner && acceptCookiesBtn) {
        const hasAccepted = localStorage.getItem('kanban_cookies_accepted');
        if (!hasAccepted) {
            cookieBanner.style.display = 'flex';
        }

        acceptCookiesBtn.addEventListener('click', () => {
            localStorage.setItem('kanban_cookies_accepted', 'true');
            cookieBanner.style.display = 'none';
        });
    }
});