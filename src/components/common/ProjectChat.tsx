import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { mockDB } from '@/lib/mock-db';
import { Comment, User } from '@/types';
import { Send, Lock, Globe, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface ProjectChatProps {
    projectId: string;
    currentUser: User | null;
    className?: string; // Allow custom styling
}

export function ProjectChat({ projectId, currentUser, className }: ProjectChatProps) {
    const [messages, setMessages] = useState<(Comment & { author?: User })[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [sending, setSending] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const lastMessageCount = useRef(0);

    const refreshChat = async () => {
        if (!currentUser) return;

        try {
            const [rawComments, allUsers] = await Promise.all([
                mockDB.getComments(projectId),
                // In a real app we'd batch fetch authors, here we just get all mock users for simplicity
                currentUser.role === 'CLIENT' ? mockDB.getClients() : mockDB.getAllEditors().then(editors => {
                    // We need ALL users to map authors properly. 
                    // MockDB doesn't have a specific getAllUsers. 
                    // We'll rely on our seed data knowledge or add a helper.
                    // For now, let's assume we can resolve the author roughly or just show ID if missing.
                    // Actually, let's just use the seed data we know or fetch loosely.
                    // A robust way in this mock: 
                    return [
                        { id: 'u_client_1', name: 'Acme Corp', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Acme', role: 'CLIENT' },
                        { id: 'u_manager_1', name: 'Sarah Manager', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', role: 'MANAGER' },
                        { id: 'u_editor_1', name: 'Mike Editor', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike', role: 'EDITOR' },
                        { id: 'u_editor_2', name: 'Jessica Editor', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jess', role: 'EDITOR' }
                    ] as User[];
                })
            ]);

            // Map authors
            let enriched = rawComments.map(c => ({
                ...c,
                author: (allUsers as User[]).find(u => u.id === c.author_id)
            }));

            // Filter Visibility
            if (currentUser.role === 'CLIENT') {
                enriched = enriched.filter(c => !c.is_internal);
            }

            // Sort
            enriched.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

            setMessages(enriched);

            setMessages(enriched);

            // Auto scroll ONLY if new message was added
            // Using ref to scrolling container would be better, but scrollIntoView works if constrained.
            // We use lastMessageCount to avoid scrolling on every poll.
            if (enriched.length > lastMessageCount.current) {
                setTimeout(() => {
                    // Use scrollIntoView with block: 'nearest' to avoid jerking the whole page
                    // or better, find the scrollable container and set scrollTop. 
                    // But for now, fixing the "every 3s" scroll is the priority.
                    scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }, 100);
                lastMessageCount.current = enriched.length;
            }

        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        refreshChat();
        // Poll for demo liveliness
        const interval = setInterval(refreshChat, 3000);
        return () => clearInterval(interval);
    }, [projectId, currentUser]);

    const handleSend = async () => {
        if (!newMessage.trim() || !currentUser) return;
        setSending(true);
        try {
            await mockDB.addComment({
                project_id: projectId,
                author_id: currentUser.id,
                content: newMessage,
                // is_internal is handled by backend now
            });
            setNewMessage('');
            refreshChat();
        } finally {
            setSending(false);
        }
    };

    const isTaggedPublic = /@client/i.test(newMessage);
    const willBeInternal = currentUser?.role !== 'CLIENT' && !isTaggedPublic;

    return (
        <div className={cn("flex flex-col h-[500px] border rounded-lg bg-background", className)}>
            {/* Header */}
            <div className="p-3 border-b flex items-center justify-between bg-zinc-50/50">
                <span className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    Project Discussion
                    {currentUser?.role !== 'CLIENT' && (
                        <span className="text-[10px] bg-zinc-200 text-zinc-600 px-1.5 py-0.5 rounded">
                            Internal by default
                        </span>
                    )}
                </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 scroller">
                <div className="space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center text-xs text-muted-foreground py-10 opacity-50">
                            No messages yet. Start the conversation.
                        </div>
                    )}
                    {messages.map((msg, i) => {
                        const isMe = msg.author_id === currentUser?.id;
                        return (
                            <div key={msg.id} className={cn("flex gap-3 max-w-[85%]", isMe ? "ml-auto flex-row-reverse" : "")}>
                                <Avatar className="w-8 h-8 flex-shrink-0">
                                    <AvatarImage src={msg.author?.avatar} />
                                    <AvatarFallback>{msg.author?.name?.[0] || '?'}</AvatarFallback>
                                </Avatar>

                                <div className={cn("space-y-1", isMe ? "items-end flex flex-col" : "")}>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-zinc-700">{msg.author?.name}</span>
                                        <span className="text-[10px] text-zinc-400">{formatDistanceToNow(new Date(msg.created_at))} ago</span>
                                        {/* Security Badge for Non-Clients */}
                                        {currentUser?.role !== 'CLIENT' && (
                                            msg.is_internal ?
                                                <Lock className="w-3 h-3 text-zinc-400" /> :
                                                <Globe className="w-3 h-3 text-blue-400" />
                                        )}
                                    </div>
                                    <div className={cn(
                                        "p-3 rounded-2xl text-sm leading-relaxed",
                                        isMe ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-zinc-100 text-zinc-800 rounded-tl-none",
                                        msg.is_internal && !isMe ? "bg-red-50 border border-red-100 text-zinc-900" : "" // Highlight internal msgs slightly
                                    )}>
                                        {msg.content}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={scrollRef} />
                </div>
            </div>

            {/* Input Area */}
            <div className="p-3 border-t bg-background">
                {currentUser?.role !== 'CLIENT' && (
                    <div className="mb-2 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 transition-colors duration-300">
                            {willBeInternal ? (
                                <>
                                    <Lock className="w-3 h-3 text-zinc-400" />
                                    <span className="text-zinc-500">Internal Note (Hidden from Client)</span>
                                </>
                            ) : (
                                <>
                                    <Globe className="w-3 h-3 text-blue-500 animate-pulse" />
                                    <span className="text-blue-600 font-medium">Public Message (Visible to Client)</span>
                                </>
                            )}
                        </div>
                        <div className="text-muted-foreground opacity-70">
                            Tip: Tag <span className="font-mono text-xs bg-zinc-100 px-1 rounded">@Client</span> to make public
                        </div>
                    </div>
                )}

                <div className="flex gap-2">
                    <Input
                        placeholder={currentUser?.role === 'CLIENT' ? "Ask a question..." : "Type a message... (@Client to mention)"}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        disabled={sending}
                        className="flex-1"
                    />
                    <Button size="icon" onClick={handleSend} disabled={sending || !newMessage.trim()}>
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
