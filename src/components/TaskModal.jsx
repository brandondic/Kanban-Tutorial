import React, { useState, useEffect } from 'react';
import { useKanban } from '../context/KanbanContext';

const TaskModal = ({ task, onSave, onClose }) => {
    const { user, data } = useKanban();
    const [editedTask, setEditedTask] = useState({ ...task });
    
    // Estados locales para adición inline sin prompts
    const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
    const [newAssigneeName, setNewAssigneeName] = useState('');

    useEffect(() => {
        setEditedTask({ ...task });
    }, [task]);

    useEffect(() => {
        // Bloquear scroll de fondo
        const originalStyle = window.getComputedStyle(document.body).overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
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
    }, [onClose]);

    const handleInputChange = (field, value) => {
        setEditedTask(prev => ({ ...prev, [field]: value }));
    };

    const handleTagChange = (e) => {
        const tags = e.target.value.split(',').map(t => t.trim()).filter(t => t !== '');
        handleInputChange('tags', tags);
    };

    // Subtareas Inline
    const handleAddSubtaskInline = () => {
        if (!newSubtaskTitle.trim()) return;
        const newSubtasks = [...(editedTask.subtasks || []), { id: Date.now(), title: newSubtaskTitle.trim(), completed: false }];
        handleInputChange('subtasks', newSubtasks);
        setNewSubtaskTitle('');
    };

    const toggleSubtask = (id) => {
        const newSubtasks = editedTask.subtasks.map(s => 
            s.id === id ? { ...s, completed: !s.completed } : s
        );
        handleInputChange('subtasks', newSubtasks);
    };

    const deleteSubtask = (id) => {
        const newSubtasks = editedTask.subtasks.filter(s => s.id !== id);
        handleInputChange('subtasks', newSubtasks);
    };

    // Personas a cargo (Responsables)
    const handleAddAssignee = () => {
        if (!newAssigneeName.trim()) return;
        const currentAssignees = editedTask.assignees || [];
        if (!currentAssignees.includes(newAssigneeName.trim())) {
            handleInputChange('assignees', [...currentAssignees, newAssigneeName.trim()]);
        }
        setNewAssigneeName('');
    };

    const handleRemoveAssignee = (name) => {
        const currentAssignees = editedTask.assignees || [];
        handleInputChange('assignees', currentAssignees.filter(a => a !== name));
    };

    const handleAssignMe = () => {
        if (!user) return;
        // Intentar obtener el nombre completo de Google Metadata, o su correo
        const myName = user.user_metadata?.full_name || user.email || 'Usuario';
        const currentAssignees = editedTask.assignees || [];
        if (!currentAssignees.includes(myName)) {
            handleInputChange('assignees', [...currentAssignees, myName]);
        }
    };

    // Recopilar sugerencias de colaboradores existentes en el tablero
    const getCollaboratorSuggestions = () => {
        const allTasks = [];
        if (data && data.columns) {
            data.columns.forEach(c => allTasks.push(...c.tasks));
        }
        const currentAssignees = editedTask.assignees || [];
        return Array.from(
            new Set(allTasks.flatMap(t => t.assignees || []))
        ).filter(name => name && !currentAssignees.includes(name));
    };

    const suggestions = getCollaboratorSuggestions();
    
    // Determinar si el usuario ya está asignado para mostrar/ocultar atajo
    const myName = user ? (user.user_metadata?.full_name || user.email || 'Usuario') : '';
    const isAlreadyAssignedMe = myName ? (editedTask.assignees || []).includes(myName) : true;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content glass" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Editar Tarea</h2>
                    <button className="close-button" onClick={onClose}>&times;</button>
                </div>

                <div className="modal-body">
                    <div className="input-group">
                        <label>Título</label>
                        <input 
                            className="form-input" 
                            value={editedTask.title} 
                            onChange={e => handleInputChange('title', e.target.value)}
                        />
                    </div>

                    <div className="input-group">
                        <label>Descripción</label>
                        <textarea 
                            className="form-textarea" 
                            rows="3" 
                            value={editedTask.description || ''} 
                            onChange={e => handleInputChange('description', e.target.value)}
                        />
                    </div>

                    {/* Selector de color pastel */}
                    <div className="input-group">
                        <label>Color de Tarjeta (Pastel)</label>
                        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.25rem' }}>
                            {[
                                { val: '', name: 'Por defecto', color: 'var(--border-color)' },
                                { val: '#fca5a5', name: 'Rojo Pastel', color: '#fca5a5' },
                                { val: '#fcd34d', name: 'Naranja Pastel', color: '#fcd34d' },
                                { val: '#86efac', name: 'Verde Pastel', color: '#86efac' },
                                { val: '#93c5fd', name: 'Azul Pastel', color: '#93c5fd' },
                                { val: '#c084fc', name: 'Púrpura Pastel', color: '#c084fc' }
                            ].map(c => (
                                <button
                                    key={c.val}
                                    type="button"
                                    onClick={() => handleInputChange('color', c.val)}
                                    style={{
                                        width: '30px',
                                        height: '30px',
                                        borderRadius: '50%',
                                        background: c.color,
                                        border: (editedTask.color || '') === c.val ? '2px solid var(--accent)' : '1px solid var(--border-color)',
                                        cursor: 'pointer',
                                        boxShadow: (editedTask.color || '') === c.val ? '0 0 8px var(--accent-glow)' : 'none',
                                        transition: 'all 0.2s',
                                        outline: 'none'
                                    }}
                                    title={c.name}
                                />
                            ))}
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group">
                            <label>Prioridad</label>
                            <select 
                                className="form-select" 
                                value={editedTask.priority} 
                                onChange={e => handleInputChange('priority', e.target.value)}
                            >
                                <option value="Low">Baja</option>
                                <option value="Medium">Media</option>
                                <option value="High">Alta</option>
                            </select>
                        </div>
                        <div className="input-group">
                            <label>Fecha de Vencimiento</label>
                            <input 
                                type="date" 
                                className="form-input" 
                                value={editedTask.dueDate || ''} 
                                onChange={e => handleInputChange('dueDate', e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Etiquetas (separadas por coma)</label>
                        <input 
                            className="form-input" 
                            value={(editedTask.tags || []).join(', ')} 
                            onChange={handleTagChange}
                        />
                    </div>

                    {/* Personas a cargo (Responsables) */}
                    <div className="input-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                            <label>Personas a cargo (Responsables)</label>
                            {user && !isAlreadyAssignedMe && (
                                <button 
                                    type="button" 
                                    className="btn btn-secondary" 
                                    style={{ padding: '2px 8px', fontSize: '0.75rem', borderColor: 'var(--accent)', color: 'var(--accent)' }}
                                    onClick={handleAssignMe}
                                >
                                    🙋‍♂️ Asignarme a mí
                                </button>
                            )}
                        </div>
                        
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input 
                                type="text"
                                className="form-input"
                                style={{ flex: 1, padding: '6px 12px', fontSize: '0.9rem' }}
                                placeholder="Escribe el nombre del colaborador..."
                                value={newAssigneeName}
                                onChange={e => setNewAssigneeName(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddAssignee();
                                    }
                                }}
                            />
                            <button 
                                type="button" 
                                className="btn btn-secondary" 
                                style={{ padding: '6px 12px', fontSize: '0.9rem' }}
                                onClick={handleAddAssignee}
                            >
                                + Agregar
                            </button>
                        </div>

                        {/* Listado de asignados */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                            {(editedTask.assignees || []).map(name => (
                                <div 
                                    key={name} 
                                    style={{ 
                                        display: 'flex', alignItems: 'center', gap: '0.3rem', 
                                        background: 'rgba(99, 102, 241, 0.12)', padding: '4px 10px', 
                                        borderRadius: '12px', fontSize: '0.85rem', border: '1px solid rgba(99, 102, 241, 0.2)',
                                        color: 'var(--text-primary)'
                                    }}
                                >
                                    <span>{name}</span>
                                    <button 
                                        type="button" 
                                        className="close-button" 
                                        style={{ fontSize: '0.85rem', padding: '0 2px', lineHeight: 1 }} 
                                        onClick={() => handleRemoveAssignee(name)}
                                    >
                                        &times;
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Sugerencias de colaboradores */}
                        {suggestions.length > 0 && (
                            <div style={{ marginTop: '0.5rem' }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Sugeridos: </span>
                                <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                                    {suggestions.map(name => (
                                        <button
                                            key={name}
                                            type="button"
                                            onClick={() => handleInputChange('assignees', [...(editedTask.assignees || []), name])}
                                            style={{
                                                background: 'transparent',
                                                border: '1px dashed var(--border-color)',
                                                borderRadius: '8px',
                                                padding: '2px 6px',
                                                fontSize: '0.75rem',
                                                color: 'var(--text-secondary)',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseOver={e => {
                                                e.target.style.borderColor = 'var(--accent)';
                                                e.target.style.color = 'var(--text-primary)';
                                            }}
                                            onMouseOut={e => {
                                                e.target.style.borderColor = 'var(--border-color)';
                                                e.target.style.color = 'var(--text-secondary)';
                                            }}
                                        >
                                            +{name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Subtareas Inline */}
                    <div className="input-group" style={{ marginTop: '1.5rem' }}>
                        <label>Subtareas</label>
                        <div className="subtasks-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            {(editedTask.subtasks || []).map(s => (
                                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.1)', padding: '8px', borderRadius: '8px' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={s.completed} 
                                        onChange={() => toggleSubtask(s.id)} 
                                    />
                                    <span style={{ flex: 1, textDecoration: s.completed ? 'line-through' : 'none', fontSize: '0.9rem' }}>{s.title}</span>
                                    <button 
                                        className="close-button" 
                                        style={{ fontSize: '1rem', padding: '2px' }} 
                                        onClick={() => deleteSubtask(s.id)}
                                    >&times;</button>
                                </div>
                            ))}
                        </div>
                        {/* Input inline para subtareas */}
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input 
                                className="form-input" 
                                style={{ flex: 1, padding: '6px 12px', fontSize: '0.9rem' }}
                                placeholder="Escribe el nombre de la subtarea..." 
                                value={newSubtaskTitle}
                                onChange={e => setNewSubtaskTitle(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddSubtaskInline();
                                    }
                                }}
                            />
                            <button 
                                type="button"
                                className="btn btn-secondary" 
                                style={{ padding: '6px 12px', fontSize: '0.9rem' }} 
                                onClick={handleAddSubtaskInline}
                            >
                                + Añadir
                            </button>
                        </div>
                    </div>
                </div>

                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                    <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
                    <button className="btn btn-primary" onClick={() => onSave(editedTask)}>Guardar Cambios</button>
                </div>
            </div>
        </div>
    );
};

export default TaskModal;
