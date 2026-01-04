"use client";
import React, { useEffect, useState } from 'react';
import { mockDB } from '@/lib/mock-db';
import { User, UserRole } from '@/types';
import { CommunicationsView } from '@/components/views/CommunicationsView';
import { AddUserDialog } from '@/components/admin/AddUserDialog';
import { AdminUserDetail } from '@/components/admin/AdminUserDetail';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ModeToggle } from '@/components/mode-toggle';
import { ShieldAlert, Users, MessageSquare, Plus, Briefcase, UserCog } from 'lucide-react';
import { toast } from 'sonner';

interface AdminViewProps {
    onImpersonate: (role: UserRole, userId: string) => void;
}

export default function AdminView({ onImpersonate }: AdminViewProps) {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'users' | 'messages'>('users');
    const [totalUnread, setTotalUnread] = useState(0);

    // Detail & Add User State
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [isAddUserOpen, setIsAddUserOpen] = useState(false);
    const [addRole, setAddRole] = useState<'CLIENT' | 'MANAGER' | 'EDITOR' | null>(null);

    const refreshData = async () => {
        setIsLoading(true);
        try {
            const me = await mockDB.getCurrentUser('SUPER_ADMIN');
            setCurrentUser(me);
            const allUsers = await mockDB.getAllUsers();
            setUsers(allUsers);

            const unread = await mockDB.getTotalUnreadCount(me.id);
            setTotalUnread(unread);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        refreshData();
        const interval = setInterval(refreshData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleAssignManager = async (clientId: string, managerId: string) => {
        try {
            await mockDB.updateUser(clientId, { assigned_manager_id: managerId });
            toast.success("Manager assigned successfully");
            refreshData();
        } catch (e) {
            toast.error("Failed to assign manager");
        }
    };

    const handleOpenDetail = (user: User) => {
        setSelectedUser(user);
        setIsDetailOpen(true);
    };

    const handleImpersonateUser = (user: User) => {
        onImpersonate(user.role, user.id);
    };

    const handleAddUser = (role: 'CLIENT' | 'MANAGER' | 'EDITOR') => {
        setAddRole(role);
        setIsAddUserOpen(true);
    };

    const managers = users.filter(u => u.role === 'MANAGER');
    const clients = users.filter(u => u.role === 'CLIENT');
    const editors = users.filter(u => u.role === 'EDITOR');

    // 1. Full Page User Detail View
    if (isDetailOpen && selectedUser) {
        return (
            <AdminUserDetail
                user={selectedUser}
                onBack={() => setIsDetailOpen(false)}
                onImpersonate={handleImpersonateUser}
            />
        );
    }

    // 2. Messages View
    if (viewMode === 'messages' && currentUser) {
        return (
            <CommunicationsView
                currentUser={currentUser}
                onBack={() => setViewMode('users')}
            />
        );
    }

    // 3. Default Dashboard View
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 p-6 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                            <ShieldAlert className="text-red-600" />
                            Command Center
                        </h1>
                        <p className="text-muted-foreground">Global Administration & Access Control</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <Button
                            variant="outline"
                            className="bg-white dark:bg-zinc-800 border"
                            onClick={() => setViewMode('messages')}
                        >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Messages
                            {totalUnread > 0 && (
                                <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-[10px] rounded-full">
                                    {totalUnread}
                                </Badge>
                            )}
                        </Button>
                        <ModeToggle />
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold">{clients.length}</div></CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Managers</CardTitle>
                            <UserCog className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold">{managers.length}</div></CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Editors</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold">{editors.length}</div></CardContent>
                    </Card>
                </div>

                {/* User Directories */}
                <div className="space-y-6">
                    {/* Client Management */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Client Management</CardTitle>
                            <Button size="sm" onClick={() => handleAddUser('CLIENT')}><Plus className="w-4 h-4 mr-2" />Add Client</Button>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Client</TableHead>
                                        <TableHead>Email</TableHead>
                                        <TableHead>Credits</TableHead>
                                        <TableHead>Assigned Manager</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {clients.map(client => (
                                        <TableRow
                                            key={client.id}
                                            className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900"
                                            onClick={() => handleOpenDetail(client)}
                                        >
                                            <TableCell className="font-medium flex items-center gap-2">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={client.avatar} />
                                                    <AvatarFallback>{client.name[0]}</AvatarFallback>
                                                </Avatar>
                                                {client.name}
                                            </TableCell>
                                            <TableCell>{client.email}</TableCell>
                                            <TableCell>{client.credits_used} / {client.credits_limit}</TableCell>
                                            <TableCell onClick={e => e.stopPropagation()}>
                                                <Select
                                                    defaultValue={client.assigned_manager_id}
                                                    onValueChange={(val) => handleAssignManager(client.id, val)}
                                                >
                                                    <SelectTrigger className="w-[180px]">
                                                        <SelectValue placeholder="Assign Manager" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {managers.map(m => (
                                                            <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm">Details</Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    {/* Staff Management */}
                    <div className="grid md:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Managers</CardTitle>
                                <Button size="sm" variant="outline" onClick={() => handleAddUser('MANAGER')}><Plus className="w-4 h-4 mr-2" />Add Manager</Button>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableBody>
                                        {managers.map(m => (
                                            <TableRow
                                                key={m.id}
                                                className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900"
                                                onClick={() => handleOpenDetail(m)}
                                            >
                                                <TableCell className="font-medium flex items-center gap-2">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarImage src={m.avatar} />
                                                        <AvatarFallback>{m.name[0]}</AvatarFallback>
                                                    </Avatar>
                                                    {m.name}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground text-sm">{m.email}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Editors</CardTitle>
                                <Button size="sm" variant="outline" onClick={() => handleAddUser('EDITOR')}><Plus className="w-4 h-4 mr-2" />Add Editor</Button>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableBody>
                                        {editors.map(e => (
                                            <TableRow
                                                key={e.id}
                                                className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900"
                                                onClick={() => handleOpenDetail(e)}
                                            >
                                                <TableCell className="font-medium flex items-center gap-2">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarImage src={e.avatar} />
                                                        <AvatarFallback>{e.name[0]}</AvatarFallback>
                                                    </Avatar>
                                                    {e.name}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground text-sm">{e.email}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            <AddUserDialog
                isOpen={isAddUserOpen}
                onClose={() => setIsAddUserOpen(false)}
                onUserAdded={refreshData}
                defaultRole={addRole || 'CLIENT'}
            />
        </div>
    );
}
