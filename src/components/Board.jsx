import React, { useState, useEffect } from 'react';
import { useKanban } from '../context/KanbanContext';
import '../styles/Board.css';
import TaskModal from './TaskModal';
import ConfirmModal from './ConfirmModal';
import { Plus, MoreVertical, Edit2, Trash2, Eye, EyeOff } from 'lucide-react';
import {
    DndContext,
    DragOverlay,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    TouchSensor,
    useSensor,
    useSensors,
    useDroppable,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Componente visual puro - sin hooks de dnd-kit para poder reutilizarlo en DragOverlay
const TaskCardItem = ({ task, colId, onDelete, onDoubleClick, style, className, dragHandleProps, isOverlay }) => {
    const { theme } = useKanban();

    const getPriorityColors = () => {
        const isLight = theme === 'light';
        if (task.priority === 'High' || task.priority === 'Alta') {
            return {
                bg: isLight ? '#fef2f2' : 'rgba(239, 68, 68, 0.12)',
                border: '#f87171'
            };
        }
        if (task.priority === 'Medium' || task.priority === 'Media') {
            return {
                bg: isLight ? '#fffbeb' : 'rgba(245, 158, 11, 0.12)',
                border: '#fbbf24'
            };
        }
        // Low / Baja / Default
        return {
            bg: isLight ? '#eff6ff' : 'rgba(99, 102, 241, 0.08)',
            border: '#60a5fa'
        };
    };

    const pColors = getPriorityColors();
    const isLight = theme === 'light';

    const cardBg = task.color 
        ? (isLight ? `${task.color}25` : `${task.color}20`) 
        : pColors.bg;

    const cardBorder = task.color 
        ? `4px solid ${task.color}` 
        : `4px solid ${pColors.border}`;

    const combinedStyle = {
        ...style,
        borderLeft: cardBorder,
        backgroundColor: cardBg,
    };

    const priorityClass = (task.priority === 'High' || task.priority === 'Alta') ? 'priority-high' : ((task.priority === 'Medium' || task.priority === 'Media') ? 'priority-medium' : 'priority-low');
    
    let progressHtml = null;
    if (task.subtasks && task.subtasks.length > 0) {
        const completed = task.subtasks.filter(s => s.completed).length;
        const percent = (completed / task.subtasks.length) * 100;
        progressHtml = (
            <div className="task-progress-container">
                <div className="task-progress-bar" style={{ width: `${percent}%` }}></div>
                <span className="task-progress-text">{completed}/{task.subtasks.length}</span>
            </div>
        );
    }

    let dateHtml = null;
    if (task.dueDate) {
        const isOverdue = new Date(task.dueDate) < new Date().setHours(0,0,0,0);
        dateHtml = <div className={`task-due-date ${isOverdue ? 'overdue' : ''}`}>📅 {task.dueDate}</div>;
    }

    // Renderizar avatares superpuestos
    let assigneesHtml = null;
    if (task.assignees && task.assignees.length > 0) {
        assigneesHtml = (
            <div className="task-assignees">
                {task.assignees.map((name, i) => {
                    const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                    let hash = 0;
                    for (let j = 0; j < name.length; j++) {
                        hash = name.charCodeAt(j) + ((hash << 5) - hash);
                    }
                    const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
                    const bgColor = '#' + '00000'.substring(0, 6 - c.length) + c;
                    
                    return (
                        <div 
                            key={i} 
                            className="task-avatar" 
                            style={{ backgroundColor: `${bgColor}cc`, color: '#fff' }}
                            title={name}
                        >
                            {initials}
                        </div>
                    );
                })}
            </div>
        );
    }

    return (
        <div 
            style={combinedStyle}
            className={`task-card ${className || ''} ${isOverlay ? 'task-card-overlay' : ''}`}
            {...(dragHandleProps || {})}
            onDoubleClick={onDoubleClick ? (e) => {
                e.stopPropagation();
                onDoubleClick(colId, task.id);
            } : undefined}
        >
            <div className="task-header">
                <span className={`priority-badge ${priorityClass}`}>
                    {task.priority === 'High' || task.priority === 'Alta' ? 'Alta' : (task.priority === 'Medium' || task.priority === 'Media' ? 'Media' : 'Baja')}
                </span>
            </div>
            <div className="task-title">{task.title}</div>
            {task.description && <div className="task-desc">{task.description}</div>}
            {progressHtml}
            {task.tags && task.tags.length > 0 && (
                <div className="task-tags" style={{ marginBottom: '0.5rem' }}>
                    {task.tags.map((tag, i) => <span key={i} className="tag">{tag}</span>)}
                </div>
            )}

            {(dateHtml || assigneesHtml) && (
                <div className="task-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                    {dateHtml || <div />}
                    {assigneesHtml || <div />}
                </div>
            )}

            {!isOverlay && onDelete && (
                <div className="task-actions">
                    <button 
                        className="delete-task" 
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(colId, task.id);
                        }}
                    >&times;</button>
                </div>
            )}
        </div>
    );
};

