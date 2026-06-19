export class ToastManager {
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
        setTimeout(close, 3000);
    }

    static showSuccess(message) {
        this.showAlert(`✅ ${message}`);
    }

    static showError(message) {
        this.showAlert(`❌ ${message}`);
    }
}
