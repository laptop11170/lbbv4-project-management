import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VoiceRecorder } from './VoiceRecorder';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { mockDB } from '@/lib/mock-db';
import { Comment, User } from '@/types';
import { Send, Lock, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface ChannelChatProps {
    channelId: string; // The generic context ID
    currentUser: User | null;
    className?: string;
    placeholder?: string;
}

export function ChannelChat({ channelId, currentUser, className, placeholder }: ChannelChatProps) {
    const [messages, setMessages] = useState<(Comment & { author?: User })[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [isVoiceMode, setIsVoiceMode] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const lastMessageCount = useRef(0);

    const refreshChat = async () => {
        if (!currentUser || !channelId) return;

        try {
            const [rawComments, allUsers] = await Promise.all([
                mockDB.getComments(channelId),
                mockDB.getClients().then(async clients => {
                    const editors = await mockDB.getAllEditors();
                    const manager = await mockDB.getCurrentUser('MANAGER');
                    return [...clients, ...editors, manager];
                })
            ]);

            // Map authors
            let enriched = rawComments.map(c => ({
                ...c,
                author: allUsers.find(u => u.id === c.author_id)
            }));

            // Filter Visibility
            if (currentUser.role === 'CLIENT') {
                enriched = enriched.filter(c => !c.is_internal);
            }

            // Sort
            enriched.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

            // Mark as read immediately since we are viewing the chat
            if (enriched.length > 0) {
                await mockDB.markChannelAsRead(currentUser.id, channelId);
            }

            // Only update state if different to prevent re-renders
            // Simulating a simple check by length or ID comparison would be better
            setMessages(prev => {
                if (prev.length === enriched.length && prev[prev.length - 1]?.id === enriched[enriched.length - 1]?.id) return prev;
                return enriched;
            });

            // Auto scroll ONLY if new message was added
            if (enriched.length > lastMessageCount.current) {
                setTimeout(() => {
                    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
                lastMessageCount.current = enriched.length;
            }

        } catch (e) {
            console.error(e);
        }
    };

    // Reset message count when channel changes so we scroll to bottom of new channel
    useEffect(() => {
        lastMessageCount.current = 0;
        setMessages([]); // Clear messages to avoid flash of old content
    }, [channelId]);

    useEffect(() => {
        refreshChat();
        const interval = setInterval(refreshChat, 3000);
        return () => clearInterval(interval);
    }, [channelId, currentUser]);

    const handleSend = async () => {
        if (!newMessage.trim() || !currentUser) return;

        let finalContent = newMessage;
        let isInternal = false;

        if (currentUser.role !== 'CLIENT') {
            // Logic:
            // 1. DMs are ALWAYS public (unless specifically system override but we default to public here)
            // 2. Project Channels default to Public unless /internal is used

            if (channelId.startsWith('dm_')) {
                isInternal = false;
            } else {
                // Project Channel
                if (finalContent.startsWith('/internal ')) {
                    isInternal = true;
                    finalContent = finalContent.replace('/internal ', '');
                } else {
                    isInternal = false;
                }
            }
        }

        setSending(true);
        try {
            await mockDB.addComment({
                channel_id: channelId,
                author_id: currentUser.id,
                content: finalContent,
                is_internal: isInternal
            });
            setNewMessage('');
            refreshChat();
        } finally {
            setSending(false);
        }
    };

    const handleVoiceNote = async (url: string) => {
        if (!currentUser) return;
        setIsVoiceMode(false); // Reset UI

        // Voice Notes in DMs = Public. In Projects = Public (default)
        // If we want internal voice notes, we'd need a UI toggle on the recorder. 
        // For now, assuming voice notes are communication methods intended to be heard.
        const isInternal = false;

        await mockDB.addComment({
            channel_id: channelId,
            author_id: currentUser.id,
            content: "Voice Note",
            media_url: url,
            media_type: 'audio',
            is_internal: isInternal
        });
        refreshChat();
    };

    return (
        <div className={cn("flex flex-col h-full bg-background relative", className)}>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 scroller min-h-0">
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
                                        {currentUser?.role !== 'CLIENT' && (
                                            msg.is_internal ? <Lock className="w-3 h-3 text-zinc-400" /> : <Globe className="w-3 h-3 text-blue-400" />
                                        )}
                                    </div>
                                    <div className={cn(
                                        "p-3 rounded-2xl text-sm leading-relaxed min-w-[200px]",
                                        isMe ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-zinc-100 text-zinc-800 rounded-tl-none",
                                        msg.is_internal && !isMe ? "bg-red-50 border border-red-100 text-zinc-900" : ""
                                    )}>
                                        {msg.media_type === 'audio' && msg.media_url ? (
                                            <div className="flex flex-col gap-2">
                                                <audio controls src={msg.media_url} className="w-full h-8 max-w-[240px]" />
                                                <span className="text-[10px] opacity-70">Voice Note</span>
                                            </div>
                                        ) : (
                                            msg.content
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={scrollRef} />
                </div>
            </div>

            {/* Input Area */}
            <div className="p-4 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                {/* Internal Warning Hint */}
                {currentUser?.role !== 'CLIENT' && (
                    <div className="mb-2 flex items-center justify-between text-xs">
                        {/* Toggle for Internal/Public - disabled for DMs as DMs should be visible unless System Note */}
                        {channelId.startsWith('dm_') ? (
                            <div className="flex items-center gap-1.5 text-zinc-500">
                                <Globe className="w-3 h-3" />
                                <span>Direct Message (Public)</span>
                            </div>
                        ) : (
                            <button
                                onClick={() => setNewMessage((prev) => prev.startsWith('/internal ') ? prev.replace('/internal ', '') : `/internal ${prev}`)}
                                className="flex items-center gap-1.5 cursor-pointer hover:bg-zinc-100 p-1 rounded"
                            >
                                {newMessage.startsWith('/internal ') ? (
                                    <>
                                        <Lock className="w-3 h-3 text-red-500" />
                                        <span className="text-red-500 font-medium">Internal Note (Click to make Public)</span>
                                    </>
                                ) : (
                                    <>
                                        <Globe className="w-3 h-3 text-blue-500" />
                                        <span className="text-blue-600 font-medium">Public Message (Click to make Internal)</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                )}

                <div className="flex gap-2 items-center">
                    {/* ... (Existing Recorder Logic) ... */}
                    {isVoiceMode ? (
                        <VoiceRecorder
                            onRecordStart={() => setIsVoiceMode(true)}
                            onRecordingComplete={handleVoiceNote}
                            onCancel={() => setIsVoiceMode(false)}
                            className="flex-1"
                        />
                    ) : (
                        <>
                            <Input
                                placeholder={placeholder || (currentUser?.role === 'CLIENT' ? "Type a message..." : "Type a message... (Prefix '/internal ' for team-only)")}
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                disabled={sending}
                                className={cn("flex-1", newMessage.startsWith('/internal ') && "bg-red-50 border-red-200 text-red-900 placeholder:text-red-400")}
                            />
                            {/* Mic Button triggers Voice Mode */}
                            {!newMessage.trim() && (
                                <VoiceRecorder
                                    onRecordStart={() => setIsVoiceMode(true)}
                                    onRecordingComplete={handleVoiceNote}
                                    onCancel={() => setIsVoiceMode(false)}
                                    className="w-auto"
                                />
                            )}
                        </>
                    )}

                    {(!isVoiceMode && newMessage.trim().length > 0) && (
                        <Button size="icon" onClick={handleSend} disabled={sending}>
                            <Send className="w-4 h-4" />
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
