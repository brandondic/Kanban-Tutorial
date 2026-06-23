import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, X, Award } from 'lucide-react';
import '../styles/TutorialTour.css';

const steps = [
    {
        title: "¡Bienvenido a Kanban! 🎓",
        content: "Kanban es una palabra japonesa que significa 'tarjeta visual'. Es una metodología ágil diseñada para visualizar tu trabajo, limitar el trabajo en progreso (WIP) y maximizar la eficiencia.",
        target: "body",
        position: "center"
    },
    {
        title: "Las Columnas del Flujo 📋",
        content: "El tablero se divide en columnas que representan las fases de tu trabajo. Por defecto tienes: 'Por Hacer' (tareas pendientes), 'En Progreso' (tareas activas) y 'Completado' (tareas terminadas). El objetivo es mover las tareas de izquierda a derecha.",
        target: ".column-header",
        position: "top"
    },
    {
        title: "Tarjetas de Tarea 📇",
        content: "Cada tarea se representa con una tarjeta. Las tarjetas contienen el título, la descripción, responsables, subtareas y etiquetas. ¡Haz doble clic en una tarjeta existente para editar sus detalles o cambiar su color pastel!",
        target: ".task-card",
        position: "right"
    },
    {
        title: "Limitar el WIP (Trabajo en Progreso) 🚦",
        content: "En la cabecera de cada columna verás un contador de tareas. Uno de los secretos fundamentales de Kanban es limitar cuántas tareas tienes 'En Progreso' al mismo tiempo para enfocarte en TERMINAR en lugar de empezar.",
        target: ".column-count",
        position: "bottom"
    },
    {
        title: "Añadir Nuevas Tareas ➕",
        content: "Haz clic en el botón '+' de la cabecera de una columna para añadir una nueva tarea directamente. Escribe el título de forma rápida e inline y presiona Enter o haz clic en 'Añadir'.",
        target: ".add-task-btn",
        position: "bottom"
    },
    {
        title: "Exportar y Métricas 📊",
        content: "Usa el nuevo botón 'Exportar' para descargar el tablero como Excel, JSON o Imagen PNG. También puedes pulsar 'Métricas' para ver gráficos en tiempo real como el Burndown o el Lead Time.",
        target: ".header-tools",
        position: "bottom"
    },
    {
        title: "¡Enhorabuena! 🎉",
        content: "Has completado la guía del tablero y aprendido las bases de la metodología Kanban. ¡Ahora estás listo para organizar tus proyectos de manera ágil y visual! ¡Mucho éxito!",
        target: "body",
        position: "center",
        isFinal: true
    }
];

const TutorialTour = ({ onClose }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [coords, setCoords] = useState(null);

    const step = steps[currentStep];

    // 1. Bloqueo de scroll del body y control de Escape
    useEffect(() => {
        const originalStyle = window.getComputedStyle(document.body).overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                localStorage.setItem('kanban_tutorial_completed', 'true');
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

    // 2. Ejecutar scrollIntoView UNA sola vez por paso
    useEffect(() => {
        const scrollTarget = () => {
            if (step.target === 'body') return;
            const element = document.querySelector(step.target);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        };

        const timer = setTimeout(scrollTarget, 50);
        return () => clearTimeout(timer);
    }, [currentStep, step.target]);

    // 3. Seguimiento y cálculo reactivo de las coordenadas (Viewport-based)
    useEffect(() => {
        const updateCoords = () => {
            if (step.target === 'body') {
                setCoords(null);
                return;
            }
            const element = document.querySelector(step.target);
            if (element) {
                const rect = element.getBoundingClientRect();
                setCoords({
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    height: rect.height
                });
            } else {
                setCoords(null);
            }
        };

        updateCoords();

        // Escuchadores de eventos
        window.addEventListener('resize', updateCoords);
        // capture: true permite interceptar scroll en contenedores internos como .board o .task-list
        window.addEventListener('scroll', updateCoords, { capture: true, passive: true });

        // Animación suave durante el scroll (bucle de 1.2s para acompañar la transición smooth)
        let rafId;
        const startTime = performance.now();
        const animate = (time) => {
            updateCoords();
            if (time - startTime < 1200) {
                rafId = requestAnimationFrame(animate);
            }
        };
        rafId = requestAnimationFrame(animate);

        // ResizeObserver para cambios de tamaño dinámicos en el elemento objetivo
        let resizeObserver;
        const targetEl = step.target !== 'body' ? document.querySelector(step.target) : null;
        if (targetEl && typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => {
                updateCoords();
            });
            resizeObserver.observe(targetEl);
        }

        return () => {
            window.removeEventListener('resize', updateCoords);
            window.removeEventListener('scroll', updateCoords, { capture: true });
            cancelAnimationFrame(rafId);
            if (resizeObserver) {
                resizeObserver.disconnect();
            }
        };
    }, [currentStep, step.target]);

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            localStorage.setItem('kanban_tutorial_completed', 'true');
            onClose();
        }
    };

    const handlePrev = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleSkip = () => {
        localStorage.setItem('kanban_tutorial_completed', 'true');
        onClose();
    };

    // Estilos del popover basados en las coordenadas relativas al viewport (fixed)
    const getPopoverStyle = () => {
        if (!coords) {
            return {
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 10001
            };
        }

        const margin = 16;
        const popoverWidth = 350;
        let top = coords.top + coords.height + margin;
        let left = coords.left + (coords.width / 2) - (popoverWidth / 2);

        // Control de límites de pantalla
        if (top + 200 > window.innerHeight) {
            top = coords.top - 220 - margin; // Mostrar arriba si no cabe abajo
            if (top < 10) top = 10;
        }
        if (left < 10) left = 10;
        if (left + popoverWidth > window.innerWidth) left = window.innerWidth - popoverWidth - 10;

        return {
            position: 'fixed',
            top: `${top}px`,
            left: `${left}px`,
            width: `${popoverWidth}px`,
            zIndex: 10001
        };
    };

    return (
        <div className="tour-wrapper">
            {/* Spotlight Reflector */}
            {coords && (
                <div 
                    className="tour-spotlight" 
                    style={{
                        position: 'fixed',
                        top: `${coords.top - 6}px`,
                        left: `${coords.left - 6}px`,
                        width: `${coords.width + 12}px`,
                        height: `${coords.height + 12}px`
                    }}
                />
            )}

            {/* Capa de fondo oscuro */}
            <div className="tour-overlay" onClick={handleSkip} />

            {/* Cartel explicativo */}
            <div className="tour-popover glass" style={getPopoverStyle()}>
                <div className="tour-popover-header">
                    <h4>{step.title}</h4>
                    <button className="tour-close" onClick={handleSkip} title="Saltar Tutorial">
                        <X size={16} />
                    </button>
                </div>
                <div className="tour-popover-body">
                    {step.isFinal ? (
                        <div style={{ textAlign: 'center', marginBottom: '0.75rem' }}>
                            <Award size={48} style={{ color: 'var(--warning)', animation: 'pulse 2s infinite' }} />
                        </div>
                    ) : null}
                    <p>{step.content}</p>
                </div>
                <div className="tour-popover-footer">
                    <span className="tour-steps-count">{currentStep + 1} de {steps.length}</span>
                    <div className="tour-nav-buttons">
                        {currentStep > 0 && (
                            <button className="btn btn-secondary btn-sm" onClick={handlePrev}>
                                <ChevronLeft size={14} /> Atrás
                            </button>
                        )}
                        <button className="btn btn-primary btn-sm" onClick={handleNext}>
                            {step.isFinal ? "¡Entendido!" : "Siguiente"} <ChevronRight size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TutorialTour;
