import { User, Project, Comment, ActivityLog, ProjectStatus } from '@/types';
import { supabase } from '@/lib/supabase';
import { addDays } from 'date-fns';

// Helper to map Supabase profile to App User type
const mapProfileToUser = (profile: any): User => ({
    id: profile.id,
    name: profile.full_name || profile.email.split('@')[0],
    email: profile.email,
    role: profile.role,
    avatar: profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`,
    credits_limit: profile.credits_limit,
    credits_used: profile.credits_used,
    credit_settings: {
        cost_short: profile.credit_cost_short ?? 0.5,
        cost_long: profile.credit_cost_long ?? 1.0,
    },
    assigned_manager_id: profile.assigned_manager_id,
});

class MockDBService {
    // --- Users ---
    async getCurrentUser(role: 'CLIENT' | 'MANAGER' | 'EDITOR' | 'SUPER_ADMIN'): Promise<User> {
        // Mock Auth: Fetch the first user with this role
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', role)
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("Error fetching user", error);
            throw error;
        }

        if (!data) {
            // Fallback: If no user exists (e.g. empty DB), should we create one?
            // Or throw?
            // Let's throw for now, suggesting seeding is needed.
            throw new Error(`No user found with role ${role}. Did you run the seed script?`);
        }
        return mapProfileToUser(data);
    }

    async getAllUsers(): Promise<User[]> {
        const { data, error } = await supabase.from('profiles').select('*');
        if (error) throw error;
        return data ? data.map(mapProfileToUser) : [];
    }

    async getAllEditors(): Promise<User[]> {
        const { data, error } = await supabase.from('profiles').select('*').eq('role', 'EDITOR');
        if (error) throw error;
        return data ? data.map(mapProfileToUser) : [];
    }

    async getAllManagers(): Promise<User[]> {
        const { data, error } = await supabase.from('profiles').select('*').eq('role', 'MANAGER');
        if (error) throw error;
        return data ? data.map(mapProfileToUser) : [];
    }

    async getClients(): Promise<User[]> {
        const { data, error } = await supabase.from('profiles').select('*').eq('role', 'CLIENT');
        if (error) throw error;
        return data ? data.map(mapProfileToUser) : [];
    }

    async createUser(data: Partial<User> & { role: 'CLIENT' | 'MANAGER' | 'EDITOR' }): Promise<User> {
        const { data: profile, error } = await supabase
            .from('profiles')
            .insert({
                role: data.role,
                email: data.email || `new${data.role}_${Date.now()}@local.com`,
                full_name: data.name || 'New User',
                avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${(data.name || 'User').replace(' ', '')}`,
                credits_limit: data.credits_limit ?? 0,
                credits_used: 0,
                credit_cost_short: data.credit_settings?.cost_short ?? 0.5,
                credit_cost_long: data.credit_settings?.cost_long ?? 1.0,
                assigned_manager_id: data.assigned_manager_id
            })
            .select()
            .single();

        if (error) throw error;
        return mapProfileToUser(profile);
    }

    async addClient(clientData: { name: string, email: string, credits_limit: number, settings: { cost_short: number, cost_long: number } }): Promise<User> {
        return this.createUser({
            role: 'CLIENT',
            name: clientData.name,
            email: clientData.email,
            credits_limit: clientData.credits_limit,
            credit_settings: clientData.settings
        });
    }

    async updateUser(userId: string, updates: Partial<User>): Promise<User> {
        const updatePayload: any = {};
        if (updates.name) updatePayload.full_name = updates.name;
        if (updates.email) updatePayload.email = updates.email;
        if (updates.credits_limit !== undefined) updatePayload.credits_limit = updates.credits_limit;
        if (updates.credits_used !== undefined) updatePayload.credits_used = updates.credits_used;
        if (updates.credit_settings) {
            updatePayload.credit_cost_short = updates.credit_settings.cost_short;
            updatePayload.credit_cost_long = updates.credit_settings.cost_long;
        }
        if (updates.role) updatePayload.role = updates.role;

        const { data, error } = await supabase
            .from('profiles')
            .update(updatePayload)
            .eq('id', userId)
            .select()
            .single();

        if (error) throw error;
        return mapProfileToUser(data);
    }

    // --- Projects ---
    async getProjects(): Promise<Project[]> {
        const { data, error } = await supabase
            .from('projects')
            .select(`
                *,
                versions:project_versions(*)
            `)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return (data || []) as Project[];
    }

    async getProjectById(id: string): Promise<Project | undefined> {
        const { data, error } = await supabase
            .from('projects')
            .select(`
                *,
                versions:project_versions(*)
            `)
            .eq('id', id)
            .maybeSingle();

        if (error || !data) return undefined;
        return data as Project;
    }

    async createProject(data: Omit<Project, 'id' | 'created_at' | 'updated_at' | 'status'> & { status?: ProjectStatus }): Promise<Project> {
        // 1. Fetch Client to get settings
        const { data: client } = await supabase.from('profiles').select('*').eq('id', data.client_id).single();
        if (!client) throw new Error("Client not found");

        const cost = data.video_type === 'LONG'
            ? (client.credit_cost_long ?? 1)
            : (client.credit_cost_short ?? 0.5);

        const { data: project, error } = await supabase
            .from('projects')
            .insert({
                title: data.title,
                video_type: data.video_type,
                instructions: data.instructions,
                assets_link: data.assets_link,
                due_date: data.due_date,
                status: data.status || 'REQUESTED',
                client_id: data.client_id,
                manager_id: data.manager_id,
                editor_id: data.editor_id,
                cost: cost
            })
            .select()
            .single();

        if (error) throw error;

        await this.logActivity(project.id, data.client_id, "Created project");

        return { ...project, versions: [] } as Project;
    }

    async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
        // Strip out nested fields like 'versions' if passed
        const { versions, ...cleanUpdates } = updates;

        const { data, error } = await supabase
            .from('projects')
            .update({
                ...cleanUpdates,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .select(`
                *,
                versions:project_versions(*)
            `)
            .single();

        if (error) throw error;

        if (updates.status) {
            await this.logActivity(id, 'SYSTEM', `Status changed to ${updates.status}`);
        }

        return data as Project;
    }

    async addProjectVersion(projectId: string, version: { name: string, url: string }): Promise<Project> {
        const { error } = await supabase
            .from('project_versions')
            .insert({
                project_id: projectId,
                name: version.name,
                url: version.url,
                status: 'PENDING'
            });

        if (error) throw error;

        await this.updateProject(projectId, { deliverable_link: version.url });
        await this.logActivity(projectId, 'SYSTEM', `Added new version: ${version.name}`);

        return this.getProjectById(projectId) as Promise<Project>;
    }

    // --- Channels & Communications ---
    async markChannelAsRead(userId: string, channelId: string): Promise<void> {
        console.warn("markChannelAsRead not fully implemented in DB schema yet");
    }

    async getTotalUnreadCount(userId: string): Promise<number> {
        return 0; // WIP
    }

    async getChannels(userId: string): Promise<import('@/types').Channel[]> {
        // Fetch channels this user is a participant of
        const { data: participations, error } = await supabase
            .from('channel_participants')
            .select('channel_id, channels(*)')
            .eq('user_id', userId);

        if (error || !participations) return [];

        const channels: any[] = [];

        for (const part of participations) {
            const ch = part.channels as any;
            if (!ch) continue;

            // Fetch participants
            const { data: parts } = await supabase
                .from('channel_participants')
                .select('user_id, profiles(*)')
                .eq('channel_id', ch.id);

            const participants = parts?.map((p: any) => mapProfileToUser(p.profiles)) || [];

            channels.push({
                id: ch.id,
                type: ch.type,
                name: ch.name || participants.find(u => u.id !== userId)?.name || 'Chat',
                participants,
                unread_count: 0
            });
        }

        return channels;
    }

    // --- Comments ---
    async getComments(channelId: string): Promise<Comment[]> {
        const { data, error } = await supabase
            .from('comments')
            .select('*')
            .eq('channel_id', channelId)
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data as Comment[];
    }

    async addComment(comment: Omit<Comment, 'id' | 'created_at' | 'channel_id' | 'is_internal'> & { project_id?: string, channel_id?: string, is_internal?: boolean }): Promise<Comment> {
        const channelId = comment.channel_id || comment.project_id;
        if (!channelId) throw new Error("Channel ID required");

        // Logic for auto-creating channel if it doesn't exist
        const { data: existing } = await supabase.from('channels').select('id').eq('id', channelId).maybeSingle();
        if (!existing) {
            // Create channel
            await supabase.from('channels').insert({
                id: channelId,
                type: 'PROJECT',
            });
            // And add author as participant
            if (comment.author_id) {
                await supabase.from('channel_participants').insert({ channel_id: channelId, user_id: comment.author_id });
            }
        }

        const { data, error } = await supabase
            .from('comments')
            .insert({
                channel_id: channelId,
                author_id: comment.author_id,
                content: comment.content,
                media_url: (comment as any).media_url,
                media_type: (comment as any).media_type,
                is_internal: comment.is_internal || false
            })
            .select()
            .single();

        if (error) throw error;
        return data as Comment;
    }

    // --- Activity Log ---
    async getLogs(projectId?: string): Promise<ActivityLog[]> {
        let query = supabase.from('activity_logs').select('*').order('timestamp', { ascending: false });
        if (projectId) {
            query = query.eq('project_id', projectId);
        }
        const { data, error } = await query;
        if (error) throw error;
        return data as ActivityLog[];
    }

    async logActivity(projectId: string, actorId: string, action: string) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actorId);

        await supabase.from('activity_logs').insert({
            project_id: projectId,
            actor_id: isUuid ? actorId : null,
            action
        });
    }

    async getUserById(id: string): Promise<User | undefined> {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
        if (error || !data) return undefined;
        return mapProfileToUser(data);
    }

    async getUserMessageStats(userId: string): Promise<number> {
        return 0; // Not implemented efficiently in sql yet
    }
}

export const mockDB = new MockDBService();
