import { KanbanBoard } from './board.js';
import { AuthManager } from './managers.js';
import { KanbanIdentity } from './identity.js';
import { ToastManager } from './ui.js';

let board; // Variable global para que los atajos de teclado tengan acceso

document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 Iniciando Kanban Tutorial...');
        
        // 1. Inicializar el tablero
        board = new KanbanBoard();

        // 2. Configurar la identidad del usuario
        board.userIdentity = KanbanIdentity.initOrLoadIdentity();
        KanbanIdentity.renderCurrentUser(board.userIdentity);

        // 3. Iniciar el gestor de autenticación y flujo de sesión
        await AuthManager.init(board);

        console.log('✅ Aplicación cargada correctamente');
    } catch (error) {
        console.error('❌ ERROR CRÍTICO DURANTE EL INICIO:', error);
        // Intentamos mostrar el error en la pantalla para que el usuario lo vea
        const errorDiv = document.createElement('div');
        errorDiv.style = 'position:fixed; top:0; left:0; width:100%; background:red; color:white; z-index:9999; padding:10px; text-align:center; font-weight:bold;';
        errorDiv.textContent = 'Error crítico al cargar la app. Revisa la consola (F12).';
        document.body.appendChild(errorDiv);
    }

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
        if (!board) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

        if (e.key.toLowerCase() === 'n') {
            const firstCol = document.querySelector('.column');
            if (firstCol) board.openModal(firstCol.dataset.colId);
        }

        if (e.key === 'Escape') {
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
