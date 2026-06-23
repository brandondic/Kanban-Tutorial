import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js/auto';

const DashboardModal = ({ data, onClose }) => {
    const burndownRef = useRef(null);
    const leadTimeRef = useRef(null);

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

    useEffect(() => {
        let burndownChart = null;
        let leadTimeChart = null;

        // 1. Calcular Datos del Gráfico de Quemado (Burndown)
        const now = new Date();
        const labels = [];
        const actualData = [];
        const idealData = [];
        const allTasks = [];
        data.columns.forEach(c => allTasks.push(...c.tasks));

        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            labels.push(d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));
            const dayEnd = d.setHours(23, 59, 59, 999);
            // Tarea creada antes o durante el día actual de la iteración, y no completada aún o completada después del fin de este día
            actualData.push(allTasks.filter(t => {
                const taskIdStr = String(t.id || '');
                const taskCreated = t.createdAt || (taskIdStr.startsWith('task_') ? Number(taskIdStr.replace('task_', '')) : null) || Date.now();
                return taskCreated <= dayEnd && (!t.completedAt || t.completedAt > dayEnd);
            }).length);
        }

        const initialTotal = actualData[0] || allTasks.length;
        for (let i = 0; i < 7; i++) {
            idealData.push(Math.max(0, initialTotal - (initialTotal / 6) * i));
        }

        if (burndownRef.current) {
            const ctx = burndownRef.current.getContext('2d');
            burndownChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        { 
                            label: 'Tareas Pendientes', 
                            data: actualData, 
                            borderColor: '#6366f1', 
                            backgroundColor: 'rgba(99, 102, 241, 0.1)', 
                            fill: true, 
                            tension: 0.4,
                            borderWidth: 2,
                            pointBackgroundColor: '#6366f1'
                        },
                        { 
                            label: 'Línea Ideal', 
                            data: idealData, 
                            borderColor: '#94a3b8', 
                            borderDash: [5, 5], 
                            fill: false,
                            borderWidth: 2,
                            pointRadius: 0
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { 
                        legend: { 
                            labels: { color: 'var(--text-secondary)', font: { family: 'Inter, sans-serif' } } 
                        } 
                    },
                    scales: {
                        y: { 
                            beginAtZero: true, 
                            grid: { color: 'var(--border-color)' },
                            ticks: { color: 'var(--text-secondary)', font: { family: 'Inter, sans-serif' } } 
                        },
                        x: { 
                            grid: { display: false },
                            ticks: { color: 'var(--text-secondary)', font: { family: 'Inter, sans-serif' } } 
                        }
                    }
                }
            });
        }

        // 2. Calcular Datos del Gráfico de Lead Time
        const completedTasks = [];
        data.columns.forEach(c => c.tasks.forEach(t => { if (t.completedAt) completedTasks.push(t); }));
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            last7Days.push(d.toDateString());
        }

        const dataPoints = last7Days.map(dayStr => {
            const tasksOnDay = completedTasks.filter(t => new Date(t.completedAt).toDateString() === dayStr);
            if (tasksOnDay.length === 0) return 0;
            // Calcular diferencia en días: (completado - creado) / ms_por_dia
            const totalDiff = tasksOnDay.reduce((acc, t) => {
                const taskIdStr = String(t.id || '');
                const taskCreated = t.createdAt || (taskIdStr.startsWith('task_') ? Number(taskIdStr.replace('task_', '')) : null) || Date.now();
                return acc + (t.completedAt - taskCreated);
            }, 0);
            return (totalDiff / tasksOnDay.length) / (1000 * 60 * 60 * 24);
        });

        if (leadTimeRef.current) {
            const ctx = leadTimeRef.current.getContext('2d');
            leadTimeChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: last7Days.map(d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })),
                    datasets: [{ 
                        label: 'Días Promedio', 
                        data: dataPoints, 
                        backgroundColor: '#10b981', 
                        borderRadius: 6,
                        hoverBackgroundColor: '#059669'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { 
                        legend: { 
                            labels: { color: 'var(--text-secondary)', font: { family: 'Inter, sans-serif' } } 
                        } 
                    },
                    scales: {
                        y: { 
                            beginAtZero: true, 
                            grid: { color: 'var(--border-color)' },
                            ticks: { color: 'var(--text-secondary)', font: { family: 'Inter, sans-serif' } } 
                        },
                        x: { 
                            grid: { display: false },
                            ticks: { color: 'var(--text-secondary)', font: { family: 'Inter, sans-serif' } } 
                        }
                    }
                }
            });
        }

        return () => {
            if (burndownChart) burndownChart.destroy();
            if (leadTimeChart) leadTimeChart.destroy();
        };
    }, [data]);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content glass analytics-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Métricas y Analíticas del Tablero</h2>
                    <button className="close-button" onClick={onClose}>&times;</button>
                </div>
                <div className="modal-body">
                    <div className="chart-section">
                        <h3>Gráfico de Quemado (Burndown Chart)</h3>
                        <p className="chart-hint">Indica el total de tareas pendientes a lo largo de la última semana y la tendencia ideal de finalización.</p>
                        <div className="chart-container">
                            <canvas ref={burndownRef}></canvas>
                        </div>
                    </div>
                    <div className="chart-section">
                        <h3>Tiempo de Ciclo (Lead Time)</h3>
                        <p className="chart-hint">Muestra el promedio de días transcurridos desde que se crearon las tareas hasta que pasaron a la columna Completado, agrupado por el día de finalización.</p>
                        <div className="chart-container">
                            <canvas ref={leadTimeRef}></canvas>
                        </div>
                    </div>
                </div>
                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                    <button className="btn btn-secondary" onClick={onClose}>Cerrar Dashboard</button>
                </div>
            </div>
        </div>
    );
};

export default DashboardModal;