// Wrapper con useSortable para hacer la tarjeta arrastrable
const TaskCard = ({ task, colId, onDelete, onDoubleClick }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} className={isDragging ? 'task-card-placeholder' : ''}>
            {isDragging ? (
                // Placeholder fantasma donde estaba la tarjeta
                <div className="task-card task-card-ghost">
                    <div className="task-title" style={{ opacity: 0.4 }}>{task.title}</div>
                </div>
            ) : (
                <TaskCardItem
                    task={task}
                    colId={colId}
                    onDelete={onDelete}
                    onDoubleClick={onDoubleClick}
                    dragHandleProps={{ ...attributes, ...listeners }}
                />
            )}
        </div>
    );
};


const Column = ({ 
    col, filter, handleAddTask, handleDeleteTask, handleEditTask, 
    activeAddColId, newTaskTitle, setNewTaskTitle, handleConfirmAddTask, handleCancelAddTask,
    activeMenuColId, setActiveMenuColId,
    renameColId, renameColTitle, setRenameColTitle,
    handleStartRename, handleSaveRename, handleCancelRename,
    handleToggleCount, setColToDelete, canDelete
}) => {
    const { setNodeRef, isOver } = useDroppable({
        id: col.id,
    });

    return (
        <div 
            ref={setNodeRef} 
            className={`column ${isOver ? 'column-over' : ''}`} 
            id={col.id}
        >
            <div className="column-header">
                <div className="column-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 0 }}>
                    {renameColId === col.id ? (
                        <input
                            type="text"
                            className="column-title-input"
                            value={renameColTitle}
                            onChange={(e) => setRenameColTitle(e.target.value)}
                            onBlur={() => handleSaveRename(col.id)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRename(col.id);
                                if (e.key === 'Escape') handleCancelRename();
                            }}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                background: 'rgba(0, 0, 0, 0.1)',
                                border: '1px solid var(--accent)',
                                borderRadius: '6px',
                                color: 'var(--text-primary)',
                                padding: '2px 6px',
                                fontSize: '0.95rem',
                                fontWeight: '700',
                                width: '100%',
                                outline: 'none'
                            }}
                        />
                    ) : (
                        <span 
                            onDoubleClick={() => handleStartRename(col.id, col.title)}
                            style={{ cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            title="Doble clic para renombrar"
                        >
                            {col.title}
                        </span>
                    )}
                    {!col.hideCount && (
                        <span className="column-count">{col.tasks.length}</span>
                    )}
                </div>
                <div className="column-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <button className="col-btn add-task-btn" onClick={() => handleAddTask(col.id)} title="Añadir tarea">
                        <Plus size={16} />
                    </button>
                    <div className="column-menu-container" style={{ position: 'relative' }}>
                        <button 
                            className="col-btn col-options-btn" 
                            onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuColId(activeMenuColId === col.id ? null : col.id);
                            }} 
                            title="Opciones de columna"
                            style={{
                                background: 'var(--bg-surface-hover)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border-color)',
                                width: '28px',
                                height: '28px',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                outline: 'none',
                            }}
                        >
                            <MoreVertical size={16} />
                        </button>
                        {activeMenuColId === col.id && (
                            <div className="dropdown-menu glass" style={{ right: 0, top: '100%', minWidth: '170px', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0.5rem', zIndex: 100 }}>
                                <button className="dropdown-item" onClick={() => handleStartRename(col.id, col.title)}>
                                    <Edit2 size={14} /> Renombrar
                                </button>
                                <button className="dropdown-item" onClick={() => handleToggleCount(col.id)}>
                                    {col.hideCount ? <Eye size={14} /> : <EyeOff size={14} />} 
                                    {col.hideCount ? 'Mostrar Contador' : 'Ocultar Contador'}
                                </button>
                                <button 
                                    className="dropdown-item text-danger" 
                                    style={{ 
                                        color: canDelete ? 'var(--danger)' : 'var(--text-muted)', 
                                        opacity: canDelete ? 1 : 0.5, 
                                        cursor: canDelete ? 'pointer' : 'not-allowed' 
                                    }} 
                                    onClick={() => {
                                        if (canDelete) setColToDelete(col);
                                    }}
                                    disabled={!canDelete}
                                >
                                    <Trash2 size={14} /> Eliminar
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <SortableContext 
                items={col.tasks.map(t => t.id)} 
                strategy={verticalListSortingStrategy}
            >
                <div className="task-list">
                    {/* Input inline para crear tareas */}
                    {activeAddColId === col.id && (
                        <div className="task-card add-task-inline" style={{ cursor: 'default' }}>
                            <input
                                type="text"
                                className="form-input inline-add-input"
                                placeholder="Nombre de la tarea..."
                                value={newTaskTitle}
                                onChange={e => setNewTaskTitle(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') handleConfirmAddTask(col.id);
                                    if (e.key === 'Escape') handleCancelAddTask();
                                }}
                                autoFocus
                            />
                            <div className="inline-add-actions" style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                <button className="btn btn-primary btn-sm" onClick={() => handleConfirmAddTask(col.id)}>Añadir</button>
                                <button className="btn btn-secondary btn-sm" onClick={handleCancelAddTask}>Cancelar</button>
                            </div>
                        </div>
                    )}
                    {col.tasks
                        .filter(task => {
                            const matchesPriority = 
                                filter.priority === 'All' || 
                                filter.priority === 'Todas' || 
                                task.priority === filter.priority ||
                                (filter.priority === 'Alta' && task.priority === 'High') ||
                                (filter.priority === 'Media' && task.priority === 'Medium') ||
                                (filter.priority === 'Baja' && task.priority === 'Low') ||
                                (filter.priority === 'High' && task.priority === 'Alta') ||
                                (filter.priority === 'Medium' && task.priority === 'Media') ||
                                (filter.priority === 'Low' && task.priority === 'Baja');
                            const matchesSearch = !filter.search || 
                                (task.title && task.title.toLowerCase().includes(filter.search.toLowerCase())) || 
                                (task.description && task.description.toLowerCase().includes(filter.search.toLowerCase()));
                            return matchesPriority && matchesSearch;
                        })
                        .map(task => (
                            <TaskCard 
                                key={task.id} 
                                task={task} 
                                colId={col.id} 
                                onDelete={handleDeleteTask}
                                onDoubleClick={handleEditTask}
                            />
                        ))}
                </div>
            </SortableContext>
        </div>
    );
};

const Board = ({ filter }) => {
    const { data, setData, persistData, user } = useKanban();
    const [editingTask, setEditingTask] = useState(null);
    const [editingColId, setEditingColId] = useState(null);
    
    // Estados para adición inline y borrado custom
    const [activeAddColId, setActiveAddColId] = useState(null);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [taskToDelete, setTaskToDelete] = useState(null);

    // Estados para renombrar y gestionar columnas
    const [renameColId, setRenameColId] = useState(null);
    const [renameColTitle, setRenameColTitle] = useState('');
    const [activeMenuColId, setActiveMenuColId] = useState(null);
    const [isAddingColumn, setIsAddingColumn] = useState(false);
    const [newColumnTitle, setNewColumnTitle] = useState('');
    const [colToDelete, setColToDelete] = useState(null);

    // Estado para drag overlay
    const [activeDragTask, setActiveDragTask] = useState(null);

    // Cerrar menú de columna al hacer clic fuera
    useEffect(() => {
        if (!activeMenuColId) return;
        const handleGlobalClick = () => {
            setActiveMenuColId(null);
        };
        window.addEventListener('click', handleGlobalClick);
        return () => window.removeEventListener('click', handleGlobalClick);
    }, [activeMenuColId]);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 200,
                tolerance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleAddTask = (colId) => {
        setActiveAddColId(colId);
        setNewTaskTitle('');
    };

    const handleConfirmAddTask = (colId) => {
        if (!newTaskTitle.trim()) return;
        
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        if (colIndex === -1) return;
        newData.columns[colIndex].tasks.push({
            id: 'task_' + Date.now(),
            title: newTaskTitle.trim(),
            description: '',
            priority: 'Low',
            tags: [],
            assignees: [],
            createdAt: Date.now(),
            completedAt: colIndex === newData.columns.length - 1 ? Date.now() : undefined
        });
        setData(newData);
        persistData(newData);
        setActiveAddColId(null);
        setNewTaskTitle('');
    };

    const handleCancelAddTask = () => {
        setActiveAddColId(null);
        setNewTaskTitle('');
    };

    const handleDeleteTask = (colId, taskId) => {
        setTaskToDelete({ colId, taskId });
    };

    const handleConfirmDelete = () => {
        if (!taskToDelete) return;
        const { colId, taskId } = taskToDelete;
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        if (colIndex === -1) return;
        newData.columns[colIndex].tasks = newData.columns[colIndex].tasks.filter(t => t.id !== taskId);
        setData(newData);
        persistData(newData);
        setTaskToDelete(null);
    };

    const handleEditTask = (colId, taskId) => {
        const colIndex = data.columns.findIndex(c => c.id === colId);
        const task = data.columns[colIndex].tasks.find(t => t.id === taskId);
        setEditingTask(task);
        setEditingColId(colId);
    };

    const handleSaveTask = (updatedTask) => {
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === editingColId);
        const taskIndex = newData.columns[colIndex].tasks.findIndex(t => t.id === updatedTask.id);
        newData.columns[colIndex].tasks[taskIndex] = updatedTask;
        setData(newData);
        persistData(newData);
        setEditingTask(null);
        setEditingColId(null);
    };

    // Funciones para gestión de columnas
    const handleStartRename = (colId, currentTitle) => {
        setRenameColId(colId);
        setRenameColTitle(currentTitle);
        setActiveMenuColId(null);
    };

    const handleSaveRename = (colId) => {
        if (!renameColTitle.trim()) {
            setRenameColId(null);
            return;
        }
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        if (colIndex !== -1) {
            newData.columns[colIndex].title = renameColTitle.trim();
            setData(newData);
            persistData(newData);
        }
        setRenameColId(null);
    };

    const handleCancelRename = () => {
        setRenameColId(null);
    };

    const handleToggleCount = (colId) => {
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        if (colIndex !== -1) {
            newData.columns[colIndex].hideCount = !newData.columns[colIndex].hideCount;
            setData(newData);
            persistData(newData);
        }
        setActiveMenuColId(null);
    };

    const handleDeleteColumn = (colId) => {
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        if (colIndex === -1) return;
        
        if (newData.columns.length <= 1) return;

        const tasksToMove = newData.columns[colIndex].tasks;
        newData.columns.splice(colIndex, 1);

        if (tasksToMove.length > 0) {
            newData.columns[0].tasks = [...newData.columns[0].tasks, ...tasksToMove];
        }

        setData(newData);
        persistData(newData);
        setColToDelete(null);
    };

    const handleConfirmAddColumn = () => {
        if (!newColumnTitle.trim()) return;
        const newData = { ...data };
        const newColId = 'col_' + Date.now();
        newData.columns.push({
            id: newColId,
            title: newColumnTitle.trim(),
            tasks: [],
            hideCount: false
        });
        setData(newData);
        persistData(newData);
        setIsAddingColumn(false);
        setNewColumnTitle('');
    };

    const handleDragStart = (event) => {
        const { active } = event;
        // Buscar la tarea activa en todas las columnas
        for (const col of data.columns) {
            const task = col.tasks.find(t => t.id === active.id);
            if (task) {
                setActiveDragTask({ ...task, colId: col.id });
                break;
            }
        }
    };

    const handleDragCancel = () => {
        setActiveDragTask(null);
    };

    const handleDragEnd = (event) => {
        setActiveDragTask(null);
        const { active, over } = event;
        if (!over) return;

        const activeId = active.id;
        const overId = over.id;

        if (activeId === overId) return;

        const newData = { ...data };
        let activeTask = null;
        let activeColIndex = -1;
        let overColIndex = -1;

        // Find the active task and its column
        newData.columns.forEach((col, colIdx) => {
            const taskIdx = col.tasks.findIndex(t => t.id === activeId);
            if (taskIdx !== -1) {
                activeTask = col.tasks[taskIdx];
                activeColIndex = colIdx;
            }
        });

        // Find the over column
        newData.columns.forEach((col, colIdx) => {
            if (col.id === overId) {
                overColIndex = colIdx;
            } else {
                const taskIdx = col.tasks.findIndex(t => t.id === overId);
                if (taskIdx !== -1) {
                    overColIndex = colIdx;
                }
            }
        });

        if (activeColIndex === -1 || overColIndex === -1) return;

        // Remove from source
        newData.columns[activeColIndex].tasks = newData.columns[activeColIndex].tasks.filter(t => t.id !== activeId);

        // Update completedAt timestamp
        if (overColIndex === newData.columns.length - 1) {
            if (!activeTask.completedAt) {
                activeTask.completedAt = Date.now();
            }
        } else {
            activeTask.completedAt = undefined;
        }

        // Insert into destination
        const overColTasks = newData.columns[overColIndex].tasks;
        const overTaskIdx = overColTasks.findIndex(t => t.id === overId);
        
        if (overTaskIdx === -1) {
            overColTasks.push(activeTask);
        } else {
            overColTasks.splice(overTaskIdx, 0, activeTask);
        }

        setData(newData);
        persistData(newData);
    };

    const canDelete = data.columns.length > 1;

    return (
        <div className="board-container">
            <DndContext 
                sensors={sensors} 
                collisionDetection={closestCorners} 
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
            >
                <div className="board">
                    {data.columns.map(col => (
                        <Column
                            key={col.id}
                            col={col}
                            filter={filter}
                            handleAddTask={handleAddTask}
                            handleDeleteTask={handleDeleteTask}
                            handleEditTask={handleEditTask}
                            activeAddColId={activeAddColId}
                            newTaskTitle={newTaskTitle}
                            setNewTaskTitle={setNewTaskTitle}
                            handleConfirmAddTask={handleConfirmAddTask}
                            handleCancelAddTask={handleCancelAddTask}
                            activeMenuColId={activeMenuColId}
                            setActiveMenuColId={setActiveMenuColId}
                            renameColId={renameColId}
                            renameColTitle={renameColTitle}
                            setRenameColTitle={setRenameColTitle}
                            handleStartRename={handleStartRename}
                            handleSaveRename={handleSaveRename}
                            handleCancelRename={handleCancelRename}
                            handleToggleCount={handleToggleCount}
                            setColToDelete={setColToDelete}
                            canDelete={canDelete}
                        />
                    ))}
                    
                    {/* Add Column Card */}
                    <div className="add-column-container">
                        {isAddingColumn ? (
                            <div className="add-column-form glass" style={{ width: '100%' }}>
                                <input
                                    type="text"
                                    className="form-input new-column-input"
                                    placeholder="Título de la columna..."
                                    value={newColumnTitle}
                                    onChange={(e) => setNewColumnTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleConfirmAddColumn();
                                        if (e.key === 'Escape') setIsAddingColumn(false);
                                    }}
                                    autoFocus
                                    style={{
                                        width: '100%',
                                        marginBottom: '0.75rem',
                                        fontSize: '0.9rem',
                                        padding: '0.6rem 0.8rem'
                                    }}
                                />
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button className="btn btn-primary btn-sm" onClick={handleConfirmAddColumn}>
                                        Añadir
                                    </button>
                                    <button className="btn btn-secondary btn-sm" onClick={() => setIsAddingColumn(false)}>
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button className="add-column-placeholder-btn" onClick={() => {
                                setIsAddingColumn(true);
                                setNewColumnTitle('');
                            }}>
                                <Plus size={20} />
                                <span>Añadir Columna</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* DragOverlay - clon flotante premium de la tarjeta */}
                <DragOverlay dropAnimation={{
                    duration: 200,
                    easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
                }}>
                    {activeDragTask ? (
                        <TaskCardItem
                            task={activeDragTask}
                            colId={activeDragTask.colId}
                            isOverlay={true}
                        />
                    ) : null}
                </DragOverlay>
            </DndContext>
            {editingTask && (
                <TaskModal 
                    task={editingTask} 
                    onSave={handleSaveTask} 
                    onClose={() => setEditingTask(null)} 
                />
            )}
            {taskToDelete && (
                <ConfirmModal
                    title="¿Eliminar tarea?"
                    message="Esta acción no se puede deshacer. ¿Estás seguro de que deseas eliminar esta tarea?"
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setTaskToDelete(null)}
                />
            )}
            {colToDelete && (
                <ConfirmModal
                    title={`¿Eliminar columna "${colToDelete.title}"?`}
                    message={
                        colToDelete.tasks.length > 0
                            ? `Esta columna contiene ${colToDelete.tasks.length} tareas. Se moverán automáticamente a la columna "${data.columns.find(c => c.id !== colToDelete.id)?.title || ''}" para evitar pérdida de datos.`
                            : "¿Estás seguro de que deseas eliminar esta columna?"
                    }
                    onConfirm={() => handleDeleteColumn(colToDelete.id)}
                    onCancel={() => setColToDelete(null)}
                />
            )}
        </div>
    );
};

export default Board;
