import React, { useState } from 'react';
import { useKanban } from '../context/KanbanContext';
import '../styles/Board.css';
import TaskModal from './TaskModal';
import ConfirmModal from './ConfirmModal';
import { Plus } from 'lucide-react';
import {
    DndContext,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    useDroppable,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const TaskCard = ({ task, colId, onDelete, onDoubleClick }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.id });

    const { theme } = useKanban();

    const getPriorityColors = () => {
        const isLight = theme === 'light';
        if (task.priority === 'High') {
            return {
                bg: isLight ? '#fef2f2' : 'rgba(239, 68, 68, 0.12)',
                border: '#f87171'
            };
        }
        if (task.priority === 'Medium') {
            return {
                bg: isLight ? '#fffbeb' : 'rgba(245, 158, 11, 0.12)',
                border: '#fbbf24'
            };
        }
        // Low / Default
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

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        borderLeft: cardBorder,
        backgroundColor: cardBg,
        zIndex: isDragging ? 10 : 1,
    };

    const priorityClass = task.priority === 'High' ? 'priority-high' : (task.priority === 'Medium' ? 'priority-medium' : 'priority-low');
    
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
            ref={setNodeRef}
            style={style}
            className="task-card" 
            {...attributes}
            {...listeners}
            onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClick(colId, task.id);
            }}
        >
            <div className="task-header">
                <span className={`priority-badge ${priorityClass}`}>{task.priority || 'Baja'}</span>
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

            <div className="task-actions">
                <button 
                    className="delete-task" 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(colId, task.id);
                    }}
                >&times;</button>
            </div>
        </div>
    );
};

const Column = ({ 
    col, filter, handleAddTask, handleDeleteTask, handleEditTask, 
    activeAddColId, newTaskTitle, setNewTaskTitle, handleConfirmAddTask, handleCancelAddTask 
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
                <div className="column-title">
                    <span>{col.title}</span>
                    <span className="column-count">{col.tasks.length}</span>
                </div>
                <div className="column-header-actions">
                    <button className="col-btn add-task-btn" onClick={() => handleAddTask(col.id)} title="Añadir tarea">
                        <Plus size={16} />
                    </button>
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
                            const matchesPriority = filter.priority === 'All' || task.priority === filter.priority;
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

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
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

    const handleDragEnd = (event) => {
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

    return (
        <div className="board-container">
            <DndContext 
                sensors={sensors} 
                collisionDetection={closestCorners} 
                onDragEnd={handleDragEnd}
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
                        />
                    ))}
                </div>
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
        </div>
    );
};

export default Board;
