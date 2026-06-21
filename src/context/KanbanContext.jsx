import React, { createContext, useContext, useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

let supabase = null;
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    try {
        supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (e) {
        console.error('Error creating Supabase client:', e);
    }
}

const KanbanContext = createContext();

const DEFAULT_BOARD = {
    columns: [
        { id: 'todo', title: 'Por Hacer', tasks: [] },
        { id: 'in-progress', title: 'En Progreso', tasks: [] },
        { id: 'done', title: 'Completado', tasks: [] }
    ]
};

export const KanbanProvider = ({ children }) => {
    const [data, setData] = useState(DEFAULT_BOARD);
    const [user, setUser] = useState(null);
    const [authMode, setAuthMode] = useState(localStorage.getItem('kanban_auth_mode') || null);
    const [loading, setLoading] = useState(true);
    const [theme, setTheme] = useState(localStorage.getItem('kanban_theme') || 'light');

    useEffect(() => {
        if (theme === 'light') {
            document.body.classList.add('light-mode');
        } else {
            document.body.classList.remove('light-mode');
        }
        localStorage.setItem('kanban_theme', theme);
    }, [theme]);

    const logout = async () => {
        try {
            if (authMode === 'google' && supabase) {
                await supabase.auth.signOut();
            }
        } catch (e) {
            console.error('Error during signOut:', e);
        }
        // Limpiar estado y redirigir a Landing Page
        localStorage.removeItem('kanban_auth_mode');
        setAuthMode(null);
        setUser(null);
    };

    const loadLocalData = () => {
        const stored = localStorage.getItem('kanban_data');
        try {
            return stored ? JSON.parse(stored) : DEFAULT_BOARD;
        } catch (e) {
            console.error('Error parsing local data:', e);
            return DEFAULT_BOARD;
        }
    };

    const loadBoard = async (userId) => {
        if (!supabase) return DEFAULT_BOARD;
        try {
            const { data: boardData, error } = await supabase
                .from('boards')
                .select('data')
                .eq('user_id', userId)
                .maybeSingle();
            
            if (error) {
                console.error('Error loading board:', error);
                return DEFAULT_BOARD;
            }
            return boardData && boardData.data ? boardData.data : DEFAULT_BOARD;
        } catch (e) {
            console.error('Exception in loadBoard:', e);
            return DEFAULT_BOARD;
        }
    };

    // Cargar datos de invitado inmediatamente cuando cambia el modo de autenticación
    useEffect(() => {
        if (authMode === 'guest') {
            setData(loadLocalData());
        }
    }, [authMode]);

    useEffect(() => {
        const initAuth = async () => {
            if (!supabase) {
                const savedMode = localStorage.getItem('kanban_auth_mode') || 'guest';
                setAuthMode(savedMode);
                setLoading(false);
                return;
            }
            try {
                const sessionPromise = supabase.auth.getSession();
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Timeout connecting to Supabase')), 3000)
                );
                
                const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]);
                
                if (session) {
                    setUser(session.user);
                    setAuthMode('google');
                    const boardData = await loadBoard(session.user.id);
                    setData(boardData);
                } else {
                    const savedMode = localStorage.getItem('kanban_auth_mode');
                    setAuthMode(savedMode || null);
                }
            } catch (e) {
                console.error('Exception or timeout in initAuth:', e);
                const savedMode = localStorage.getItem('kanban_auth_mode') || 'guest';
                setAuthMode(savedMode);
            } finally {
                setLoading(false);
            }
        };

        initAuth();

        if (supabase) {
            const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
                const currentUser = session?.user || null;
                setUser(currentUser);
                if (session) {
                    const currentMode = 'google';
                    setAuthMode(currentMode);
                    loadBoard(session.user.id).then(setData);
                } else {
                    const savedMode = localStorage.getItem('kanban_auth_mode');
                    setAuthMode(savedMode || null);
                }
            });

            return () => subscription.unsubscribe();
        }
    }, []);

    const persistData = async (newData) => {
        setData(newData);
        if (authMode === 'guest' || !supabase || !user) {
            localStorage.setItem('kanban_data', JSON.stringify(newData));
        } else if (user && supabase) {
            try {
                await supabase.from('boards').upsert({
                    user_id: user.id,
                    data: newData,
                    title: 'Mi Tablero React'
                }, { onConflict: 'user_id' });
            } catch (e) {
                console.error('Error persisting data to Supabase:', e);
            }
        }
    };

    return (
        <KanbanContext.Provider value={{ 
            data, setData, user, setUser, authMode, setAuthMode, persistData, loading, supabase, theme, setTheme, logout 
        }}>
            {children}
        </KanbanContext.Provider>
    );
};

export const useKanban = () => useContext(KanbanContext);
