import React, { useEffect } from 'react';

const ConfirmModal = ({ title, message, onConfirm, onCancel }) => {
    useEffect(() => {
        // Bloquear scroll de fondo
        const originalStyle = window.getComputedStyle(document.body).overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onCancel();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            const activeModals = document.querySelectorAll('.modal-overlay, .tour-wrapper');
            if (activeModals.length <= 1) {
                document.body.style.overflow = originalStyle;
            }
        };
    }, [onCancel]);

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-content glass" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-primary)' }}>{title}</h3>
                    <button className="close-button" onClick={onCancel}>&times;</button>
                </div>
                <div className="modal-body" style={{ margin: '1rem 0' }}>
                    <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{message}</p>
                </div>
                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                    <button className="btn btn-secondary btn-sm" onClick={onCancel}>Cancelar</button>
                    <button className="btn btn-primary btn-sm" style={{ background: 'var(--danger)' }} onClick={onConfirm}>Eliminar</button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmModal;
