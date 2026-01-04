import React, { useState } from 'react';
import { Project, ProjectStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Timeline } from './Timeline';
import { ChevronDown, ChevronUp, Download, CheckCircle, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { mockDB } from '@/lib/mock-db';
import { ProjectChat } from '@/components/common/ProjectChat';

interface ProjectCardProps {
    project: Project;
    onUpdate: (project: Project) => void;
}

export function ProjectCard({ project, onUpdate }: ProjectCardProps) {
    const [expanded, setExpanded] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleApprove = async () => {
        if (!confirm("Are you sure you want to approve this video?")) return;
        setIsProcessing(true);
        try {
            const updated = await mockDB.updateProject(project.id, { status: 'COMPLETED' });
            onUpdate(updated);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRequestRevisions = async () => {
        const feedback = prompt("Please provide your feedback for revisions:");
        if (!feedback) return;

        setIsProcessing(true);
        try {
            // 1. Add feedback comment
            await mockDB.addComment({
                project_id: project.id,
                author_id: project.client_id,
                content: feedback,
            });
            // 2. Update status
            const updated = await mockDB.updateProject(project.id, { status: 'REVISIONS' });
            onUpdate(updated);
        } finally {
            setIsProcessing(false);
        }
    };

    const statusColors: Record<ProjectStatus, string> = {
        'REQUESTED': 'bg-zinc-100 text-zinc-600 border-zinc-200',
        'ASSIGNED': 'bg-blue-50 text-blue-600 border-blue-200',
        'EDITING': 'bg-purple-50 text-purple-600 border-purple-200',
        'INTERNAL_REVIEW': 'bg-orange-50 text-orange-600 border-orange-200',
        'CLIENT_REVIEW': 'bg-green-50 text-green-600 border-green-200',
        'REVISIONS': 'bg-red-50 text-red-600 border-red-200',
        'COMPLETED': 'bg-zinc-900 text-white border-zinc-900',
    };

    return (
        <Card className={cn("transition-all duration-200 border-l-4", expanded ? "shadow-md" : "hover:shadow-sm", {
            'border-l-zinc-300': project.status === 'REQUESTED',
            'border-l-blue-500': project.status === 'ASSIGNED',
            'border-l-purple-500': project.status === 'EDITING',
            'border-l-green-500': project.status === 'CLIENT_REVIEW' || project.status === 'COMPLETED',
            'border-l-red-500': project.status === 'REVISIONS',
        })}>
            <CardHeader className="p-4 cursor-pointer select-none" onClick={() => setExpanded(!expanded)}>
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3">
                            <CardTitle className="text-base font-semibold text-foreground/90">{project.title}</CardTitle>
                            <Badge variant="outline" className={cn("font-medium", statusColors[project.status])}>
                                {project.status.replace('_', ' ')}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                            Due: {format(new Date(project.due_date), 'MMM d, yyyy')}
                            {project.deliverable_link && (
                                <span className="text-blue-600 flex items-center gap-1">
                                    • Video Attached
                                </span>
                            )}
                        </p>
                    </div>
                    <div>
                        {expanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
                    </div>
                </div>
            </CardHeader>

            {/* Expanded Content */}
            {expanded && (
                <CardContent className="p-0 border-t bg-zinc-50/50">
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Left: Timeline */}
                        <div>
                            <h4 className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wider">Project Status</h4>
                            <Timeline status={project.status} />
                        </div>

                        {/* Right: Actions or Details */}
                        <div className="space-y-6">

                            {/* Project Chat */}
                            <div>
                                <h4 className="text-sm font-semibold mb-2 text-muted-foreground uppercase tracking-wider">Discussion</h4>
                                <ProjectChat
                                    projectId={project.id}
                                    currentUser={{ id: project.client_id, name: 'Client', role: 'CLIENT', email: '' } as any}
                                    className="h-[400px]"
                                />
                            </div>

                            <div>
                                <h4 className="text-sm font-semibold mb-2 text-muted-foreground">Info</h4>
                                <p className="text-sm text-foreground/80 leading-relaxed mb-4">{project.instructions}</p>
                                <a href={project.assets_link} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                                    View Raw Assets
                                </a>
                            </div>

                            {/* Review Interface (Only if Client Review or Completed) */}
                            {(project.status === 'CLIENT_REVIEW' || project.status === 'COMPLETED') && (
                                <div className="bg-background rounded-lg border p-4 shadow-sm">
                                    <div className="aspect-video bg-black rounded mb-3 flex items-center justify-center text-white/50 text-sm">
                                        {project.deliverable_link ? (
                                            <span>Video Player Loading... ({project.deliverable_link})</span>
                                        ) : (
                                            <span>Preview Not Available</span>
                                        )}
                                    </div>

                                    {project.status === 'CLIENT_REVIEW' && (
                                        <div className="flex gap-2">
                                            <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={handleApprove} disabled={isProcessing}>
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                Approve & Download
                                            </Button>
                                            <Button variant="outline" className="flex-1" onClick={handleRequestRevisions} disabled={isProcessing}>
                                                <MessageSquare className="w-4 h-4 mr-2" />
                                                Request Revisions
                                            </Button>
                                        </div>
                                    )}

                                    {project.status === 'COMPLETED' && (
                                        <Button className="w-full" variant="secondary">
                                            <Download className="w-4 h-4 mr-2" />
                                            Download Final Video
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            )}
        </Card>
    );
}
