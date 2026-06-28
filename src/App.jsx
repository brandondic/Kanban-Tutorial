import React, { useState, useEffect } from 'react';
import { useKanban } from './context/KanbanContext';
import LandingPage from './components/LandingPage';
import Board from './components/Board';
import DashboardModal from './components/DashboardModal';
import TutorialTour from './components/TutorialTour';
import { Sun, Moon, BarChart2, LogOut, Download, HelpCircle, FileText, Image as ImageIcon, FileJson, Menu, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import './styles/UI.css';

function App() {
    const { loading, user, authMode, theme, setTheme, logout, data } = useKanban();
    const [filter, setFilter] = useState({ priority: 'All', search: '' });
    const [showDashboard, setShowDashboard] = useState(false);
    const [showTutorial, setShowTutorial] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    // Close mobile menu on window resize to desktop
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth > 768) setMenuOpen(false);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Auto-iniciar tutorial la primera vez que entra al tablero
    useEffect(() => {
        const completed = localStorage.getItem('kanban_tutorial_completed');
        if (completed !== 'true' && !loading && (user || authMode === 'guest')) {
            setShowTutorial(true);
        }
    }, [loading, user, authMode]);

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

    if (!user && authMode !== 'guest') {
        return <LandingPage />;
    }

    // Funciones de Exportación
    const exportToJSON = () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `kanban_board_${Date.now()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    };

    const exportToExcel = () => {
        const sanitizeFormula = (str) => {
            if (typeof str !== 'string') return str;
            if (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@')) {
                return `'${str}`;
            }
            return str;
        };

        const rows = [];
        data.columns.forEach(col => {
            col.tasks.forEach(task => {
                const subtasksStr = (task.subtasks || []).map(s => `[${s.completed ? 'x' : ' '}] ${s.title}`).join(', ');
                const assigneesStr = (task.assignees || []).join(', ');
                rows.push({
                    'Estado (Columna)': sanitizeFormula(col.title),
                    'Título': sanitizeFormula(task.title),
                    'Descripción': sanitizeFormula(task.description || ''),
                    'Prioridad': task.priority || 'Baja',
                    'Fecha de Vencimiento': task.dueDate || '',
                    'Responsables': sanitizeFormula(assigneesStr),
                    'Subtareas': sanitizeFormula(subtasksStr),
                    'Creado el': task.createdAt ? new Date(task.createdAt).toLocaleString() : '',
                    'Completado el': task.completedAt ? new Date(task.completedAt).toLocaleString() : ''
                });
            });
        });

        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Tareas");
        
        // Ajustar anchos de columnas
        worksheet['!autofilter'] = { ref: `A1:I${rows.length + 1}` };
        
        XLSX.writeFile(workbook, `kanban_board_${Date.now()}.xlsx`);
    };

    const exportToImage = () => {
        const board = document.querySelector('.board');
        if (!board) return;

        // Guardar estilos originales
        const originalWidth = board.style.width;
        const originalOverflow = board.style.overflow;
        
        // Ajustar ancho temporalmente para capturar todas las columnas (incluso las ocultas con scroll)
        board.style.width = `${board.scrollWidth}px`;
        board.style.overflow = 'visible';

        html2canvas(board, {
            backgroundColor: theme === 'light' ? '#f8fafc' : '#0f1115',
            useCORS: true,
            scale: 2,
        }).then(canvas => {
            // Restaurar estilos
            board.style.width = originalWidth;
            board.style.overflow = originalOverflow;

            const link = document.createElement('a');
            link.download = `kanban_board_${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        }).catch(err => {
            board.style.width = originalWidth;
            board.style.overflow = originalOverflow;
            console.error('Error al exportar como imagen:', err);
        });
    };

    return (
        <div className="app-wrapper">
            <header className="top-nav" style={{ position: 'relative' }}>
                <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="logo-icon">🎓</span>
                    <h1>Kanban Tutorial</h1>
                    <div className={`env-badge ${authMode === 'google' ? 'cloud' : 'local'}`}>
                        {authMode === 'google' ? '🌐 Cloud' : '📴 Invitado'}
                    </div>
                </div>
                <button 
                    className="mobile-menu-btn" 
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Menú"
                >
                    {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
                <div className={`header-tools ${menuOpen ? 'menu-open' : ''}`} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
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
                        onClick={() => { setShowDashboard(true); setMenuOpen(false); }}
                        title="Ver Gráficos y Métricas"
                    >
                        <BarChart2 size={16} /> Métricas
                    </button>

                    {/* Menú Desplegable de Exportación */}
                    <div className="export-dropdown">
                        <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }} 
                            onClick={() => setShowExportMenu(!showExportMenu)}
                            title="Exportar contenido del tablero"
                        >
                            <Download size={16} /> Exportar
                        </button>
                        
                        {showExportMenu && (
                            <div className="dropdown-menu glass" onMouseLeave={() => setShowExportMenu(false)}>
                                <button className="dropdown-item" onClick={() => { exportToExcel(); setShowExportMenu(false); }}>
                                    <FileText size={14} /> Excel (.xlsx)
                                </button>
                                <button className="dropdown-item" onClick={() => { exportToJSON(); setShowExportMenu(false); }}>
                                    <FileJson size={14} /> JSON (.json)
                                </button>
                                <button className="dropdown-item" onClick={() => { exportToImage(); setShowExportMenu(false); }}>
                                    <ImageIcon size={14} /> Imagen (.png)
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Botón para iniciar el Tutorial */}
                    <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }} 
                        onClick={() => { setShowTutorial(true); setMenuOpen(false); }}
                        title="Ver guía interactiva"
                    >
                        <HelpCircle size={16} /> Tutorial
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

            {showTutorial && (
                <TutorialTour onClose={() => setShowTutorial(false)} />
            )}
        </div>
    );
}

export default App;
