import React, { useState } from 'react';
import { useKanban } from '../context/KanbanContext';
import '../styles/Board.css';
import TaskModal from './TaskModal';
import {
    DndContext,

    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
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

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        borderLeft: task.color ? `4px solid ${task.color}` : 'none',
        backgroundColor: task.color ? `${task.color}15` : 'var(--bg-surface)',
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
            {dateHtml}
            {progressHtml}
            {task.tags && task.tags.length > 0 && (
                <div className="task-tags">
                    {task.tags.map((tag, i) => <span key={i} className="tag">{tag}</span>)}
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

const Board = ({ filter }) => {
    const { data, setData, persistData, user } = useKanban();
    const [editingTask, setEditingTask] = useState(null);
    const [editingColId, setEditingColId] = useState(null);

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
        const title = prompt('Título de la tarea:');
        if (!title) return;
        
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        newData.columns[colIndex].tasks.push({
            id: 'task_' + Date.now(),
            title,
            description: '',
            priority: 'Low',
            tags: [],
            createdAt: Date.now(),
            completedAt: colIndex === newData.columns.length - 1 ? Date.now() : undefined
        });
        setData(newData);
        persistData(newData);
    };

    const handleDeleteTask = (colId, taskId) => {
        if (!confirm('¿Eliminar tarea?')) return;
        const newData = { ...data };
        const colIndex = newData.columns.findIndex(c => c.id === colId);
        newData.columns[colIndex].tasks = newData.columns[colIndex].tasks.filter(t => t.id !== taskId);
        setData(newData);
        persistData(newData);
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
                collisionDetection={closestCenter} 
                onDragEnd={handleDragEnd}
            >
                <div className="board">
                    {data.columns.map(col => (
                        <div key={col.id} className="column" id={col.id}>
                            <div className="column-header">
                                <div className="column-title">
                                    <span>{col.title}</span>
                                    <span className="column-count">{col.tasks.length}</span>
                                </div>
                                <div className="column-header-actions">
                                    <button className="col-btn add-task-btn" onClick={() => handleAddTask(col.id)}>+</button>
                                </div>
                            </div>
                            <SortableContext 
                                items={col.tasks.map(t => t.id)} 
                                strategy={verticalListSortingStrategy}
                            >
                                <div className="task-list">
                                    {col.tasks
                                        .filter(task => {
                                            const matchesPriority = filter.priority === 'All' || task.priority === filter.priority;
                                            const matchesSearch = !filter.search || 
                                                task.title.toLowerCase().includes(filter.search.toLowerCase()) || 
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
        </div>
    );
};


export default Board;
