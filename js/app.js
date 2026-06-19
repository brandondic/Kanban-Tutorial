import { KanbanBoard } from './board.js';
import { AuthManager } from './managers.js';
import { KanbanIdentity } from './identity.js';

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Inicializar el tablero
    const board = new KanbanBoard();

    // 2. Configurar la identidad del usuario
    board.userIdentity = KanbanIdentity.initOrLoadIdentity();
    KanbanIdentity.renderCurrentUser(board.userIdentity);

    // 3. Iniciar el gestor de autenticación y flujo de sesión
    await AuthManager.init(board);

    // 4. Animaciones de Scroll (Landing Page)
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

    // 5. Consentimiento de Cookies
    const cookieBanner = document.getElementById('cookieBanner');
    const acceptCookiesBtn = document.getElementById('acceptCookiesBtn');
    if (cookieBanner && acceptCookiesBtn) {
        if (!localStorage.getItem('kanban_cookies_accepted')) {
            cookieBanner.style.display = 'flex';
        }
        acceptCookiesBtn.addEventListener('click', () => {
            localStorage.setItem('kanban_cookies_accepted', 'true');
            cookieBanner.style.display = 'none';
        });
    }

    // 6. Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
        // Don't trigger shortcuts if user is typing in an input
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

        if (e.key.toLowerCase() === 'n') {
            // Open modal for first column
            const firstCol = document.querySelector('.column');
            if (firstCol) {
                board.openModal(firstCol.dataset.colId);
            }
        }

        if (e.key === 'Escape') {
            // Close all open modals
            document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
            document.getElementById('filterPopover')?.classList.remove('show');
        }

        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            board.persist();
            ToastManager.showAlert('Guardado manualmente con éxito');
        }
    });
});
