import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User, Project } from '@/types';
import { Clock, Coins } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AssignmentDialogProps {
    project: Project | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editors: User[];
    onConfirm: (editorId: string, deadline?: string, hours?: number, cost?: number) => void;
}

export function AssignmentDialog({ project, open, onOpenChange, editors, onConfirm }: AssignmentDialogProps) {
    const [selectedEditor, setSelectedEditor] = useState<string>('');
    const [deadlineOption, setDeadlineOption] = useState<'18h' | '36h' | 'custom'>('36h');
    const [customHours, setCustomHours] = useState<string>('48');
    const [deductionCost, setDeductionCost] = useState<number>(0);

    // Reset when dialog opens
    useEffect(() => {
        if (open) {
            setSelectedEditor('');
            setDeadlineOption('36h');
            setCustomHours('48');
            setDeductionCost(project?.cost || 0);
        }
    }, [open, project]);

    const handleConfirm = () => {
        if (!selectedEditor) return;

        let hours = 36;
        if (deadlineOption === '18h') hours = 18;
        if (deadlineOption === 'custom') hours = parseInt(customHours) || 48;

        const deadlineDate = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

        onConfirm(selectedEditor, deadlineDate, hours, deductionCost);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Assign Project & Deduct Credits</DialogTitle>
                    <DialogDescription>
                        Confirm cost and assign an editor.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                    {project && (
                        <div className="text-sm font-medium border-b pb-2">
                            {project.title}
                        </div>
                    )}

                    {/* Credit Deduction Confirmation */}
                    <div className="space-y-2 bg-amber-50 p-3 rounded-md border border-amber-200">
                        <Label className="flex items-center gap-2 text-amber-900">
                            <Coins className="w-4 h-4" />
                            Credits to Deduct
                        </Label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                value={deductionCost}
                                onChange={(e) => setDeductionCost(Number(e.target.value))}
                            />
                            <span className="text-xs text-amber-700 font-medium whitespace-nowrap">
                                from Client
                            </span>
                        </div>
                        <p className="text-[10px] text-amber-600/80">
                            This amount will be deducted from the client's balance immediately upon assignment.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label>Select Editor</Label>
                        <Select value={selectedEditor} onValueChange={setSelectedEditor}>
                            <SelectTrigger>
                                <SelectValue placeholder="Choose an editor..." />
                            </SelectTrigger>
                            <SelectContent>
                                {editors.map((editor) => (
                                    <SelectItem key={editor.id} value={editor.id}>
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-green-500" />
                                            {editor.name}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Set Editor Deadline</Label>
                        <div className="flex bg-muted p-1 rounded-lg gap-1">
                            <Button
                                type="button"
                                variant={deadlineOption === '18h' ? 'secondary' : 'ghost'}
                                className={cn("flex-1 h-8 text-xs transition-all", deadlineOption === '18h' ? "bg-white shadow-sm text-black" : "text-muted-foreground")}
                                onClick={() => setDeadlineOption('18h')}
                            >
                                18 Hours
                            </Button>
                            <Button
                                type="button"
                                variant={deadlineOption === '36h' ? 'secondary' : 'ghost'}
                                className={cn("flex-1 h-8 text-xs transition-all", deadlineOption === '36h' ? "bg-white shadow-sm text-black" : "text-muted-foreground")}
                                onClick={() => setDeadlineOption('36h')}
                            >
                                36 Hours
                            </Button>
                            <Button
                                type="button"
                                variant={deadlineOption === 'custom' ? 'secondary' : 'ghost'}
                                className={cn("flex-1 h-8 text-xs transition-all", deadlineOption === 'custom' ? "bg-white shadow-sm text-black" : "text-muted-foreground")}
                                onClick={() => setDeadlineOption('custom')}
                            >
                                Custom
                            </Button>
                        </div>

                        {deadlineOption === 'custom' && (
                            <div className="flex items-center gap-2 mt-2">
                                <Clock className="w-4 h-4 text-muted-foreground" />
                                <input
                                    type="number"
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                    value={customHours}
                                    onChange={(e) => setCustomHours(e.target.value)}
                                    placeholder="Hours"
                                />
                                <span className="text-sm text-muted-foreground whitespace-nowrap">Hours from now</span>
                            </div>
                        )}
                    </div>

                    <p className="text-[10px] text-muted-foreground mt-1">
                        Sets a countdown timer for the editor. Client deadline is unaffected.
                    </p>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleConfirm} disabled={!selectedEditor}>Confirm Assignment</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
