import React, { useEffect, useState } from 'react';
import { User, Project, ActivityLog } from '@/types';
import { mockDB } from '@/lib/mock-db';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Activity, Clock, TrendingUp, ArrowLeft, Video, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface AdminUserDetailProps {
    user: User | null;
    onBack: () => void;
    onImpersonate: (user: User) => void;
}

export function AdminUserDetail({ user, onBack, onImpersonate }: AdminUserDetailProps) {
    const [isLoading, setIsLoading] = useState(true);
    const [activeProjects, setActiveProjects] = useState<Project[]>([]);
    const [completedProjects, setCompletedProjects] = useState<Project[]>([]);
    const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        completed: 0,
        avgTurnaroundDays: 0,
        rejectionRate: 0,
        efficiencyScore: 0,
        messagesSent: 0,
        onTimeRate: 0
    });

    useEffect(() => {
        if (user) {
            loadDeepAnalytics();
        }
    }, [user]);

    const loadDeepAnalytics = async () => {
        setIsLoading(true);
        if (!user) return;

        try {
            const allProjects = await mockDB.getProjects();
            const logs = await mockDB.getLogs();
            const msgCount = await mockDB.getUserMessageStats(user.id);

            // Filter Projects
            let relevant: Project[] = [];
            if (user.role === 'CLIENT') relevant = allProjects.filter(p => p.client_id === user.id);
            if (user.role === 'MANAGER') relevant = allProjects.filter(p => p.manager_id === user.id);
            if (user.role === 'EDITOR') relevant = allProjects.filter(p => p.editor_id === user.id);

            const active = relevant.filter(p => p.status !== 'COMPLETED' && p.status !== 'REQUESTED');
            const completed = relevant.filter(p => p.status === 'COMPLETED');

            setActiveProjects(active);
            setCompletedProjects(completed);

            // 1. Rejection Rate
            // Count projects where 'REVISIONS' happened at least once
            // Approximate by checking logs for "status change to REVISIONS" for this project
            // Or use versions if available. Simplest is to check logs.
            // For now, let's look at completed projects.
            const rejectedCount = completed.filter(p =>
                logs.some(l => l.project_id === p.id && l.action.includes('Revision'))
            ).length;
            const rejectionRate = completed.length > 0 ? Math.round((rejectedCount / completed.length) * 100) : 0;

            // 2. Efficiency (100 - rejection rate, clamped)
            const efficiency = Math.max(0, 100 - rejectionRate);

            // 3. Avg Turnaround (Completed only)
            let totalDays = 0;
            let count = 0;
            for (const p of completed) {
                const start = new Date(p.created_at);
                const end = p.updated_at ? new Date(p.updated_at) : new Date(); // Mock completed time
                const days = (end.getTime() - start.getTime()) / (1000 * 3600 * 24);
                totalDays += days;
                count++;
            }
            const avgDays = count > 0 ? Math.round((totalDays / count) * 10) / 10 : 0;

            // 4. On-Time Rate
            // Check against due_date
            const onTimeCount = completed.filter(p => {
                const end = p.updated_at ? new Date(p.updated_at) : new Date();
                const due = new Date(p.due_date);
                return end <= due;
            }).length;
            const onTimeRate = completed.length > 0 ? Math.round((onTimeCount / completed.length) * 100) : 100;


            // User Activity Logs
            const userLogs = logs.filter(l => l.actor_id === user.id).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
            setActivityLogs(userLogs);

            setStats({
                total: relevant.length,
                active: active.length,
                completed: completed.length,
                avgTurnaroundDays: avgDays,
                rejectionRate,
                efficiencyScore: efficiency,
                messagesSent: msgCount,
                onTimeRate
            });

        } finally {
            setIsLoading(false);
        }
    };

    if (!user) return null;

    // Simple Bar Component for Mock Charts
    const MetricBar = ({ label, value, color }: { label: string, value: number, color: string }) => (
        <div className="space-y-1">
            <div className="flex justify-between text-xs font-medium">
                <span>{label}</span>
                <span>{value}%</span>
            </div>
            <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col animate-in fade-in duration-300">
            {/* Header Section */}
            <div className="border-b bg-background sticky top-0 z-10 shadow-sm">
                <div className="max-w-7xl mx-auto p-4 md:p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="sm" onClick={onBack}>
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back to Users
                        </Button>
                        <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800" />
                        <div className="flex items-center gap-4">
                            <Avatar className="w-12 h-12 border-2 border-zinc-100 dark:border-zinc-800">
                                <AvatarImage src={user.avatar} />
                                <AvatarFallback>{user.name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                                <h2 className="text-lg font-bold tracking-tight leading-none">{user.name}</h2>
                                <p className="text-xs text-muted-foreground mt-1 capitalize">{user.role}</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <Button
                            variant="destructive"
                            className="bg-red-600 hover:bg-red-700 text-white shadow-sm"
                            onClick={() => onImpersonate(user)}
                        >
                            <Activity className="w-4 h-4 mr-2" />
                            God Mode Login
                        </Button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">

                    {/* Top Level KPIs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        <Card>
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <p className="text-sm font-medium text-muted-foreground">Projects Completed</p>
                                        <div className="text-2xl font-bold">{stats.completed}</div>
                                    </div>
                                    <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg text-green-600">
                                        <CheckCircle2 className="w-4 h-4" />
                                    </div>
                                </div>
                                <div className="mt-4 flex items-center text-xs text-muted-foreground">
                                    <span className="text-green-600 flex items-center mr-1">
                                        <TrendingUp className="w-3 h-3 mr-1" /> {stats.active}
                                    </span>
                                    active now
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <p className="text-sm font-medium text-muted-foreground">Avg. Turnaround</p>
                                        <div className="text-2xl font-bold">{stats.avgTurnaroundDays}d</div>
                                    </div>
                                    <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg text-blue-600">
                                        <Clock className="w-4 h-4" />
                                    </div>
                                </div>
                                <div className="mt-4 text-xs text-muted-foreground">
                                    Across {stats.completed} projects
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <p className="text-sm font-medium text-muted-foreground">Efficiency Score</p>
                                        <div className="text-2xl font-bold">{stats.efficiencyScore}</div>
                                    </div>
                                    <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg text-purple-600">
                                        <Activity className="w-4 h-4" />
                                    </div>
                                </div>
                                <div className="mt-4 text-xs text-muted-foreground">
                                    Calculated from {stats.rejectionRate}% revision rate
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <p className="text-sm font-medium text-muted-foreground">Engagement</p>
                                        <div className="text-2xl font-bold">{stats.messagesSent}</div>
                                    </div>
                                    <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg text-amber-600">
                                        <Video className="w-4 h-4" />
                                    </div>
                                </div>
                                <div className="mt-4 text-xs text-muted-foreground">
                                    Messages sent
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Analytics Panel */}
                        <div className="lg:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Performance Analysis</CardTitle>
                                    <CardDescription>Metrics based on data from {stats.total} total projects</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-8">
                                        <div className="grid grid-cols-2 gap-8">
                                            <div className="space-y-6">
                                                <h4 className="font-semibold text-sm flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                                                    Efficiency
                                                </h4>
                                                <MetricBar label="On-Time Delivery" value={stats.onTimeRate} color="bg-blue-500" />
                                                <MetricBar label="Completion Rate" value={stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0} color="bg-blue-500" />
                                            </div>
                                            <div className="space-y-6">
                                                <h4 className="font-semibold text-sm flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-green-500" />
                                                    Quality
                                                </h4>
                                                <MetricBar label="Client Acceptance" value={100 - stats.rejectionRate} color="bg-green-500" />
                                                <MetricBar label="First-Pass Approval (Est)" value={Math.max(20, 100 - (stats.rejectionRate * 2))} color="bg-green-500" />
                                            </div>
                                        </div>

                                        <div className="pt-6 border-t">
                                            <h4 className="font-semibold text-sm mb-6">Activity Volume (Last 12 Weeks)</h4>
                                            {/* Simulated Chart: We used mocked CSS bars for now, but in reality could map project creation dates */}
                                            <div className="h-32 flex items-end justify-between gap-1">
                                                {Array.from({ length: 12 }).map((_, i) => {
                                                    // Pseudo-random height for visual filler, realistically would bind to week stats
                                                    const h = Math.max(10, Math.floor(Math.random() * 80) + 10);
                                                    return (
                                                        <div key={i} className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-t-sm relative group overflow-hidden">
                                                            <div
                                                                className="absolute bottom-0 left-0 right-0 bg-primary/20 group-hover:bg-primary/50 transition-all rounded-t-sm"
                                                                style={{ height: `${h}%` }}
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            <div className="flex justify-between mt-2 text-xs text-muted-foreground uppercase">
                                                <span>12 Weeks Ago</span>
                                                <span>Today</span>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <CardTitle>Active Projects</CardTitle>
                                        <Badge variant="outline">{activeProjects.length} Active</Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2">
                                        {activeProjects.map(p => (
                                            <div key={p.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors bg-card">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-2 h-2 rounded-full ${p.status === 'INTERNAL_REVIEW' ? 'bg-purple-500' : 'bg-blue-500'}`} />
                                                    <div>
                                                        <p className="font-medium text-sm">{p.title}</p>
                                                        <p className="text-xs text-muted-foreground">Due: {new Date(p.due_date).toLocaleDateString()}</p>
                                                    </div>
                                                </div>
                                                <Badge className="bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 hover:bg-zinc-200">{p.status.replace('_', ' ')}</Badge>
                                            </div>
                                        ))}
                                        {activeProjects.length === 0 && (
                                            <div className="text-center py-12 border rounded-lg border-dashed text-muted-foreground bg-zinc-50/50 dark:bg-zinc-900/50">
                                                No active projects
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Sidebar: Activity History */}
                        <div className="lg:col-span-1">
                            <Card className="h-full flex flex-col border-none shadow-none bg-transparent">
                                <CardHeader className="px-0 pt-0">
                                    <CardTitle>Audit Log</CardTitle>
                                    <CardDescription>Recent system actions</CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 overflow-hidden p-0">
                                    <ScrollArea className="h-[calc(100vh-250px)] pr-4">
                                        <div className="space-y-8 pb-8 relative">
                                            {/* Vertical Line */}
                                            <div className="absolute left-[11px] top-2 bottom-0 w-px bg-zinc-200 dark:bg-zinc-800" />

                                            {activityLogs.map((log, i) => (
                                                <div key={log.id} className="relative pl-8">
                                                    <div className="absolute left-0 top-1 w-[22px] h-[22px] rounded-full border-4 border-white dark:border-current bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center z-10">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500" />
                                                    </div>

                                                    <div className="space-y-1">
                                                        <p className="text-sm font-medium leading-none">{log.action}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {formatDistanceToNow(new Date(log.timestamp))} ago
                                                        </p>
                                                        {log.project_id && (
                                                            <div className="inline-block px-1.5 py-0.5 mt-1 rounded text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                                                                Project: {log.project_id}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                            {activityLogs.length === 0 && (
                                                <div className="text-center text-muted-foreground py-10 pl-8">No recent activity found.</div>
                                            )}
                                        </div>
                                    </ScrollArea>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
