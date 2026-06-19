import React from 'react';
import { useKanban } from './context/KanbanContext';

function App() {
    const { loading, user, authMode } = useKanban();

    if (loading) {
        return (
            <div style={{ 
                display: 'flex', justifyContent: 'center', alignItems: 'center', 
                height: '100vh', background: 'var(--bg-dark)', color: 'white',
                fontFamily: 'Inter, sans-serif' 
            }}>
                <h2>Cargando Kanban... 🎓</h2>
            </div>
        );
    }

    return (
        <div className="app-container">
            {/* Aquí irán los componentes de Landing y Board */}
            <h1 style={{ color: 'white', textAlign: 'center', marginTop: '50px' }}>
                React Kanban Iniciado ✅<br/>
                Modo: {authMode === 'guest' ? 'Invitado' : 'Google'}<br/>
                Usuario: {user ? user.email : 'Anónimo'}
            </h1>
        </div>
    );
}

export default App;
