import React from 'react';
import { ProjectStatus } from '@/types';
import { cn } from '@/lib/utils';
import { CheckCircle2, Circle, Clock, AlertCircle } from 'lucide-react';

interface TimelineProps {
    status: ProjectStatus;
    className?: string;
}

const STEPS = [
    { id: 'REQUESTED', label: 'Request Sent', description: 'We have received your brief.' },
    { id: 'ASSIGNED', label: 'Editor Assigned', description: 'An editor is reviewing your assets.' },
    { id: 'EDITING', label: 'Editing in Progress', description: 'Magic is happening.' },
    { id: 'INTERNAL_REVIEW', label: 'Internal Quality Check', description: 'Manager is reviewing the cut.' },
    { id: 'CLIENT_REVIEW', label: 'Ready for Review', description: 'Action Required: Approve or Request Revisions.' },
    { id: 'COMPLETED', label: 'Completed', description: 'Project is finished.' },
];

export function Timeline({ status, className }: TimelineProps) {
    // Determine current step index
    let currentIndex = STEPS.findIndex(s => s.id === status);
    if (status === 'REVISIONS') {
        // Revisions conceptually fits back at 'EDITING' or 'CLIENT_REVIEW'? 
        // usually it means back to Editor, so we can map it to Editing index but show a special flag.
        // For this visualization, let's map it to 'EDITING' but show "Revisions Requested"
        currentIndex = STEPS.findIndex(s => s.id === 'EDITING');
    }

    return (
        <div className={cn("space-y-6 pl-2", className)}>
            {STEPS.map((step, index) => {
                const isCompleted = index < currentIndex;
                const isCurrent = index === currentIndex;
                const isFuture = index > currentIndex;

                return (
                    <div key={step.id} className="relative pl-8 pb-2">
                        {/* Connector Line */}
                        {index !== STEPS.length - 1 && (
                            <div className={cn(
                                "absolute left-[11px] top-6 h-full w-[2px]",
                                isCompleted ? "bg-primary" : "bg-muted"
                            )} />
                        )}

                        {/* Icon/Dot */}
                        <div className={cn(
                            "absolute left-0 top-1 h-6 w-6 rounded-full flex items-center justify-center ring-4 ring-background",
                            isCompleted ? "bg-primary text-primary-foreground" :
                                isCurrent ? "bg-primary text-primary-foreground animate-pulse" : "bg-muted text-muted-foreground"
                        )}>
                            {isCompleted ? <CheckCircle2 className="w-4 h-4" /> :
                                isCurrent ? <Clock className="w-4 h-4" /> :
                                    <Circle className="w-4 h-4" />}
                        </div>

                        {/* Content */}
                        <div className={cn("flex flex-col", isFuture && "opacity-50 grayscale")}>
                            <span className="text-sm font-medium leading-none">{step.label}</span>
                            <span className="text-xs text-muted-foreground mt-1">{step.description}</span>

                            {/* Special State: Revisions */}
                            {status === 'REVISIONS' && step.id === 'EDITING' && isCurrent && (
                                <div className="mt-2 inline-flex items-center gap-1 text-amber-600 text-xs font-medium bg-amber-50 px-2 py-1 rounded-full border border-amber-200">
                                    <AlertCircle className="w-3 h-3" />
                                    Revisions Requested
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
