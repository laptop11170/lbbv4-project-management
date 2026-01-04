import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Film, MonitorPlay } from 'lucide-react';
import { mockDB } from '@/lib/mock-db';
import { Project, VideoType } from '@/types';
import { addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { FileUpload } from '@/components/file-upload';

interface NewProjectDialogProps {
    clientId: string;
    onProjectCreated: (project: Project) => void;
    // New Props for Credit Logic
    currentCredits?: number;
    creditSettings?: { cost_short: number, cost_long: number };
    isOpen?: boolean; // Controlled mode
    onClose?: () => void; // Controlled mode
    onSubmit?: (data: any) => void; // Hijack submit (for Manager view)
}

export function NewProjectDialog({
    clientId,
    onProjectCreated,
    currentCredits = 100, // Default generous if not provided
    creditSettings = { cost_short: 0.5, cost_long: 1 },
    isOpen,
    onClose,
    onSubmit
}: NewProjectDialogProps) {
    const [internalOpen, setInternalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Controlled vs Uncontrolled logic
    const show = isOpen !== undefined ? isOpen : internalOpen;
    const setShow = onClose || setInternalOpen;

    const [formData, setFormData] = useState({
        title: '',
        video_type: 'SHORT' as VideoType,
        instructions: '',
        assets_link: '',
        due_date: '',
        quantity: 1
    });
    const [isUploadMode, setIsUploadMode] = useState(true);

    const unitCost = formData.video_type === 'SHORT' ? creditSettings.cost_short : creditSettings.cost_long;
    const totalCost = unitCost * formData.quantity;
    const canAfford = currentCredits >= totalCost;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canAfford) return;

        setIsLoading(true);
        try {
            // Loop for Batch Creation
            for (let i = 0; i < formData.quantity; i++) {
                const titleSuffix = formData.quantity > 1 ? ` (${i + 1}/${formData.quantity})` : '';

                const projectData = {
                    title: `${formData.title}${titleSuffix}`,
                    video_type: formData.video_type,
                    instructions: formData.instructions,
                    assets_link: formData.assets_link,
                    due_date: formData.due_date || addDays(new Date(), 3).toISOString(),
                    client_id: clientId,
                };

                if (onSubmit) {
                    // Delegated submission (Manager View)
                    await onSubmit(projectData);
                } else {
                    // Direct submission (Client View)
                    const newProject = await mockDB.createProject({
                        ...projectData,
                        manager_id: undefined,
                        editor_id: undefined,
                    });

                    onProjectCreated(newProject);
                }

                // Small delay to prevent exact timestamp collision if sort relies on it
                await new Promise(r => setTimeout(r, 50));
            }

            setShow(false);
            setFormData({ title: '', video_type: 'SHORT', instructions: '', assets_link: '', due_date: '', quantity: 1 });
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={show} onOpenChange={setShow}>
            {!isOpen && (
                <DialogTrigger asChild>
                    <Button className="gap-2 shadow-sm">
                        <Plus className="w-4 h-4" />
                        Request New Video
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col p-0 gap-0">
                <DialogHeader className="p-6 pb-2">
                    <DialogTitle>Start a New Project</DialogTitle>
                    <DialogDescription>
                        Configure your video request. Cost: {totalCost} Credit(s).
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto px-6 py-4">
                    <form id="project-form" onSubmit={handleSubmit} className="grid gap-6">

                        {/* Video Type Selection */}
                        <div className="grid gap-3">
                            <Label>Video Type</Label>
                            <RadioGroup
                                defaultValue="SHORT"
                                value={formData.video_type}
                                onValueChange={(v) => setFormData({ ...formData, video_type: v as VideoType })}
                                className="grid grid-cols-2 gap-4"
                            >
                                <div>
                                    <RadioGroupItem value="SHORT" id="short" className="peer sr-only" />
                                    <Label
                                        htmlFor="short"
                                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary duration-200"
                                    >
                                        <Film className="mb-3 h-6 w-6" />
                                        <div className="text-center">
                                            <div className="font-semibold">Short Form</div>
                                            <div className="text-xs text-muted-foreground">Reels / TikToks</div>
                                            <div className="mt-2 text-sm font-bold text-primary">{creditSettings.cost_short} Credits</div>
                                        </div>
                                    </Label>
                                </div>
                                <div>
                                    <RadioGroupItem value="LONG" id="long" className="peer sr-only" />
                                    <Label
                                        htmlFor="long"
                                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary duration-200"
                                    >
                                        <MonitorPlay className="mb-3 h-6 w-6" />
                                        <div className="text-center">
                                            <div className="font-semibold">Long Form</div>
                                            <div className="text-xs text-muted-foreground">YouTube / VSL</div>
                                            <div className="mt-2 text-sm font-bold text-primary">{creditSettings.cost_long} Credits</div>
                                        </div>
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>

                        {/* Quantity Selection */}
                        <div className="grid gap-3">
                            <Label>Quantity</Label>
                            <div className="flex gap-4">
                                {[1, 5, 10].map(qty => (
                                    <div
                                        key={qty}
                                        onClick={() => setFormData({ ...formData, quantity: qty })}
                                        className={cn(
                                            "flex-1 flex flex-col items-center justify-center py-4 rounded-md border-2 cursor-pointer transition-all duration-200",
                                            formData.quantity === qty
                                                ? "border-primary bg-primary/5 text-primary"
                                                : "border-muted bg-popover hover:bg-accent hover:text-accent-foreground"
                                        )}
                                    >
                                        <span className="font-bold text-xl">{qty}x</span>
                                        <span className="text-xs text-muted-foreground">Videos</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="title">Project Title (Batch Name)</Label>
                            <Input
                                id="title"
                                placeholder={formData.quantity > 1 ? "e.g., Q1 Social Ads Campaign" : "e.g., Q1 Social Ad #1"}
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="instructions">Instructions & Creative Brief</Label>
                            <Textarea
                                id="instructions"
                                placeholder="Describe what you need..."
                                className="resize-none h-32"
                                value={formData.instructions}
                                onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="assets">Drive/Dropbox Link (Raw Assets)</Label>
                                <div className="flex gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg">
                                    <button
                                        type="button"
                                        onClick={() => { setFormData({ ...formData, assets_link: '' }); setIsUploadMode(true); }}
                                        className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", isUploadMode ? "bg-white dark:bg-zinc-700 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                                    >
                                        Upload
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setFormData({ ...formData, assets_link: '' }); setIsUploadMode(false); }}
                                        className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", !isUploadMode ? "bg-white dark:bg-zinc-700 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                                    >
                                        Link
                                    </button>
                                </div>
                            </div>
                            {isUploadMode ? (
                                <FileUpload
                                    endpoint="projectAssets"
                                    value={formData.assets_link}
                                    onChange={(url) => setFormData({ ...formData, assets_link: url || "" })}
                                />
                            ) : (
                                <Input
                                    id="assets"
                                    placeholder="https://drive.google.com/..."
                                    value={formData.assets_link}
                                    onChange={(e) => setFormData({ ...formData, assets_link: e.target.value })}
                                    required={!isUploadMode}
                                />
                            )}
                            <p className="text-[10px] text-muted-foreground">
                                Upload files directly or paste a Drive link. Max 512MB for video.
                            </p>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="date">Desired Due Date</Label>
                            <Input
                                id="date"
                                type="date"
                                value={formData.due_date}
                                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                            />
                        </div>
                    </form>
                </div>

                <DialogFooter className="p-6 pt-2 flex items-center justify-between sm:justify-between border-t mt-auto">
                    <div className="text-sm text-muted-foreground flex flex-col">
                        <span>Balance: <span className="font-bold text-foreground">{currentCredits}</span></span>
                        <span className="text-xs">Est. Cost: {totalCost} (Deducted on Assignment)</span>
                    </div>
                    {/* Associate button with form via form attribute since it's outside form now */}
                    <Button type="submit" form="project-form" disabled={isLoading}>
                        {isLoading ? 'Submitting...' : 'Submit Request'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
