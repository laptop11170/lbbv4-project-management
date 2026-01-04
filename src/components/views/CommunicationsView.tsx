import React, { useEffect, useState } from 'react';
import { User, Channel } from '@/types';
import { mockDB } from '@/lib/mock-db';
import { ChannelChat } from '@/components/communications/ChannelChat';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { Menu, MessageSquare, Hash, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CommunicationsViewProps {
    currentUser: User;
    onBack: () => void;
    targetChannelId?: string | null;
}

export function CommunicationsView({ currentUser, onBack, targetChannelId }: CommunicationsViewProps) {
    const [channels, setChannels] = useState<Channel[]>([]);
    const [selectedChannelId, setSelectedChannelId] = useState<string | null>(targetChannelId || null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const hasInitializedSelection = React.useRef(false);

    useEffect(() => {
        const loadChannels = async () => {
            const data = await mockDB.getChannels(currentUser.id);
            setChannels(prev => {
                // Optimization: Only update if changed (deep compare or length check could be better but JSON stringify is simple for small data)
                if (JSON.stringify(prev) === JSON.stringify(data)) return prev;
                return data;
            });

            // Only select default on FIRST load or if we have no selection
            if (!hasInitializedSelection.current && data.length > 0) {
                if (targetChannelId) {
                    setSelectedChannelId(targetChannelId);
                } else if (!selectedChannelId) {
                    setSelectedChannelId(data[0].id);
                }
                hasInitializedSelection.current = true;
            }
        };
        loadChannels();
        // Poll
        const interval = setInterval(loadChannels, 5000);
        return () => clearInterval(interval);
    }, [currentUser.id]); // Removed targetChannelId from dependency to avoid re-triggering init logic

    // Handle Deep Linking Prop Updates (Distinct from polling)
    useEffect(() => {
        if (targetChannelId) {
            setSelectedChannelId(targetChannelId);
            hasInitializedSelection.current = true;
        }
    }, [targetChannelId]);

    const handleSelectChannel = async (id: string) => {
        setSelectedChannelId(id);
        setMobileOpen(false);
        // Mark as read
        if (currentUser) {
            await mockDB.markChannelAsRead(currentUser.id, id);
            // Optimistically update or re-fetch logic handled by poll, but we can force update local state for snappiness
            setChannels(prev => prev.map(c => c.id === id ? { ...c, unread_count: 0 } : c));
        }
    };

    const selectedChannel = channels.find(c => c.id === selectedChannelId);

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="font-bold text-lg flex items-center gap-2 text-foreground">
                    <MessageSquare className="w-5 h-5" />
                    Messages
                </h2>
                <Button variant="ghost" size="icon" onClick={onBack} title="Back to Dashboard">
                    <ArrowLeft className="w-5 h-5 text-muted-foreground" />
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0">
                <div className="p-3 space-y-6">
                    {/* Direct Messages - Clients */}
                    <div>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">Clients</h3>
                        <div className="space-y-1">
                            {channels.filter(c => c.type === 'DM' && c.participants.some(p => p.role === 'CLIENT')).map(channel => (
                                <button
                                    key={channel.id}
                                    onClick={() => handleSelectChannel(channel.id)}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
                                        selectedChannelId === channel.id
                                            ? "bg-zinc-200 dark:bg-zinc-800 text-foreground"
                                            : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800/50"
                                    )}
                                >
                                    <Avatar className="w-6 h-6">
                                        <AvatarImage src={channel.avatar} />
                                        <AvatarFallback>{channel.name[0]}</AvatarFallback>
                                    </Avatar>
                                    <span className="truncate">{channel.name}</span>
                                    {channel.unread_count && channel.unread_count > 0 ? (
                                        <Badge variant="destructive" className="ml-auto text-[10px] px-1.5 py-0 h-4">{channel.unread_count}</Badge>
                                    ) : null}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Direct Messages - Editors */}
                    <div>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2 mt-4">Editors</h3>
                        <div className="space-y-1">
                            {channels.filter(c => c.type === 'DM' && c.participants.some(p => p.role === 'EDITOR')).map(channel => (
                                <button
                                    key={channel.id}
                                    onClick={() => handleSelectChannel(channel.id)}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
                                        selectedChannelId === channel.id
                                            ? "bg-zinc-200 dark:bg-zinc-800 text-foreground"
                                            : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800/50"
                                    )}
                                >
                                    <Avatar className="w-6 h-6">
                                        <AvatarImage src={channel.avatar} />
                                        <AvatarFallback>{channel.name[0]}</AvatarFallback>
                                    </Avatar>
                                    <span className="truncate">{channel.name}</span>
                                    {channel.unread_count && channel.unread_count > 0 ? (
                                        <Badge variant="destructive" className="ml-auto text-[10px] px-1.5 py-0 h-4">{channel.unread_count}</Badge>
                                    ) : null}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Proj Channels */}
                    <div>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">Projects</h3>
                        <div className="space-y-1">
                            {channels.filter(c => c.type === 'PROJECT').map(channel => (
                                <button
                                    key={channel.id}
                                    onClick={() => handleSelectChannel(channel.id)}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
                                        selectedChannelId === channel.id
                                            ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                                            : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800/50"
                                    )}
                                >
                                    <div className="bg-zinc-200 dark:bg-zinc-800 w-6 h-6 rounded flex items-center justify-center text-muted-foreground">
                                        <Hash className="w-3 h-3" />
                                    </div>
                                    <span className="truncate">{channel.name.replace('# ', '')}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex bg-background h-screen overflow-hidden">
            {/* Desktop Sidebar */}
            <div className="hidden md:block w-72 h-full flex-shrink-0">
                <SidebarContent />
            </div>

            {/* Mobile Header */}
            <div className="md:hidden absolute top-0 left-0 right-0 h-14 bg-background border-b z-20 flex items-center px-4">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="-ml-2">
                            <Menu className="w-5 h-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="p-0 w-80 border-r bg-background">
                        <SheetTitle className="sr-only">Channels</SheetTitle>
                        <SidebarContent />
                    </SheetContent>
                </Sheet>
                <div className="ml-2 font-semibold truncate">
                    {selectedChannel?.name || 'Messages'}
                </div>
                <Button variant="ghost" size="icon" onClick={onBack} className="ml-auto">
                    <ArrowLeft className="w-5 h-5" />
                </Button>
            </div>

            {/* Chat Area */}
            <div className={cn("flex-1 pt-14 md:pt-0 h-full flex flex-col bg-background", !selectedChannelId && "items-center justify-center")}>
                {selectedChannelId ? (
                    <div className="flex flex-col h-full animate-in fade-in duration-300">
                        <div className="h-14 border-b flex items-center px-6 justify-between flex-shrink-0 hidden md:flex">
                            <div className="flex items-center gap-3">
                                {selectedChannel?.type === 'DM' ? (
                                    <Avatar className="w-8 h-8">
                                        <AvatarImage src={selectedChannel.avatar} />
                                        <AvatarFallback>{selectedChannel.name[0]}</AvatarFallback>
                                    </Avatar>
                                ) : (
                                    <div className="bg-zinc-100 dark:bg-zinc-800 p-2 rounded-lg">
                                        <Hash className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
                                    </div>
                                )}
                                <div>
                                    <h2 className="font-semibold text-foreground">{selectedChannel?.name}</h2>
                                    <p className="text-xs text-muted-foreground">
                                        {selectedChannel?.participants.length} participants
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden min-h-0">
                            <ChannelChat
                                channelId={selectedChannelId}
                                currentUser={currentUser}
                                className="h-full border-none"
                                placeholder={selectedChannel?.type === 'DM' ? `Message ${selectedChannel.name}` : undefined}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="text-center text-muted-foreground">
                        <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p>Select a conversation to start chatting</p>
                    </div>
                )}
            </div>
        </div>
    );
}
