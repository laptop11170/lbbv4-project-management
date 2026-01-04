import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Project, ProjectVersion } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ProjectChat } from '@/components/common/ProjectChat';
import { ExternalLink, CheckCircle, Play, FileVideo, UserCircle, AlertCircle } from 'lucide-react';
import { mockDB } from '@/lib/mock-db';

interface ManagerProjectDetailProps {
    project: Project | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: () => void;
}

export function ManagerProjectDetail({ project, isOpen, onClose, onUpdate }: ManagerProjectDetailProps) {
    const [activeTab, setActiveTab] = useState('review');
    const [selectedVersion, setSelectedVersion] = useState<ProjectVersion | null>(null);
    const [cost, setCost] = useState(project?.cost || 0);

    // Update local cost state when project changes
    React.useEffect(() => {
        if (project) setCost(project.cost || 0);
    }, [project]);

    if (!project) return null;

    // Use selected version or fallback to latest deliverable
    const currentVideoUrl = selectedVersion ? selectedVersion.url : project.deliverable_link;
    const currentVideoName = selectedVersion ? selectedVersion.name : 'Latest Submission';

    const handleSaveCost = async () => {
        await mockDB.updateProject(project.id, { cost });
        onUpdate();
        alert("Project cost updated.");
    };

    const handleApproveAsManager = async () => {
        if (confirm("Approve this video for Client Review?")) {
            await mockDB.updateProject(project.id, { status: 'CLIENT_REVIEW' });
            onUpdate();
            onClose();
        }
    };

    const handleApproveAsClient = async () => {
        if (confirm("Force Approve as Client (God Mode)?")) {
            await mockDB.updateProject(project.id, { status: 'COMPLETED' });
            onUpdate();
            onClose();
        }
    };

    // Fallback versions if array is empty (Mock logic)
    const versions = project.versions && project.versions.length > 0 ? project.versions : [];

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
                <div className="p-6 pb-2 border-b">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <Badge variant="outline">{project.status}</Badge>
                            <Badge className="bg-zinc-100 text-zinc-900 hover:bg-zinc-200">{project.video_type || 'SHORT'} Form</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">ID: {project.id}</div>
                    </div>
                    <DialogTitle className="text-xl">{project.title}</DialogTitle>
                    <DialogDescription className="truncate max-w-[800px]">{project.instructions}</DialogDescription>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Left Column: Video & Controls */}
                    <div className="flex-1 flex flex-col border-r bg-zinc-50/30 overflow-y-auto">
                        <div className="p-6 space-y-6">
                            {/* Video Player Area */}
                            <div className="space-y-2">
                                <div className="aspect-video bg-black rounded-lg flex items-center justify-center relative overflow-hidden group">
                                    {currentVideoUrl ? (
                                        <div className="text-center text-white/50">
                                            <Play className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                            <p>{currentVideoName}</p>
                                            <p className="text-xs mt-1 font-mono">{currentVideoUrl}</p>
                                        </div>
                                    ) : (
                                        <div className="text-white/30 text-sm">No Video Selected</div>
                                    )}
                                </div>
                                <div className="flex justify-between items-center text-sm px-1">
                                    <span className="font-medium text-zinc-700">Now Viewing: {currentVideoName}</span>
                                    {currentVideoUrl && (
                                        <a href={currentVideoUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline flex items-center">
                                            Open External <ExternalLink className="w-3 h-3 ml-1" />
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Version History / Drafts */}
                            <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-3">Version History</h4>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        variant={!selectedVersion ? "secondary" : "outline"}
                                        size="sm"
                                        onClick={() => setSelectedVersion(null)}
                                        className={!selectedVersion ? "bg-zinc-900 text-white hover:bg-zinc-800" : ""}
                                    >
                                        Latest
                                    </Button>

                                    {versions.map((v: any) => (
                                        <Button
                                            key={v.id}
                                            variant={selectedVersion?.id === v.id ? "secondary" : "outline"}
                                            size="sm"
                                            onClick={() => setSelectedVersion(v)}
                                            className={selectedVersion?.id === v.id ? "bg-zinc-900 text-white hover:bg-zinc-800" : ""}
                                        >
                                            {v.name}
                                        </Button>
                                    ))}

                                    {versions.length === 0 && (
                                        <span className="text-xs text-muted-foreground py-2 italic">No previous drafts logged.</span>
                                    )}
                                </div>
                            </div>

                            {/* Metadata */}
                            <div className="bg-white p-4 rounded border text-sm space-y-2">
                                <h4 className="font-semibold">Project Assets</h4>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground truncate max-w-[200px]">{project.assets_link}</span>
                                    <Button variant="ghost" size="sm" onClick={() => window.open(project.assets_link, '_blank')}>
                                        Open Drive
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Chat & Validations */}
                    <div className="w-[400px] flex flex-col bg-white">
                        <Tabs defaultValue="chat" className="flex-1 flex flex-col">
                            <TabsList className="w-full justify-start rounded-none border-b p-0 h-12">
                                <TabsTrigger value="chat" className="flex-1 h-full rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">
                                    Discussion
                                </TabsTrigger>
                                <TabsTrigger value="actions" className="flex-1 h-full rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">
                                    Actions & Status
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="chat" className="flex-1 m-0 p-0 relative">
                                <div className="absolute inset-0">
                                    <ProjectChat
                                        projectId={project.id}
                                        currentUser={{ id: 'u_manager_1', name: 'Sarah Manager', role: 'MANAGER', email: '' } as any}
                                        className="h-full border-none rounded-none"
                                    />
                                </div>
                            </TabsContent>

                            <TabsContent value="actions" className="flex-1 m-0 p-6 space-y-6 bg-zinc-50/50">
                                <div className="space-y-4">
                                    <h3 className="font-medium text-zinc-900">Manager Actions</h3>

                                    {/* Cost Editing (Only if Pending Assignment) */}
                                    {project.status === 'REQUESTED' && (
                                        <div className="bg-white p-4 rounded border space-y-3">
                                            <label className="text-sm font-medium text-muted-foreground">Adjust Credit Cost</label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="number"
                                                    value={cost || 0}
                                                    onChange={(e) => setCost(Number(e.target.value))}
                                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                                />
                                                <Button size="sm" onClick={handleSaveCost} variant="secondary">Save</Button>
                                            </div>
                                            <p className="text-[10px] text-muted-foreground">
                                                Credits will be deducted from the client upon assignment.
                                            </p>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={handleApproveAsManager}
                                                className="flex-1 bg-purple-600 hover:bg-purple-700"
                                                disabled={project.status === 'CLIENT_REVIEW' || project.status === 'COMPLETED'}
                                            >
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                Approve
                                            </Button>
                                            <Button
                                                onClick={async () => {
                                                    const reason = prompt("Reason for rejection:");
                                                    if (reason) {
                                                        await mockDB.addComment({
                                                            project_id: project.id,
                                                            author_id: 'u_manager_1',
                                                            content: `Internal Rejection: ${reason}`,
                                                            channel_id: project.id,
                                                            is_internal: true
                                                        });
                                                        await mockDB.updateProject(project.id, { status: 'REVISIONS' });
                                                        onUpdate();
                                                        onClose();
                                                    }
                                                }}
                                                variant="destructive"
                                                className="flex-1"
                                                disabled={project.status !== 'INTERNAL_REVIEW'}
                                            >
                                                <AlertCircle className="w-4 h-4 mr-2" />
                                                Reject
                                            </Button>
                                        </div>
                                        <p className="text-xs text-muted-foreground px-1">
                                            Approve passes to Client. Reject sends back to Editor.
                                        </p>
                                    </div>

                                    <div className="h-px bg-zinc-200 my-4" />

                                    <h3 className="font-medium text-zinc-900 flex items-center gap-2">
                                        <UserCircle className="w-4 h-4" />
                                        God Mode Actions
                                    </h3>

                                    <div className="space-y-2">
                                        <Button
                                            onClick={handleApproveAsClient}
                                            variant="secondary"
                                            className="w-full justify-start border border-green-200 hover:bg-green-50 text-green-700"
                                            disabled={project.status === 'COMPLETED'}
                                        >
                                            <CheckCircle className="w-4 h-4 mr-2" />
                                            Force Approve (As Client)
                                        </Button>
                                        <p className="text-xs text-muted-foreground px-1">
                                            Simulates Client clicking "Approve". Marks project as COMPLETED.
                                        </p>
                                    </div>
                                </div>
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>

                <DialogFooter className="p-4 border-t bg-zinc-50 flex items-center justify-between sm:justify-between">
                    <div className="text-xs text-muted-foreground">
                        {project.versions?.length || 0} versions on file
                    </div>
                    <Button variant="outline" onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
