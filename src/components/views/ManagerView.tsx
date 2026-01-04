"use client";
import React, { useEffect, useState } from 'react';
import { mockDB } from '@/lib/mock-db';
import { User, Project } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AssignmentDialog } from '@/components/manager/AssignmentDialog';
import { ReviewDialog } from '@/components/manager/ReviewDialog';
import { ManagerProjectDetail } from '@/components/manager/ManagerProjectDetail';

import { ClientDetailView } from '@/components/manager/ClientDetailView';
import ClientView from '@/components/views/ClientView';



import { ModeToggle } from '@/components/mode-toggle';
import { ArrowLeft, Search, Filter, Plus, Users, MessageSquare, LayoutDashboard } from 'lucide-react';
import { CommunicationsView } from '@/components/views/CommunicationsView';

interface ManagerViewProps {
    viewingAsUserId?: string;
}

export default function ManagerView({ viewingAsUserId }: ManagerViewProps) {
    const [clients, setClients] = useState<User[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [editors, setEditors] = useState<{ user: User, activeCount: number }[]>([]);

    // State for Views
    const [viewingClientId, setViewingClientId] = useState<string | null>(null); // "God Mode"
    const [inspectingClient, setInspectingClient] = useState<User | null>(null); // Detail View

    // Communications Integration
    const [viewMode, setViewMode] = useState<'dashboard' | 'messages'>('dashboard');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [targetChannelId, setTargetChannelId] = useState<string | null>(null);

    // Dialogs
    const [addClientOpen, setAddClientOpen] = useState(false);
    const [assignDialogOpen, setAssignDialogOpen] = useState(false);
    const [reviewDialogOpen, setReviewDialogOpen] = useState(false);

    // Selection
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);
    const [detailProject, setDetailProject] = useState<Project | null>(null);

    const [totalUnread, setTotalUnread] = useState(0);

    // Data Loading
    const refreshData = async () => {
        let user;
        try {
            if (viewingAsUserId) {
                user = await mockDB.getUserById(viewingAsUserId);
            } else {
                // Fetch "current" manager - in real app from Auth. 
                // Here, get the first one if we don't have a specific ID.
                const managers = await mockDB.getAllManagers();
                user = managers[0];
            }

            if (!user) {
                console.error("Manager user not found!");
                // Fallback attempt to get ANY manager to prevent white screen
                const managers = await mockDB.getAllManagers();
                if (managers.length > 0) user = managers[0];
            }

            if (user) {
                setCurrentUser(user);
            }
        } catch (e) {
            console.error("Error refreshing manager data", e);
        }

        if (!user) return; // Exit if still no user

        const [allClients, allProjects, allEditors] = await Promise.all([
            mockDB.getClients(),
            mockDB.getProjects(),
            mockDB.getAllEditors()
        ]);

        // Filter Clients: Only those assigned to ME
        const myClients = allClients.filter(client => client.assigned_manager_id === user.id);
        setClients(myClients);

        // Filter Projects: Assigned to ME or my clients
        // 1. Projects I manage directly
        // 2. Projects from my clients (even if not explicitly assigned? logic check)
        // Sticking to explicit assignment for now
        const myProjects = allProjects.filter(proj =>
            proj.manager_id === user.id ||
            (proj.client_id && myClients.some(cl => cl.id === proj.client_id))
        );
        setProjects(myProjects);

        // Editor Stats
        // For each editor, count active tasks in MY projects
        const stats = allEditors.map(editor => {
            const activeCount = myProjects.filter(proj =>
                proj.editor_id === editor.id &&
                proj.status !== 'COMPLETED' &&
                proj.status !== 'REQUESTED'
            ).length;
            return { user: editor, activeCount };
        });
        setEditors(stats);

        // Auto-assign Logic check (run once on load/refresh)
        // If I have new projects assigned to me (or unassigned/requested from my clients), I might want to act
        // But let's leave auto-assign implicit for now or just visual

        const unread = await mockDB.getTotalUnreadCount(user.id);
        setTotalUnread(unread);


        // --- Auto-Assign Logic (>12h Unassigned) ---
        const now = new Date();
        let autoAssignedCount = 0;

        for (const project of myProjects) {
            if (project.status === 'REQUESTED') {
                const created = new Date(project.created_at);
                const diffHours = (now.getTime() - created.getTime()) / (1000 * 60 * 60);

                if (diffHours > 12) {
                    // Find available editor (lowest active count)
                    // If tie, pick first (could be random)
                    const sortedEditors = [...stats].sort((a, b) => a.activeCount - b.activeCount);
                    const bestEditor = sortedEditors[0];

                    if (bestEditor) {
                        try {
                            console.log(`Auto-assigning project ${project.id} to ${bestEditor.user.name}`);
                            await mockDB.updateProject(project.id, {
                                status: 'ASSIGNED',
                                editor_id: bestEditor.user.id,
                                editor_deadline: new Date(now.getTime() + 36 * 60 * 60 * 1000).toISOString(), // Default 36h
                                editor_hours_allocated: 36
                            });
                            await mockDB.addComment({
                                project_id: project.id,
                                author_id: 'u_manager_1', // System/Manager action
                                content: `Auto-assigned to ${bestEditor.user.name} due to >12h inactivity.`,
                                channel_id: project.id,
                                is_internal: true
                            });
                            autoAssignedCount++;
                        } catch (err) {
                            console.error("Auto-assign failed", err);
                        }
                    }
                }
            }
        }

        // If we assigned anything, refresh again to update UI
        if (autoAssignedCount > 0) {
            // Re-fetch project list to reflect changes without infinite loop (since status changed)
            const [newProjects] = await Promise.all([mockDB.getProjects()]);
            setProjects(newProjects);
        }
    };

    useEffect(() => {
        refreshData();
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

    // ... (getClientStats kept helper)
    const getClientStats = (clientId: string) => {
        const clientProjects = projects.filter(p => p.client_id === clientId && p.status !== 'COMPLETED');
        const unassigned = clientProjects.filter(p => p.status === 'REQUESTED').length;
        const approvalNeeded = clientProjects.filter(p => p.status === 'INTERNAL_REVIEW').length;
        return { totalActive: clientProjects.length, unassigned, approvalNeeded };
    };

    // --- Action Handlers ---
    const handleChatWithClient = (client: User) => {
        if (!currentUser) return;
        const channelId = `dm_${client.id}_${currentUser.id}`;
        setTargetChannelId(channelId);
        setViewMode('messages');
        setInspectingClient(null);
    };

    const handleOpenAssign = (project: Project) => {
        setSelectedProject(project);
        setAssignDialogOpen(true);
    };

    const handleAssignConfirm = async (editorId: string, deadline?: string, hours?: number, overrideCost?: number) => {
        if (selectedProject) {
            // 1. Determine final cost
            const project = await mockDB.getProjectById(selectedProject.id);
            if (!project) return;

            const finalCost = overrideCost !== undefined ? overrideCost : (project.cost || 0);

            // 2. Deduct Credits from Client using final cost
            const clients = await mockDB.getClients();
            const client = clients.find(c => c.id === project.client_id);

            if (client) {
                const newUsed = (client.credits_used || 0) + finalCost;
                await mockDB.updateUser(client.id, { credits_used: newUsed });
            }

            // 3. Assign Project & Update Cost
            await mockDB.updateProject(selectedProject.id, {
                status: 'ASSIGNED',
                editor_id: editorId,
                editor_deadline: deadline,
                editor_hours_allocated: hours,
                cost: finalCost
            });
            setAssignDialogOpen(false);
            refreshData();
        }
    };

    const handleOpenReview = (project: Project) => {
        handleOpenDetail(project);
    };

    const handleOpenDetail = (project: Project) => {
        setDetailProject(project);
        setDetailOpen(true);
    };

    const handleApprove = async (projectId: string) => {
        await mockDB.updateProject(projectId, { status: 'CLIENT_REVIEW' });
        setReviewDialogOpen(false);
        refreshData();
    };

    const handleReject = async (projectId: string, reason: string) => {
        await mockDB.addComment({
            project_id: projectId,
            author_id: 'u_manager_1',
            content: `Internal Rejection: ${reason}`,
            channel_id: projectId // Use project ID as channel ID for project comments
        });
        await mockDB.updateProject(projectId, { status: 'REVISIONS' });
        setReviewDialogOpen(false);
        refreshData();
    };

    // --- VIEW LOGIC ---

    // Determine the content to render inside the stable root
    let content;

    if (viewMode === 'messages' && currentUser) {
        content = (
            <CommunicationsView
                key="manager-communications"
                currentUser={currentUser}
                onBack={() => { setViewMode('dashboard'); setTargetChannelId(null); }}
                targetChannelId={targetChannelId}
            />
        );
    } else if (viewingClientId) {
        content = (
            <div key="manager-god-mode" className="relative">
                <div className="bg-zinc-900 text-white p-2 flex items-center justify-between sticky top-0 z-50 shadow-md">
                    <div className="flex items-center gap-4">
                        <Button size="sm" variant="secondary" onClick={() => setViewingClientId(null)}>
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Return to Manager View
                        </Button>
                        <span className="font-mono text-sm">GOD MODE: Viewing as {clients.find(c => c.id === viewingClientId)?.name}</span>
                    </div>
                    <div className="text-xs text-zinc-400">Controls injected via Overlay</div>
                </div>
                <div className="pointer-events-auto">
                    <ClientView viewingAsClientId={viewingClientId} />
                </div>
            </div>
        );
    } else if (inspectingClient) {
        content = (
            <div key="manager-client-detail" className="min-h-screen bg-zinc-50/50 p-8">
                <div className="max-w-6xl mx-auto">
                    <ClientDetailView
                        client={inspectingClient}
                        onBack={() => setInspectingClient(null)}
                        onLoginAsClient={() => setViewingClientId(inspectingClient.id)}
                        onViewProject={handleOpenDetail}
                        onChat={() => handleChatWithClient(inspectingClient)}
                    />
                </div>
            </div>
        );
    } else {
        content = (
            <div key="manager-dashboard" className="min-h-screen bg-zinc-50/50 p-8">
                <div className="max-w-6xl mx-auto space-y-8">
                    {/* ... (Existing Dashboard Content) ... */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-8">
                            <div>
                                <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
                                <p className="text-muted-foreground">Overview of all client operations.</p>
                            </div>

                            {/* Nav */}
                            <div className="flex gap-1 bg-zinc-100 p-1 rounded-lg">
                                <Button variant="secondary" size="sm" className="shadow-sm">
                                    <LayoutDashboard className="w-4 h-4 mr-2" />
                                    Dashboard
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setViewMode('messages')} className="relative">
                                    <MessageSquare className="w-4 h-4 mr-2" />
                                    Messages
                                    {totalUnread > 0 && (
                                        <Badge variant="destructive" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                                            {totalUnread}
                                        </Badge>
                                    )}
                                </Button>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Button onClick={() => setAddClientOpen(true)}>
                                <Users className="w-4 h-4 mr-2" />
                                Add Client
                            </Button>
                            <ModeToggle />
                        </div>
                    </div>

                    {/* Stats Cards Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Active Projects</CardTitle></CardHeader>
                            <CardContent><div className="text-2xl font-bold">{projects.filter(p => p.status !== 'COMPLETED').length}</div></CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-amber-600">Pending Assignment</CardTitle></CardHeader>
                            <CardContent><div className="text-2xl font-bold">{projects.filter(p => p.status === 'REQUESTED').length}</div></CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-purple-600">Approvals Needed</CardTitle></CardHeader>
                            <CardContent><div className="text-2xl font-bold">{projects.filter(p => p.status === 'INTERNAL_REVIEW').length}</div></CardContent>
                        </Card>
                    </div>

                    {/* Client Directory */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Client Directory</CardTitle>
                            <div className="relative w-64">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Search clients..." className="pl-8" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="min-w-[200px]">Client Name</TableHead>
                                            <TableHead className="whitespace-nowrap">Credits</TableHead>
                                            <TableHead className="whitespace-nowrap">Active Projects</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {clients.map(client => {
                                            const stats = getClientStats(client.id);
                                            return (
                                                <TableRow key={client.id} className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50" onClick={() => setInspectingClient(client)}>
                                                    <TableCell className="font-medium">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8">
                                                                <AvatarImage src={client.avatar} />
                                                                <AvatarFallback>{client.name[0]}</AvatarFallback>
                                                            </Avatar>
                                                            {client.name}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{client.credits_used} / {client.credits_limit}</TableCell>
                                                    <TableCell>{stats.totalActive}</TableCell>
                                                    <TableCell>
                                                        <div className="flex gap-2">
                                                            {stats.unassigned > 0 && <Badge variant="secondary" className="text-amber-600 bg-amber-50 hover:bg-amber-100">{stats.unassigned} New Requests</Badge>}
                                                            {stats.approvalNeeded > 0 && <Badge variant="secondary" className="text-purple-600 bg-purple-50 hover:bg-purple-100">{stats.approvalNeeded} To Review</Badge>}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button variant="ghost" size="sm">Manage</Button>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Inbox Area */}
                    <div className="grid grid-cols-1 gap-6">
                        {/* Unassigned Projects (Quick Access) */}
                        {projects.some(p => p.status === 'REQUESTED') && (
                            <Card className="border-amber-200 bg-amber-50/30">
                                <CardHeader>
                                    <CardTitle className="text-amber-700">Inbox: Unassigned Requests</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow><TableHead className="min-w-[150px]">Project</TableHead><TableHead>Client</TableHead><TableHead>Type</TableHead><TableHead>Created</TableHead><TableHead>Action</TableHead></TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {projects.filter(p => p.status === 'REQUESTED').map(p => (
                                                    <TableRow key={p.id} className="cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-900/10" onClick={() => handleOpenDetail(p)}>
                                                        <TableCell className="font-medium">{p.title}</TableCell>
                                                        <TableCell>{clients.find(c => c.id === p.client_id)?.name}</TableCell>
                                                        <TableCell><Badge variant="outline" className="text-xs bg-white/50">{p.video_type || 'SHORT'}</Badge></TableCell>
                                                        <TableCell className="text-muted-foreground text-xs">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                                                        <TableCell>
                                                            <Button size="sm" onClick={(e) => { e.stopPropagation(); handleOpenAssign(p); }}>Assign Editor</Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Approvals Needed Inbox */}
                        {projects.some(p => p.status === 'INTERNAL_REVIEW') && (
                            <Card className="border-purple-200 bg-purple-50/30">
                                <CardHeader>
                                    <CardTitle className="text-purple-700">Inbox: Ready for Review</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow><TableHead className="min-w-[150px]">Project</TableHead><TableHead>Client</TableHead><TableHead>Submitted</TableHead><TableHead>Action</TableHead></TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {projects.filter(p => p.status === 'INTERNAL_REVIEW').map(p => (
                                                    <TableRow key={p.id} className="cursor-pointer hover:bg-purple-50 dark:hover:bg-purple-900/10" onClick={() => handleOpenDetail(p)}>
                                                        <TableCell className="font-medium">{p.title}</TableCell>
                                                        <TableCell>{clients.find(c => c.id === p.client_id)?.name}</TableCell>
                                                        <TableCell className="text-muted-foreground text-xs">{new Date(p.updated_at).toLocaleDateString()}</TableCell>
                                                        <TableCell>
                                                            <Button size="sm" variant="default" className="bg-purple-600 hover:bg-purple-700" onClick={(e) => { e.stopPropagation(); handleOpenDetail(p); }}>Review Video</Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="contents" id="manager-view-root">
            {content}

            <AssignmentDialog
                open={assignDialogOpen}
                onOpenChange={setAssignDialogOpen}
                project={selectedProject}
                editors={editors.map(e => e.user)}
                onConfirm={handleAssignConfirm}
            />

            <ReviewDialog
                isOpen={reviewDialogOpen}
                onClose={() => setReviewDialogOpen(false)}
                project={selectedProject}
                onApprove={handleApprove}
                onReject={handleReject}
            />

            <ManagerProjectDetail
                isOpen={detailOpen}
                onClose={() => setDetailOpen(false)}
                project={detailProject}
                onUpdate={refreshData}
            />
        </div>
    );
}
