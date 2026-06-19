const getSafeConfig = () => {
    const config = { url: '', key: '' };
    try {
        if (typeof window !== 'undefined' && window.CONFIG) {
            config.url = window.CONFIG.SUPABASE_URL || '';
            config.key = window.CONFIG.SUPABASE_ANON_KEY || '';
        }
    } catch (e) { }
    return config;
};

const _CONF = getSafeConfig();
const SUPABASE_URL = _CONF.url;
const SUPABASE_ANON_KEY = _CONF.key;

export class SupabaseService {
    static instance;

    constructor() {
        if (typeof supabase !== 'undefined' && SUPABASE_URL && SUPABASE_ANON_KEY) {
            try {
                this.client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
                    auth: {
                        flowType: 'pkce',
                        detectSessionInUrl: true,
                        autoRefreshToken: true,
                        persistSession: true
                    }
                });
            } catch (e) {
                console.warn("Supabase initialization failed:", e);
                this.client = null;
            }
        } else {
            this.client = null;
        }
    }

    static getInstance() {
        if (!SupabaseService.instance) {
            SupabaseService.instance = new SupabaseService();
        }
        return SupabaseService.instance;
    }

    async signInWithGoogle() {
        if (!this.client) return;
        const origin = window.location.origin;
        const isLocal = origin === 'null' || origin.startsWith('file');
        const redirectUrl = isLocal ? undefined : origin + '/';

        const { error } = await this.client.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: redirectUrl,
                queryParams: {
                    access_type: 'offline',
                    prompt: 'consent'
                }
            }
        });
        if (error) throw error;
    }

    async signOut() {
        if (!this.client) return;
        await this.client.auth.signOut();
        localStorage.removeItem('kanban_auth_mode');
        window.location.reload();
    }

    async getUser() {
        if (!this.client) return null;
        try {
            const { data: { user } } = await this.client.auth.getUser();
            return user;
        } catch (e) {
            return null;
        }
    }

    async saveBoard(data) {
        const user = await this.getUser();
        if (!user || !this.client) return null;

        const shareId = data.shareId || Math.random().toString(36).substring(2, 15);

        // 1. Guardar el tablero en la tabla 'boards'
        const { error: boardError } = await this.client
            .from('boards')
            .upsert({
                user_id: user.id,
                data: { ...data, shareId },
                share_id: shareId,
                title: 'Kanban Tutorial - Mi Tablero'
            }, { onConflict: 'user_id' });

        if (boardError) {
            console.error("Error saving board:", boardError);
            return null;
        }

        // 2. Registrar/Actualizar el acceso en 'kanban_shares'
        const { data: boardData } = await this.client
            .from('boards')
            .select('id')
            .eq('user_id', user.id)
            .single();

        if (boardData) {
            const { error: shareError } = await this.client
                .from('kanban_shares')
                .upsert({
                    board_id: boardData.id,
                    share_id: shareId,
                    is_available: true
                });

            if (shareError) {
                console.error("Error saving share access:", shareError);
                return null;
            }
        }

        return shareId;
    }

    async loadBoard() {
        const user = await this.getUser();
        if (!user || !this.client) return null;

        const { data, error } = await this.client
            .from('boards')
            .select('data, share_id')
            .eq('user_id', user.id)
            .maybeSingle();

        if (error) {
            console.error("Error loading from Supabase:", error);
            return null;
        }
        return data ? { ...data.data, shareId: data.share_id } : null;
    }

    async loadSharedBoard(shareId) {
        if (!this.client) return null;

        const { data: shareData, error: shareError } = await this.client
            .from('kanban_shares')
            .select('board_id')
            .eq('share_id', shareId)
            .eq('is_available', true)
            .maybeSingle();

        if (shareError || !shareData) {
            console.error("Share not found or unavailable");
            return null;
        }

        const { data: boardData, error: boardError } = await this.client
            .from('boards')
            .select('data')
            .eq('id', shareData.board_id)
            .maybeSingle();

        if (boardError) {
            console.error("Error loading shared board data:", boardError);
            return null;
        }
        return boardData ? boardData.data : null;
    }

    // --- REALTIME COLLABORATION ---
    initRealtime(boardCallback) {
        if (!this.client) return null;

        const channel = this.client.channel('kanban-room', {
            config: { presence: { key: 'user' } }
        });

        channel
            .on('presence', { event: 'sync' }, () => {
                const state = channel.presenceState();
                boardCallback('presence', state);
            })
            .on('broadcast', { event: 'board-update' }, ({ payload }) => {
                boardCallback('update', payload);
            })
            .subscribe(async (status) => {
                if (status === 'SUBSCRIBED') {
                    const user = await this.getUser();
                    if (user) {
                        await channel.track({
                            user: {
                                name: user.user_metadata?.full_name || user.email,
                                avatar: user.user_metadata?.avatar_url,
                                color: '#' + Math.floor(Math.random()*16777215).toString(16)
                            }
                        });
                    }
                }
            });

        return channel;
    }

    async broadcastUpdate(data) {
        if (!this.client) return;
        const channel = this.client.channel('kanban-room');
        await channel.send({
            type: 'broadcast',
            event: 'board-update',
            payload: data
        });
    }


    async loadSharedBoard(shareId) {
        if (!this.client) return null;
        const { data, error } = await this.client
            .from('boards')
            .select('data')
            .eq('share_id', shareId)
            .maybeSingle();

        if (error) {
            console.error("Error loading shared board:", error);
            return null;
        }
        return data ? data.data : null;
    }
}
