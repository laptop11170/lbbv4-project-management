import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Project } from '@/types';
import { ExternalLink, CheckCircle, XCircle } from 'lucide-react';
import { ProjectChat } from '@/components/common/ProjectChat';

interface ReviewDialogProps {
    isOpen: boolean;
    onClose: () => void;
    project: Project | null;
    onApprove: (projectId: string) => void;
    onReject: (projectId: string, reason: string) => void;
}

export function ReviewDialog({ isOpen, onClose, project, onApprove, onReject }: ReviewDialogProps) {
    const [rejectReason, setRejectReason] = useState('');
    const [isRejecting, setIsRejecting] = useState(false);

    if (!project) return null;

    const handleRejectClick = () => {
        if (!isRejecting) {
            setIsRejecting(true);
        } else {
            // Confirm rejection
            if (!rejectReason) return alert("Please provide a reason for rejection.");
            onReject(project.id, rejectReason);
            setRejectReason('');
            setIsRejecting(false);
            onClose();
        }
    };

    const handleApproveClick = () => {
        onApprove(project.id);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { setIsRejecting(false); onClose(); } }}>
            <DialogContent className="sm:max-w-[900px]"> {/* Increased width for Chat */}
                <DialogHeader>
                    <DialogTitle>Internal Quality Review</DialogTitle>
                    <DialogDescription>
                        Review the editor's submission before sending to the client.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                    {/* Left: Video & Actions */}
                    <div className="space-y-4">
                        <div className="aspect-video bg-black rounded-lg flex items-center justify-center text-white/50 text-sm">
                            {project.deliverable_link ? (
                                <span>Video Player Loading... ({project.deliverable_link})</span>
                            ) : (
                                <span>Preview Not Available</span>
                            )}
                        </div>

                        <div className="p-4 bg-zinc-50 border rounded-md">
                            <div className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-1">Deliverable Link</div>
                            <div className="flex items-center gap-2">
                                <a href={project.deliverable_link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate flex-1 block font-medium">
                                    {project.deliverable_link}
                                </a>
                                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => window.open(project.deliverable_link, '_blank')}>
                                    <ExternalLink className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        {isRejecting && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                <Label className="text-red-600">Rejection Reason (Internal Note)</Label>
                                <Textarea
                                    placeholder="What needs to be fixed?"
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    className="border-red-200 focus-visible:ring-red-500"
                                />
                            </div>
                        )}
                    </div>

                    {/* Right: Discussion */}
                    <div className="border rounded-lg overflow-hidden flex flex-col h-[500px]">
                        <ProjectChat
                            projectId={project.id}
                            currentUser={{ id: 'u_manager_1', name: 'Sarah Manager', role: 'MANAGER', email: '' } as any}
                            className="h-full border-0"
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:justify-between items-center">
                    <Button variant="outline" onClick={() => { setIsRejecting(false); onClose(); }}>Cancel</Button>

                    <div className="flex gap-2 w-full sm:w-auto justify-end">
                        <Button
                            variant={isRejecting ? "destructive" : "secondary"}
                            onClick={handleRejectClick}
                            className={isRejecting ? "" : "text-red-600 hover:bg-red-50 hover:text-red-700"}
                        >
                            {isRejecting ? "Confirm Rejection" : "Reject & Request Changes"}
                        </Button>

                        {!isRejecting && (
                            <Button onClick={handleApproveClick} className="bg-green-600 hover:bg-green-700">
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Approve
                            </Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
