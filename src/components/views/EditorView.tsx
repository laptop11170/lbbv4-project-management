"use client";
import React, { useEffect, useState } from 'react';
import { mockDB } from '@/lib/mock-db';
import { Project, ProjectVersion, User } from '@/types';
import { DeadlineTimer } from '@/components/editor/DeadlineTimer';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertCircle, LayoutDashboard, MessageSquare } from 'lucide-react';
import { WorkspaceSheet } from '@/components/editor/WorkspaceSheet';
import { cn } from '@/lib/utils';
import { CommunicationsView } from '@/components/views/CommunicationsView';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/mode-toggle';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { Menu } from 'lucide-react';

interface EditorViewProps {
    viewingAsUserId?: string;
}

export default function EditorView({ viewingAsUserId }: EditorViewProps) {
    // Hardcode Editor 1 for this view (User Switching handles calling this component)
    // In real app, we get from context. Here we use 'EDITOR' role generic or specific
    const [totalUnread, setTotalUnread] = useState(0);

    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [tasks, setTasks] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'workbench' | 'messages'>('workbench');
    const [viewType, setViewType] = useState<'kanban' | 'list'>('kanban');
    const [selectedTask, setSelectedTask] = useState<Project | null>(null);
    const [isSheetOpen, setIsSheetOpen] = useState(false);

    const refresh = async () => {
        try {
            let user: User;
            if (viewingAsUserId) {
                const target = await mockDB.getUserById(viewingAsUserId);
                user = target;
            } else {
                const editors = await mockDB.getAllEditors();
                user = editors[0];
                if (!user) throw new Error("No editors found in DB");
            }
            // Support multiple editor profiles? Or just generic
            // Current `mockDB.getCurrentUser('EDITOR')` returns `MOCK_USERS[3]`.
            // If we impersonate, we get exact ID.

            setCurrentUser(user);
            const unread = await mockDB.getTotalUnreadCount(user.id);
            setTotalUnread(unread);

            const all = await mockDB.getProjects();
            // Filter: Assigned to me
            const myTasks = all.filter(p => p.editor_id === user.id);
            setTasks(myTasks);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refresh();
    }, []);

    // Poll for unread messages
    useEffect(() => {
        if (!currentUser) return;
        const interval = setInterval(async () => {
            const unread = await mockDB.getTotalUnreadCount(currentUser.id);
            setTotalUnread(unread);
        }, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    const handleTaskClick = (task: Project) => {
        setSelectedTask(task);
        setIsSheetOpen(true);
    };

    interface KanbanColumnProps {
        title: string;
        statusFilter: (s: string) => boolean;
        colorClass?: string;
    }

    const KanbanColumn = ({ title, statusFilter, colorClass }: KanbanColumnProps) => {
        const columnTasks = tasks.filter(t => statusFilter(t.status));

        return (
            <div className="flex-1 min-w-[300px] bg-zinc-900/50 rounded-xl p-4 border border-zinc-800 flex flex-col h-full">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-zinc-300">{title}</h3>
                    <Badge variant="secondary" className="bg-zinc-800 text-zinc-400">{columnTasks.length}</Badge>
                </div>
                <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                    {columnTasks.map(task => (
                        <div
                            key={task.id}
                            onClick={() => handleTaskClick(task)}
                            className={cn(
                                "bg-zinc-800 p-4 rounded-lg border border-zinc-700 hover:border-zinc-500 cursor-pointer transition-all shadow-sm group",
                                task.status === 'REVISIONS' && "border-red-900/50 bg-red-950/10"
                            )}
                        >
                            {task.status === 'REVISIONS' && (
                                <div className="text-red-400 text-xs font-bold mb-2 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" /> Revisions Requested
                                </div>
                            )}
                            <h4 className="font-medium text-zinc-100 mb-1 group-hover:text-white">{task.title}</h4>

                            {/* Editor Deadline Timer */}
                            {task.editor_deadline && (
                                <div className="mb-2">
                                    <DeadlineTimer
                                        deadline={task.editor_deadline}
                                        assignedAt={task.updated_at}
                                        className="justify-start"
                                    />
                                </div>
                            )}

                            <div className="flex items-center justify-between mt-3 text-xs text-zinc-500">
                                <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>
                                <Badge variant="outline" className="text-zinc-400 border-zinc-700">{task.status}</Badge>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // List View Render
    const ListView = () => (
        <div className="space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="border-zinc-800 hover:bg-zinc-900">
                                <TableHead className="text-zinc-400 min-w-[200px]">Project</TableHead>
                                <TableHead className="text-zinc-400">Status</TableHead>
                                <TableHead className="text-zinc-400 whitespace-nowrap">Deadline</TableHead>
                                <TableHead className="text-zinc-400 whitespace-nowrap">Time Remaining</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tasks.map(task => (
                                <TableRow
                                    key={task.id}
                                    className="border-zinc-800 hover:bg-zinc-800/50 cursor-pointer"
                                    onClick={() => handleTaskClick(task)}
                                >
                                    <TableCell className="font-medium text-zinc-200">{task.title}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="border-zinc-700 text-zinc-400">
                                            {task.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-zinc-500">
                                        {new Date(task.due_date).toLocaleDateString()}
                                    </TableCell>
                                    <TableCell>
                                        {task.editor_deadline && (
                                            <DeadlineTimer
                                                deadline={task.editor_deadline}
                                                assignedAt={task.updated_at} // Approx for now, ideally 'assigned_at' field
                                            />
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
                {tasks.map(task => (
                    <div
                        key={task.id}
                        onClick={() => handleTaskClick(task)}
                        className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 active:bg-zinc-800 transition-colors"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <Badge variant="outline" className="border-zinc-700 text-zinc-400 text-xs">
                                {task.status}
                            </Badge>
                            <span className="text-xs text-zinc-500">
                                Due: {new Date(task.due_date).toLocaleDateString()}
                            </span>
                        </div>
                        <h4 className="font-medium text-zinc-100 mb-3">{task.title}</h4>

                        {task.editor_deadline && (
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-500">Time Left:</span>
                                <DeadlineTimer
                                    deadline={task.editor_deadline}
                                    assignedAt={task.updated_at}
                                />
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );

    // View Logic
    let content;

    if (viewMode === 'messages' && currentUser) {
        content = (
            <CommunicationsView
                key="editor-communications"
                currentUser={currentUser}
                onBack={() => setViewMode('workbench')}
            />
        );
    } else {
        content = (
            <div key="editor-dashboard" className="min-h-screen bg-zinc-950 text-foreground p-4 md:p-6 transition-colors">
                <header className="mb-6 md:mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">Workbench</h1>
                            <p className="text-sm md:text-base text-zinc-500">Focus mode. Drag items to update status.</p>
                        </div>

                        {/* Mobile Menu Trigger */}
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="ghost" size="icon" className="md:hidden text-zinc-400">
                                    <Menu className="w-5 h-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="bg-zinc-900 border-zinc-800 text-white">
                                <SheetTitle className="sr-only">Menu</SheetTitle>
                                <div className="flex flex-col gap-4 mt-8">
                                    <h2 className="font-bold text-lg text-zinc-300">Editor Menu</h2>
                                    <Button
                                        variant={viewMode === 'workbench' ? "secondary" : "ghost"}
                                        className="justify-start"
                                        onClick={() => setViewMode('workbench')}
                                    >
                                        <LayoutDashboard className="w-4 h-4 mr-2" />
                                        Board
                                    </Button>
                                    <Button
                                        variant={viewMode === 'messages' ? "secondary" : "ghost"}
                                        className="justify-start relative"
                                        onClick={() => setViewMode('messages')}
                                    >
                                        <MessageSquare className="w-4 h-4 mr-2" />
                                        Messages
                                        {totalUnread > 0 && (
                                            <Badge variant="destructive" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                                                {totalUnread}
                                            </Badge>
                                        )}
                                    </Button>
                                    <hr className="border-zinc-800 my-2" />
                                    <div className="text-sm text-zinc-500 px-4 mb-2">View Code</div>
                                    <Button
                                        variant={viewType === 'kanban' ? "secondary" : "ghost"}
                                        className="justify-start"
                                        onClick={() => setViewType('kanban')}
                                    >
                                        Kanban
                                    </Button>
                                    <Button
                                        variant={viewType === 'list' ? "secondary" : "ghost"}
                                        className="justify-start"
                                        onClick={() => setViewType('list')}
                                    >
                                        List
                                    </Button>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:gap-4">
                        {/* View Toggles (Hidden on Mobile if in Menu, but kept here for Tablet+) */}
                        <div className="hidden md:flex gap-2">
                            <div className="flex gap-2 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800">
                                <Button
                                    variant={viewType === 'kanban' ? "secondary" : "ghost"}
                                    size="sm"
                                    onClick={() => setViewType('kanban')}
                                    className={cn(viewType === 'kanban' ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white")}
                                >
                                    <LayoutDashboard className="w-4 h-4 mr-2" />
                                    Kanban
                                </Button>
                                <Button
                                    variant={viewType === 'list' ? "secondary" : "ghost"}
                                    size="sm"
                                    onClick={() => setViewType('list')}
                                    className={cn(viewType === 'list' ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white")}
                                >
                                    <LayoutDashboard className="w-4 h-4 mr-2" />
                                    List
                                </Button>
                            </div>
                            <div className="flex gap-2 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800">
                                <Button
                                    variant={viewMode === 'workbench' ? "secondary" : "ghost"}
                                    size="sm"
                                    onClick={() => setViewMode('workbench')}
                                    className={cn(viewMode === 'workbench' ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white")}
                                >
                                    <LayoutDashboard className="w-4 h-4 mr-2" />
                                    Board
                                </Button>
                                <Button
                                    variant={viewMode === 'messages' ? "secondary" : "ghost"}
                                    size="sm"
                                    onClick={() => setViewMode('messages')}
                                    className={cn(
                                        viewMode === 'messages' ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white",
                                        "relative"
                                    )}
                                >
                                    <MessageSquare className="w-4 h-4 mr-2" />
                                    Messages
                                    {totalUnread > 0 && (
                                        <Badge variant="destructive" className="ml-2 h-4 w-4 p-0 flex items-center justify-center text-[9px] rounded-full">
                                            {totalUnread}
                                        </Badge>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <ModeToggle />
                        <div className="text-right hidden sm:block">
                            <div className="text-sm font-medium text-white">{currentUser?.name}</div>
                            <div className="text-xs text-zinc-500">Senior Editor</div>
                        </div>
                        {currentUser?.avatar && <img src={currentUser.avatar} className="w-10 h-10 rounded-full border border-zinc-700" />}
                    </div>
                </header>

                {viewType === 'list' ? (
                    <ListView />
                ) : (
                    <div className="flex gap-6 h-[calc(100vh-140px)] overflow-x-auto pb-4">
                        {/* Column 1: To Do (Assigned + Revisions) */}
                        <KanbanColumn
                            title="To Do"
                            statusFilter={(s: string) => s === 'ASSIGNED' || s === 'REVISIONS'}
                        />

                        {/* Column 2: In Progress (Editing) */}
                        <KanbanColumn
                            title="In Progress"
                            statusFilter={(s: string) => s === 'EDITING'}
                            colorClass="border-blue-500"
                        />

                        {/* Column 3: Review */}
                        <KanbanColumn
                            title="Ready for Review"
                            statusFilter={(s: string) => s === 'INTERNAL_REVIEW' || s === 'CLIENT_REVIEW'}
                        />

                        {/* Column 4: Done */}
                        <KanbanColumn
                            title="Done"
                            statusFilter={(s: string) => s === 'COMPLETED'}
                        />
                    </div>
                )}

                <WorkspaceSheet
                    project={selectedTask}
                    isOpen={isSheetOpen}
                    onClose={() => setIsSheetOpen(false)}
                    onUpdate={refresh}
                />
            </div>
        );
    }

    return (
        <div className="contents" id="editor-view-root">
            {content}
        </div>
    );
}
