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
                                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" width="20" />
                                Entrar con Google {!supabase && "(No disponible)"}
                            </button>
                            <div className="auth-divider">
                                <span>o continuar sin cuenta</span>
                            </div>
                            <button className="auth-btn guest-btn" onClick={handleGuestLogin}>
                                <span>🚀</span> Explorar como Invitado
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
