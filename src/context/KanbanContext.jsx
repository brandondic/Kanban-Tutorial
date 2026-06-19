import React, { createContext, useContext, useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { ToastManager } from '../utils/toast'; // Lo crearemos luego

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const KanbanContext = createContext();

export const KanbanProvider = ({ children }) => {
    const [data, setData] = useState({ columns: [] });
    const [user, setUser] = useState(null);
    const [authMode, setAuthMode] = useState(localStorage.getItem('kanban_auth_mode') || 'guest');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Inicialización de sesión
        const initAuth = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                setUser(session.user);
                setAuthMode('google');
                const boardData = await loadBoard(session.user.id);
                if (boardData) setData(boardData);
            } else {
                const savedMode = localStorage.getItem('kanban_auth_mode');
                setAuthMode(savedMode || 'guest');
                if (savedMode === 'guest') {
                    setData(loadLocalData());
                }
            }
            setLoading(false);
        };

        initAuth();

        // Escuchar cambios de auth
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
            setAuthMode(session ? 'google' : 'guest');
            if (session) loadBoard(session.user.id).then(setData);
        });

        return () => subscription.unsubscribe();
    }, []);

    const loadLocalData = () => {
        const stored = localStorage.getItem('kanban_data');
        return stored ? JSON.parse(stored) : {
            columns: [
                { id: 'todo', title: 'Por Hacer', tasks: [] },
                { id: 'in-progress', title: 'En Progreso', tasks: [] },
                { id: 'done', title: 'Completado', tasks: [] }
            ]
        };
    };

    const loadBoard = async (userId) => {
        const { data: boardData, error } = await supabase
            .from('boards')
            .select('data')
            .eq('user_id', userId)
            .maybeSingle();
        return boardData ? boardData.data : null;
    };

    const persistData = async (newData) => {
        setData(newData);
        if (authMode === 'guest') {
            localStorage.setItem('kanban_data', JSON.stringify(newData));
        } else if (user) {
            await supabase.from('boards').upsert({
                user_id: user.id,
                data: newData,
                title: 'Mi Tablero React'
            }, { onConflict: 'user_id' });
        }
    };

    return (
        <KanbanContext.Provider value={{ 
            data, setData, user, setUser, authMode, setAuthMode, persistData, loading, supabase 
        }}>
            {children}
        </KanbanContext.Provider>
    );
};

export const useKanban = () => useContext(KanbanContext);
