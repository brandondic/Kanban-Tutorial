export const STORAGE_KEY = 'kanban_data';
export const PRESENCE_KEY = 'kanban_presence';
export const THEME_KEY = 'kanban_theme';
export const IDENTITY_KEY = 'kanban_identity';
export const AUTH_MODE_KEY = 'kanban_auth_mode'; // 'guest' or 'google'
export const LS_LIMIT_BYTES = 5 * 1024 * 1024; // 5MB limit approximation

export const DEFAULT_DATA = {
    columns: [
        { id: 'todo', title: 'Por Hacer', tasks: [] },
        { id: 'in-progress', title: 'En Progreso', tasks: [] },
        { id: 'done', title: 'Completado', tasks: [] }
    ]
};

export class KanbanStorage {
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
                if (col.id === data.columns[data.columns.length - 1].id && !task.completedAt) {
                    task.completedAt = Date.now();
                }
            });
        });
    }

    static saveData(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.error("Error guardando en LocalStorage:", e);
        }
    }

    static getStoragePercentage() {
        let totalBytes = 0;
        try {
            for (let x in localStorage) {
                if (localStorage.hasOwnProperty(x)) {
                    totalBytes += (localStorage[x].length + x.length) * 2;
                }
            }
        } catch (e) { }
        return Math.min((totalBytes / LS_LIMIT_BYTES) * 100, 100);
    }

    static setCookie(name, value, days = 365) {
        try {
            const d = new Date();
            d.setTime(d.getTime() + (days * 24 * 60 * 60 * 1000));
            let expires = "expires=" + d.toUTCString();
            document.cookie = name + "=" + value + ";" + expires + ";path=/";
        } catch (e) {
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
        } catch (e) { }
        return null;
    }
}
