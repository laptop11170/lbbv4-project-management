import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { mockDB } from '@/lib/mock-db';
import { UserRole } from '@/types';
import { toast } from 'sonner';

// ... imports

interface AddUserDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onUserAdded: () => void;
    defaultRole?: 'CLIENT' | 'MANAGER' | 'EDITOR';
}

export function AddUserDialog({ isOpen, onClose, onUserAdded, defaultRole = 'CLIENT' }: AddUserDialogProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [role, setRole] = useState<UserRole>(defaultRole);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        credits_limit: 5,
        cost_short: 1.0,
        cost_long: 2.0
    });

    // Update role when defaultRole changes (e.g. reopening dialog)
    React.useEffect(() => {
        if (isOpen) setRole(defaultRole);
    }, [isOpen, defaultRole]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Common data
            const baseData = {
                name: formData.name,
                email: formData.email,
                password: formData.password // MockDB might ignore this but UI collects it
            };

            if (role === 'CLIENT') {
                await mockDB.createUser({
                    role: 'CLIENT',
                    ...baseData,
                    credits_limit: Number(formData.credits_limit),
                    credit_settings: {
                        cost_short: Number(formData.cost_short),
                        cost_long: Number(formData.cost_long)
                    }
                });
            } else {
                await mockDB.createUser({
                    role: role as 'MANAGER' | 'EDITOR',
                    ...baseData
                });
            }

            toast.success(`${role} created successfully`);
            onUserAdded();
            onClose();
            // Reset
            setFormData({ name: '', email: '', password: '', credits_limit: 5, cost_short: 1.0, cost_long: 2.0 });
        } catch (error) {
            console.error(error);
            toast.error("Failed to create user");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New {role.charAt(0) + role.slice(1).toLowerCase()}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    {/* Role Selection - disabled if pre-selected via specific button, but kept valid for generic 'Create User' if we had one */}
                    <div className="space-y-2">
                        <Label>Role</Label>
                        <Select value={role} onValueChange={(v) => setRole(v as UserRole)} disabled={!!defaultRole}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="CLIENT">Client</SelectItem>
                                <SelectItem value="MANAGER">Manager</SelectItem>
                                <SelectItem value="EDITOR">Editor</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                            id="name"
                            required
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            required
                            value={formData.password}
                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                            placeholder="Temporary password"
                        />
                    </div>

                    {role === 'CLIENT' && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="credits">Credit Limit</Label>
                                <Input
                                    id="credits"
                                    type="number"
                                    min="0"
                                    value={formData.credits_limit}
                                    onChange={e => setFormData({ ...formData, credits_limit: e.target.valueAsNumber })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="cost_short">Cost (Short)</Label>
                                    <Input
                                        id="cost_short"
                                        type="number"
                                        step="0.1"
                                        value={formData.cost_short}
                                        onChange={e => setFormData({ ...formData, cost_short: e.target.valueAsNumber })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="cost_long">Cost (Long)</Label>
                                    <Input
                                        id="cost_long"
                                        type="number"
                                        step="0.1"
                                        value={formData.cost_long}
                                        onChange={e => setFormData({ ...formData, cost_long: e.target.valueAsNumber })}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    <DialogFooter>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? "Creating..." : "Create User"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
