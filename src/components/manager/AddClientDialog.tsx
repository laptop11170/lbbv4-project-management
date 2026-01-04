import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { mockDB } from '@/lib/mock-db';

interface AddClientDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onClientAdded: () => void;
}

export function AddClientDialog({ isOpen, onClose, onClientAdded }: AddClientDialogProps) {
    const [isLoading, setIsLoading] = useState(false);
    // Use strings for numeric inputs to handle empty/intermediate states better
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        credits_limit: '5',
        cost_short: '0.5',
        cost_long: '1.0'
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await mockDB.addClient({
                name: formData.name,
                email: formData.email,
                credits_limit: parseFloat(formData.credits_limit) || 0,
                settings: {
                    cost_short: parseFloat(formData.cost_short) || 0,
                    cost_long: parseFloat(formData.cost_long) || 0
                }
            });
            onClientAdded();
            onClose();
            setFormData({ name: '', email: '', credits_limit: '5', cost_short: '0.5', cost_long: '1.0' });
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New Client</DialogTitle>
                    <DialogDescription>
                        Create a new client account and configure their credit rates.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Company Name</Label>
                        <Input
                            id="name"
                            placeholder="Acme Corp"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="client@acme.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="credits">Initial Credits</Label>
                            <Input
                                id="credits"
                                type="number"
                                min="0"
                                value={formData.credits_limit}
                                onChange={(e) => setFormData({ ...formData, credits_limit: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="border-t pt-4 mt-2">
                        <h4 className="text-sm font-medium mb-3">Custom Credit Rates</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="short" className="text-muted-foreground text-xs">Short Form (15-60s)</Label>
                                <Input
                                    id="short"
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    value={formData.cost_short}
                                    onChange={(e) => setFormData({ ...formData, cost_short: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="long" className="text-muted-foreground text-xs">Long Form (1m+)</Label>
                                <Input
                                    id="long"
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    value={formData.cost_long}
                                    onChange={(e) => setFormData({ ...formData, cost_long: e.target.value })}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="mt-4">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Creating...' : 'Create Client'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
