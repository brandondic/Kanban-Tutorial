import { KanbanStorage, IDENTITY_KEY } from './storage.js';

export class KanbanIdentity {
    static ANIMALS = ['Panda', 'Zorro', 'Tigre', 'Lobo', 'Oso', 'Koala', 'León', 'Búho', 'Gato', 'Zebra'];
    static COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];

    static initOrLoadIdentity() {
        let identity;

        try {
            const cookieIdentity = KanbanStorage.getCookie(IDENTITY_KEY);
            const lsIdentity = localStorage.getItem(IDENTITY_KEY);

            if (cookieIdentity) {
                identity = JSON.parse(cookieIdentity);
                if (!lsIdentity) localStorage.setItem(IDENTITY_KEY, cookieIdentity);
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

    static generateNewIdentity() {
        const animal = this.ANIMALS[Math.floor(Math.random() * this.ANIMALS.length)];
        const color = this.COLORS[Math.floor(Math.random() * this.COLORS.length)];
        return { name: `Anónimo ${animal}`, color };
    }

    static renderCurrentUser(identity) {
        const currentUserEl = document.getElementById('currentUser');
        if (currentUserEl) {
            currentUserEl.innerHTML = `
                <div class="avatar" style="background-color: ${identity.color}" title="${identity.name}">
                    ${identity.name.charAt(8)}
                </div>
                <span class="current-user-name">Tú (${identity.name})</span>
            `;
        }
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
}
