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

        // Calcular el máximo del eje Y para el Burndown
        const burndownMax = Math.max(initialTotal, ...actualData, ...idealData);

        if (burndownRef.current) {
            const ctx = burndownRef.current.getContext('2d');
            burndownChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        { 
                            label: 'Tendencia Real', 
                            data: actualData, 
                            borderColor: '#22D3EE', 
                            backgroundColor: 'rgba(34, 211, 238, 0.08)', 
                            fill: true, 
                            tension: 0.3,
                            borderWidth: 3,
                            pointBackgroundColor: '#22D3EE',
                            pointBorderColor: '#fff',
                            pointBorderWidth: 2,
                            pointRadius: 5,
                            pointHoverRadius: 7
                        },
                        { 
                            label: 'Tendencia Ideal', 
                            data: idealData, 
                            borderColor: '#A0AEC0', 
                            borderDash: [5, 5], 
                            fill: false,
                            borderWidth: 2,
                            pointRadius: 0,
                            pointHoverRadius: 0
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false
                    },
                    plugins: { 
                        legend: { 
                            labels: { 
                                color: 'var(--text-secondary)', 
                                font: { family: 'Inter, sans-serif', size: 12 },
                                usePointStyle: true,
                                pointStyle: 'circle',
                                padding: 16
                            } 
                        },
                        tooltip: {
                            backgroundColor: 'rgba(15, 23, 42, 0.92)',
                            titleFont: { family: 'Inter, sans-serif', size: 13, weight: '600' },
                            bodyFont: { family: 'Inter, sans-serif', size: 12 },
                            padding: 12,
                            cornerRadius: 8,
                            borderColor: 'rgba(255,255,255,0.1)',
                            borderWidth: 1,
                            displayColors: false,
                            callbacks: {
                                title: (items) => `Día: ${items[0].label}`,
                                label: (item) => `Tareas Restantes: ${item.raw}`
                            }
                        }
                    },
                    scales: {
                        y: { 
                            beginAtZero: true,
                            min: 0,
                            suggestedMax: burndownMax + 1,
                            grid: { 
                                color: 'rgba(148, 163, 184, 0.1)',
                                drawBorder: false
                            },
                            border: { display: false },
                            ticks: { 
                                color: 'var(--text-secondary)', 
                                font: { family: 'Inter, sans-serif', size: 11 },
                                stepSize: 1,
                                precision: 0,
                                padding: 8
                            },
                            title: {
                                display: true,
                                text: 'Tareas Pendientes',
                                color: 'var(--text-secondary)',
                                font: { family: 'Inter, sans-serif', size: 11, style: 'italic' },
                                padding: { bottom: 8 }
                            }
                        },
                        x: { 
                            grid: { display: false },
                            border: { display: false },
                            ticks: { 
                                color: 'var(--text-secondary)', 
                                font: { family: 'Inter, sans-serif', size: 11 },
                                padding: 8
                            } 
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

        // Calcular el máximo del eje Y para Lead Time
        const leadTimeMax = Math.max(...dataPoints, 1);

        if (leadTimeRef.current) {
            const ctx = leadTimeRef.current.getContext('2d');
            leadTimeChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: last7Days.map(d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })),
                    datasets: [{ 
                        label: 'Lead Time Promedio (días)', 
                        data: dataPoints, 
                        borderColor: '#A855F7',
                        backgroundColor: 'rgba(168, 85, 247, 0.08)',
                        fill: true,
                        tension: 0.3,
                        borderWidth: 3,
                        pointBackgroundColor: '#A855F7',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        pointHoverRadius: 9,
                        pointHoverBackgroundColor: '#C084FC',
                        pointHoverBorderColor: '#fff',
                        pointHoverBorderWidth: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false
                    },
                    plugins: { 
                        legend: { 
                            labels: { 
                                color: 'var(--text-secondary)', 
                                font: { family: 'Inter, sans-serif', size: 12 },
                                usePointStyle: true,
                                pointStyle: 'circle',
                                padding: 16
                            } 
                        },
                        tooltip: {
                            backgroundColor: 'rgba(15, 23, 42, 0.92)',
                            titleFont: { family: 'Inter, sans-serif', size: 13, weight: '600' },
                            bodyFont: { family: 'Inter, sans-serif', size: 12 },
                            padding: 12,
                            cornerRadius: 8,
                            borderColor: 'rgba(255,255,255,0.1)',
                            borderWidth: 1,
                            displayColors: false,
                            callbacks: {
                                title: (items) => `Fecha de Entrega: ${items[0].label}`,
                                label: (item) => `Lead Time Promedio: ${Math.round(item.raw * 10) / 10} días`
                            }
                        }
                    },
                    scales: {
                        y: { 
                            beginAtZero: true,
                            min: 0,
                            suggestedMax: Math.ceil(leadTimeMax) + 1,
                            grid: { 
                                color: 'rgba(148, 163, 184, 0.1)',
                                drawBorder: false
                            },
                            border: { display: false },
                            ticks: { 
                                color: 'var(--text-secondary)', 
                                font: { family: 'Inter, sans-serif', size: 11 },
                                stepSize: 1,
                                precision: 0,
                                padding: 8,
                                callback: (value) => Number.isInteger(value) ? value : ''
                            },
                            title: {
                                display: true,
                                text: '← Más rápido · Días · Más lento →',
                                color: 'var(--text-secondary)',
                                font: { family: 'Inter, sans-serif', size: 11, style: 'italic' },
                                padding: { bottom: 8 }
                            }
                        },
                        x: { 
                            grid: { display: false },
                            border: { display: false },
                            ticks: { 
                                color: 'var(--text-secondary)', 
                                font: { family: 'Inter, sans-serif', size: 11 },
                                padding: 8
                            },
                            title: {
                                display: true,
                                text: 'Fecha de Finalización',
                                color: 'var(--text-secondary)',
                                font: { family: 'Inter, sans-serif', size: 11, style: 'italic' },
                                padding: { top: 8 }
                            }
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
