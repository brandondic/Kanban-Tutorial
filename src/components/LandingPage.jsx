import React from 'react';
import { useKanban } from '../context/KanbanContext';
import '../styles/LandingPage.css';

const LandingPage = () => {
    const { setAuthMode, supabase } = useKanban();

    const handleGoogleLogin = async () => {
        if (!supabase) return;
        try {
            await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin
                }
            });
        } catch (error) {
            console.error('Login error:', error);
        }
    };

    const handleGuestLogin = () => {
        localStorage.setItem('kanban_auth_mode', 'guest');
        setAuthMode('guest');
    };

    return (
        <section className="landing-page">
            <div className="landing-hero">
                <div className="hero-content">
                    <h1 className="hero-title">Gestiona tus proyectos con <span>Kanban Tutorial</span></h1>
                    <p className="hero-subtitle">Visualiza tu flujo de trabajo, elimina cuellos de botella y organiza tus ideas en tiempo real con la metodología ágil más intuitiva.</p>
                    
                    <div className="auth-card glass landing-auth">
                        <h3>Comienza ahora - Es Gratis</h3>
                        <div className="auth-options">
                            <button 
                                className="auth-btn google-btn" 
                                onClick={handleGoogleLogin}
                                disabled={!supabase}
                                style={!supabase ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
                                title={!supabase ? "Conexión a la nube no disponible" : "Iniciar sesión con Google"}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                </svg>
                                Entrar con Google {!supabase && "(No disponible)"}
                            </button>
                            <div className="auth-divider">
                                <span>o continuar sin cuenta</span>
                            </div>
                            <button className="auth-btn guest-btn" onClick={handleGuestLogin}>
                                Explorar como Invitado
                            </button>
                            <p className="auth-hint" style={{ textAlign: 'center', paddingTop: '10px' }}>
                                En modo invitado, los datos se guardan en tu navegador local.
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="hero-image-wrapper">
                    <div className="floating-kanban glass">
                        <div className="fk-col fk-todo">
                            <div className="fk-header">Por Hacer</div>
                            <div className="fk-card">Planificar diseño</div>
                            <div className="fk-card">Reunión de equipo</div>
                        </div>
                        <div className="fk-col fk-progress">
                            <div className="fk-header">En Progreso</div>
                            <div className="fk-card" style={{ borderLeftColor: 'var(--primary-color)' }}>Integrar Base de Datos</div>
                        </div>
                        <div className="fk-col fk-done">
                            <div className="fk-header">Completado</div>
                            <div className="fk-card" style={{ borderLeftColor: 'var(--success-color)' }}>Lanzamiento P1</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="landing-features">
                <div className="section-header">
                    <h2>¿Por qué usar Kanban?</h2>
                    <p>Una metodología visual para el trabajo moderno</p>
                </div>
                <div className="features-grid">
                    <div className="feature-card glass">
                        <div className="f-icon">📍</div>
                        <h3>Kanban a grandes rasgos</h3>
                        <p>Kanban es una palabra japonesa que significa "tarjeta visual". Sirve para mapear y visualizar el flujo de tu trabajo, mejorando la transparencia y revelando cuellos de botella.</p>
                    </div>
                    <div className="feature-card glass">
                        <div className="f-icon">🚦</div>
                        <h3>Límites e Indicadores</h3>
                        <p>Te enseña a limitar las tareas "en progreso" para que tu cerebro y tu equipo se concentren en terminar, no solo en empezar.</p>
                    </div>
                    <div className="feature-card glass">
                        <div className="f-icon">🤝</div>
                        <h3>Colaboración Mágica</h3>
                        <p>Usa etiquetas de colores y colabora en tiempo real. Verás cuando alguien mueva o complete una de tus tarjetas.</p>
                    </div>
                </div>
            </div>

            <footer className="landing-footer">
                <div className="footer-content">
                    <p>&copy; 2026 Kanban Tutorial. Todos los derechos reservados.</p>
                </div>
            </footer>
        </section>
    );
};

export default LandingPage;
