"use client";
import React, { useEffect, useState } from 'react';
import { mockDB } from '@/lib/mock-db';
import { Project, User } from '@/types';
import { CommunicationsView } from '@/components/views/CommunicationsView';
import { ProjectCard } from '@/components/client/ProjectCard';
import { NewProjectDialog } from '@/components/client/NewProjectDialog';
import { Loader2, MessageSquare, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ClientViewProps {
    viewingAsClientId?: string;
}

export default function ClientView({ viewingAsClientId }: ClientViewProps) {
    const [totalUnread, setTotalUnread] = useState(0);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'dashboard' | 'messages'>('dashboard');
    const [targetChannelId, setTargetChannelId] = useState<string | null>(null);

    const init = async () => {
        try {
            let user: User;
            if (viewingAsClientId) {
                // God Mode: Fetch specific client
                const allClients = await mockDB.getClients();
                const target = allClients.find(c => c.id === viewingAsClientId);
                if (!target) throw new Error("Client not found");
                user = target;
            } else {
                // Normal Login
                user = await mockDB.getCurrentUser('CLIENT');
            }

            setCurrentUser(user);
            const unread = await mockDB.getTotalUnreadCount(user.id);
            setTotalUnread(unread);

            const allProjects = await mockDB.getProjects();
            // Filter for this client (SSOT: view is filtered)
            setProjects(allProjects.filter(p => p.client_id === user.id).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    // ...

    // ...

    useEffect(() => {
        init();
    }, []);

    // Poll for unread messages
    useEffect(() => {
        if (!currentUser) return;
        const interval = setInterval(async () => {
            const unread = await mockDB.getTotalUnreadCount(currentUser.id);
            setTotalUnread(unread);
        }, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    const handleProjectUpdate = (updated: Project) => {
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
    };

    const handleNewProject = (newProject: Project) => {
        setProjects(prev => [newProject, ...prev]);
    };

    const handleChatWithManager = () => {
        if (!currentUser) return;
        setTargetChannelId(`dm_${currentUser.id}_manager`);
        setViewMode('messages');
    };

    if (isLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
    if (!currentUser) return <div>Error loading user.</div>;

    // Full screen view for messages
    let content;

    if (viewMode === 'messages') {
        content = (
            <CommunicationsView
                key="communications-view"
                currentUser={currentUser}
                onBack={() => { setViewMode('dashboard'); setTargetChannelId(null); }}
                targetChannelId={targetChannelId}
            />
        );
    } else {
        content = (
            <div key="client-dashboard" className="min-h-screen bg-gray-50/50">
                <header className="bg-background border-b sticky top-0 z-10 transition-all">
                    <div className="container mx-auto max-w-5xl px-4 h-16 flex items-center justify-between">
                        <div className="flex items-center gap-8">
                            <div className="font-semibold text-xl tracking-tight">Unified<span className="text-muted-foreground">Studio</span></div>

                            {/* Navigation Tabs */}
                            <nav className="hidden md:flex items-center gap-1">
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setViewMode('dashboard')}
                                    className="bg-zinc-100"
                                >
                                    <LayoutDashboard className="w-4 h-4 mr-2" />
                                    Dashboard
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setViewMode('messages')}
                                    className="relative"
                                >
                                    <MessageSquare className="w-4 h-4 mr-2" />
                                    Messages
                                    {totalUnread > 0 && (
                                        <Badge variant="destructive" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                                            {totalUnread}
                                        </Badge>
                                    )}
                                </Button>
                            </nav>
                        </div>

                        <div className="flex items-center gap-6">
                            {/* Credits Counter */}
                            <div className="flex flex-col items-end">
                                <span className="text-xs text-muted-foreground uppercase tracking-widest font-medium">Credits</span>
                                <span className="text-sm font-semibold">{(currentUser.credits_limit || 0) - (currentUser.credits_used || 0)} Available</span>
                            </div>

                            {/* Avatar */}
                            <div className="h-8 w-8 rounded-full bg-zinc-200 overflow-hidden border">
                                <img src={currentUser.avatar} alt="Avatar" className="h-full w-full object-cover" />
                            </div>
                        </div>
                    </div>
                </header>

                <main className="container mx-auto max-w-3xl px-4 py-12">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">Your Orders</h1>
                            <p className="text-muted-foreground">Track the status of your video requests in real-time.</p>
                        </div>

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={handleChatWithManager}>
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Chat with Manager
                            </Button>
                            <NewProjectDialog
                                clientId={currentUser.id}
                                onProjectCreated={handleNewProject}
                                currentCredits={(currentUser.credits_limit || 0) - (currentUser.credits_used || 0)}
                                creditSettings={currentUser.credit_settings || { cost_short: 0.5, cost_long: 1 }}
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        {projects.length === 0 ? (
                            <div className="text-center py-20 border-2 border-dashed rounded-xl bg-zinc-50">
                                <div className="text-muted-foreground mb-4">No active projects.</div>
                                <NewProjectDialog
                                    clientId={currentUser.id}
                                    onProjectCreated={handleNewProject}
                                    currentCredits={(currentUser.credits_limit || 0) - (currentUser.credits_used || 0)}
                                    creditSettings={currentUser.credit_settings || { cost_short: 0.5, cost_long: 1 }}
                                />
                            </div>
                        ) : (
                            projects.map(project => (
                                <ProjectCard key={project.id} project={project} onUpdate={handleProjectUpdate} />
                            ))
                        )}
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="contents" id="client-view-root">
            {content}
        </div>
    );
}
