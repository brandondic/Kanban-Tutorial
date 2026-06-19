import React, { useState } from 'react';
import { useKanban } from './context/KanbanContext';
import LandingPage from './components/LandingPage';
import Board from './components/Board';
import './styles/UI.css';

function App() {
    const { loading, user, authMode } = useKanban();
    const [filter, setFilter] = useState({ priority: 'All', search: '' });

    if (loading) {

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

    // Si no hay usuario y el modo no es invitado, mostramos Landing
    if (!user && authMode !== 'guest') {
        return <LandingPage />;
    }

    // Si está logueado o es invitado, mostramos la pizarra
    return (
        <div className="app-wrapper">
            <header className="top-nav">
                <div className="logo">
                    <span className="logo-icon">🎓</span>
                    <h1>Kanban Tutorial</h1>
                </div>
                <div className="header-tools" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div className="filter-group" style={{ display: 'flex', gap: '0.5rem' }}>
                        <input 
                            className="form-input" 
                            placeholder="Buscar tarea..." 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                            value={filter.search}
                            onChange={e => setFilter(prev => ({ ...prev, search: e.target.value }))}
                        />
                        <select 
                            className="form-select" 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                            value={filter.priority}
                            onChange={e => setFilter(prev => ({ ...prev, priority: e.target.value }))}
                        >
                            <option value="All">Todas Prioridades</option>
                            <option value="High">Alta</option>
                            <option value="Medium">Media</option>
                            <option value="Low">Baja</option>
                        </select>
                    </div>
                    <div className="current-user" style={{ padding: '0.4rem 0.8rem', background: 'var(--bg-surface)', borderRadius: '12px', fontSize: '0.85rem', border: '1px solid var(--border-color)' }}>
                        <span>{user ? user.email : 'Invitado'}</span>
                    </div>
                </div>
                </header>
                <Board filter={filter} />
            </div>
        );
    }


export default App;
