import React, { useState } from 'react';
import { useKanban } from './context/KanbanContext';
import LandingPage from './components/LandingPage';
import Board from './components/Board';
import DashboardModal from './components/DashboardModal';
import { Sun, Moon, BarChart2, LogOut } from 'lucide-react';
import './styles/UI.css';

function App() {
    const { loading, user, authMode, theme, setTheme, logout, data } = useKanban();
    const [filter, setFilter] = useState({ priority: 'All', search: '' });
    const [showDashboard, setShowDashboard] = useState(false);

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

    // Si no hay usuario y el modo no es invitado (o no se ha elegido aún), mostramos Landing
    if (!user && authMode !== 'guest') {
        return <LandingPage />;
    }

    // Si está logueado o es invitado, mostramos la pizarra
    return (
        <div className="app-wrapper">
            <header className="top-nav">
                <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="logo-icon">🎓</span>
                    <h1>Kanban Tutorial</h1>
                    <div className={`env-badge ${authMode === 'google' ? 'cloud' : 'local'}`}>
                        {authMode === 'google' ? '🌐 Cloud' : '📴 Invitado'}
                    </div>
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

                    <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }} 
                        onClick={() => setShowDashboard(true)}
                        title="Ver Gráficos y Métricas"
                    >
                        <BarChart2 size={16} /> Métricas
                    </button>

                    <button 
                        className="theme-toggle-btn" 
                        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                        title="Cambiar Tema"
                        style={{ outline: 'none' }}
                    >
                        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                    </button>

                    <div className="current-user" style={{ padding: '0.4rem 0.8rem', background: 'var(--bg-surface)', borderRadius: '12px', fontSize: '0.85rem', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>{user ? user.email : 'Invitado'}</span>
                    </div>

                    <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.3rem', borderColor: 'var(--danger)', color: 'var(--danger)' }} 
                        onClick={logout}
                        title="Cerrar Sesión"
                    >
                        <LogOut size={16} /> Salir
                    </button>
                </div>
            </header>
            <Board filter={filter} />

            {showDashboard && (
                <DashboardModal 
                    data={data} 
                    onClose={() => setShowDashboard(false)} 
                />
            )}
        </div>
    );
}

export default App;
