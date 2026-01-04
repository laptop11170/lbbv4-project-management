import React, { useState, useEffect } from 'react';
import { User, Project } from '@/types';
import { mockDB } from '@/lib/mock-db';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Plus, ExternalLink, RefreshCw, LogIn, Settings, MessageSquare } from 'lucide-react';
import { NewProjectDialog } from '@/components/client/NewProjectDialog';

interface ClientDetailViewProps {
    client: User;
    onBack: () => void;
    onLoginAsClient: () => void;
    onChat: () => void; // New callback
}

export function ClientDetailView({ client, onBack, onLoginAsClient, onChat, onViewProject }: ClientDetailViewProps & { onViewProject: (p: Project) => void }) {
    const [stats, setStats] = useState({ active: 0, completed: 0 });
    const [clientProjects, setClientProjects] = useState<Project[]>([]);
    const [credits, setCredits] = useState(client.credits_limit || 0);
    const [isUpdating, setIsUpdating] = useState(false);
    const [newProjectOpen, setNewProjectOpen] = useState(false);

    // Refresh local data
    const refresh = async () => {
        const allProjects = await mockDB.getProjects();
        const filtered = allProjects.filter(p => p.client_id === client.id);

        // Sort by newest
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        setClientProjects(filtered);
        setStats({
            active: filtered.filter(p => p.status !== 'COMPLETED').length,
            completed: filtered.filter(p => p.status === 'COMPLETED').length
        });

        // Re-fetch user to get explicit credits if changed
        // const updatedUser = await mockDB.getUser(client.id); // If we had getUser
    };

    useEffect(() => {
        refresh();
    }, [client.id]);

    const handleUpdateCredits = async () => {
        setIsUpdating(true);
        try {
            await mockDB.updateUser(client.id, { credits_limit: credits });
            alert("Credits updated successfully.");
        } catch (e) {
            alert("Failed to update credits.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleCreateProject = async (projectData: any) => {
        // This will be called by NEW Project Dialog
        // We need to inject the client_id since Manager is creating it
        await mockDB.createProject({
            ...projectData,
            client_id: client.id
        });
        refresh();
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={onBack} className="pl-0 hover:pl-2 transition-all">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Directory
                </Button>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={onChat}>
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Message Client
                    </Button>
                    <Button variant="outline" onClick={onLoginAsClient} className="border-purple-200 text-purple-700 hover:bg-purple-50">
                        <LogIn className="w-4 h-4 mr-2" />
                        Log in as {client.name}
                    </Button>
                </div>
            </div>

            {/* Header / Info Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2">
                    <CardHeader className="flex flex-row items-center gap-4 pb-2">
                        <Avatar className="w-16 h-16 border-2 border-zinc-100">
                            <AvatarImage src={client.avatar} />
                            <AvatarFallback>{client.name[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle className="text-2xl">{client.name}</CardTitle>
                            <CardDescription>{client.email}</CardDescription>
                            <div className="flex gap-2 mt-2">
                                <Badge variant="secondary">Active Projects: {stats.active}</Badge>
                                <Badge variant="secondary">Completed: {stats.completed}</Badge>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="mt-4 pt-4 border-t flex gap-8">
                            <div>
                                <Label className="text-xs text-muted-foreground uppercase">Rate (Short)</Label>
                                <div className="font-mono">{client.credit_settings?.cost_short || 0.5} Credits</div>
                            </div>
                            <div>
                                <Label className="text-xs text-muted-foreground uppercase">Rate (Long)</Label>
                                <div className="font-mono">{client.credit_settings?.cost_long || 1.0} Credits</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Credit Management */}
                <Card className="bg-zinc-50/50 border-zinc-200">
                    <CardHeader>
                        <CardTitle className="text-base">Credit Management</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Total Credits Available</Label>
                            <div className="flex gap-2">
                                <Input
                                    type="number"
                                    value={credits}
                                    onChange={(e) => setCredits(Number(e.target.value))}
                                    className="bg-white"
                                />
                                <Button size="icon" variant="outline" onClick={handleUpdateCredits} disabled={isUpdating}>
                                    <RefreshCw className={`w-4 h-4 ${isUpdating ? 'animate-spin' : ''}`} />
                                </Button>
                            </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                            Used: {client.credits_used} credits
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Projects List */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Project History</CardTitle>
                        <CardDescription>Manage all videos for this client.</CardDescription>
                    </div>
                    <Button onClick={() => setNewProjectOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Create Project
                    </Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {clientProjects.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No projects found.</TableCell>
                                </TableRow>
                            )}
                            {clientProjects.map(p => (
                                <TableRow key={p.id} className="cursor-pointer hover:bg-zinc-50 transition-colors" onClick={() => onViewProject(p)}>
                                    <TableCell className="font-medium">{p.title}</TableCell>
                                    <TableCell><Badge variant="outline" className="text-xs">{p.video_type || 'N/A'}</Badge></TableCell>
                                    <TableCell><Badge variant="secondary">{p.status}</Badge></TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); onViewProject(p); }}>
                                                Open
                                            </Button>
                                            {/* External Link removed per user request */}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Reuse Create Project Dialog but hijack interactions */}
            <NewProjectDialog
                isOpen={newProjectOpen}
                onClose={() => setNewProjectOpen(false)}
                onSubmit={handleCreateProject}
                currentCredits={credits}
                creditSettings={client.credit_settings || { cost_short: 0.5, cost_long: 1 }}
                clientId={client.id}
                onProjectCreated={() => { refresh(); }}
            />
        </div>
    );
}
