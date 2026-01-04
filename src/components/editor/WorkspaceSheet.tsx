import React, { useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProjectChat } from '@/components/common/ProjectChat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Project } from '@/types';
import { mockDB } from '@/lib/mock-db';
import { ExternalLink, CheckCircle, Clock } from 'lucide-react';
import { FileUpload } from '@/components/file-upload';
import { cn } from '@/lib/utils';

interface WorkspaceSheetProps {
    project: Project | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: () => void;
}

export function WorkspaceSheet({ project, isOpen, onClose, onUpdate }: WorkspaceSheetProps) {
    const [link, setLink] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadMode, setIsUploadMode] = useState(true);

    if (!project) return null;

    const handleSubmit = async () => {
        if (!link) return alert("Please provide a video link.");
        setIsSubmitting(true);
        try {
            await mockDB.updateProject(project.id, {
                deliverable_link: link,
                status: 'INTERNAL_REVIEW'
            });
            onUpdate();
            onClose();
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStartWorking = async () => {
        setIsSubmitting(true);
        try {
            await mockDB.updateProject(project.id, { status: 'EDITING' });
            onUpdate();
            // Keep sheet open
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Sheet open={isOpen} onOpenChange={onClose}>
            <SheetContent className="w-full sm:max-w-[540px] overflow-y-auto p-0 sm:p-6">
                <div className="p-6">
                    <SheetHeader className="mb-6">
                        <div className="flex gap-2 mb-2">
                            <Badge variant="outline">{project.status}</Badge>
                            <Badge className="bg-zinc-900">Due: {new Date(project.due_date).toLocaleDateString()}</Badge>
                        </div>
                        <SheetTitle className="text-xl">{project.title}</SheetTitle>
                        <SheetDescription>
                            Reference the brief below. When finished, paste your Frame.io or Drive link.
                        </SheetDescription>
                    </SheetHeader>

                    <Tabs defaultValue="brief" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-4">
                            <TabsTrigger value="brief">Brief & Assets</TabsTrigger>
                            <TabsTrigger value="chat">Discussion</TabsTrigger>
                        </TabsList>

                        <TabsContent value="brief" className="space-y-6">
                            {/* Brief Section */}
                            <div className="bg-zinc-50 p-4 rounded-lg border text-sm space-y-2">
                                <h4 className="font-semibold text-zinc-700">Client Instructions</h4>
                                <p className="whitespace-pre-wrap text-zinc-600 leading-relaxed">{project.instructions}</p>
                            </div>

                            {/* Assets */}
                            <div>
                                <Button variant="outline" className="w-full justify-between" onClick={() => window.open(project.assets_link, '_blank')}>
                                    Open Raw Assets (Drive)
                                    <ExternalLink className="w-4 h-4 ml-2 opacity-50" />
                                </Button>
                            </div>
                        </TabsContent>

                        <TabsContent value="chat">
                            <ProjectChat
                                projectId={project.id}
                                currentUser={{ id: 'u_editor_1', name: 'Mike Editor', role: 'EDITOR', email: '' } as any} // Mocking
                                className="h-[500px]"
                            />
                        </TabsContent>
                    </Tabs>

                    <div className="h-px bg-zinc-200 my-4" />

                    <div className="space-y-6">
                        {/* Action Logic (kept outside tabs for visibility) */}
                        {project.status === 'ASSIGNED' && (
                            <Button className="w-full py-6 text-lg" onClick={handleStartWorking} disabled={isSubmitting}>
                                <Clock className="w-5 h-5 mr-2" />
                                Start Working
                            </Button>
                        )}

                        {(project.status === 'EDITING' || project.status === 'REVISIONS') && (
                            <div className="space-y-4">
                                <div className="grid gap-2">
                                    <div className="flex items-center justify-between">
                                        <Label>Deliverable</Label>
                                        <div className="flex gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg">
                                            <button
                                                onClick={() => { setLink(''); setIsUploadMode(true); }}
                                                className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", isUploadMode ? "bg-white dark:bg-zinc-700 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                                            >
                                                Upload
                                            </button>
                                            <button
                                                onClick={() => { setLink(''); setIsUploadMode(false); }}
                                                className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", !isUploadMode ? "bg-white dark:bg-zinc-700 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                                            >
                                                Link
                                            </button>
                                        </div>
                                    </div>

                                    {isUploadMode ? (
                                        <FileUpload
                                            endpoint="editorToClient"
                                            value={link}
                                            onChange={(url) => setLink(url || "")}
                                        />
                                    ) : (
                                        <Input
                                            placeholder="https://frame.io/..."
                                            value={link}
                                            onChange={e => setLink(e.target.value)}
                                        />
                                    )}
                                    <p className="text-[10px] text-muted-foreground">Paste the link to the rendered video for internal review.</p>
                                </div>
                                <Button className="w-full bg-green-600 hover:bg-green-700" onClick={handleSubmit} disabled={isSubmitting}>
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Submit for Internal Review
                                </Button>
                            </div>
                        )}

                        {project.status === 'INTERNAL_REVIEW' && (
                            <div className="text-center p-8 bg-orange-50 rounded-lg border border-orange-200 text-orange-800">
                                Waiting for Manager Approval.
                            </div>
                        )}
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
