import React, { useState, useEffect } from 'react';

const TaskModal = ({ task, onSave, onClose }) => {
    const [editedTask, setEditedTask] = useState({ ...task });

    useEffect(() => {
        setEditedTask({ ...task });
    }, [task]);

    const handleInputChange = (field, value) => {
        setEditedTask(prev => ({ ...prev, [field]: value }));
    };

    const handleTagChange = (e) => {
        const tags = e.target.value.split(',').map(t => t.trim()).filter(t => t !== '');
        handleInputChange('tags', tags);
    };

    const addSubtask = () => {
        const title = prompt('Título de la subtarea:');
        if (!title) return;
        const newSubtasks = [...(editedTask.subtasks || []), { id: Date.now(), title, completed: false }];
        handleInputChange('subtasks', newSubtasks);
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

                    <div className="input-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <label>Subtareas</label>
                            <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '0.8rem' }} onClick={addSubtask}>+ Añadir</button>
                        </div>
                        <div className="subtasks-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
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
