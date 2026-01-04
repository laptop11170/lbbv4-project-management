import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/types';
import { Users, Shield, PenTool, GripVertical } from 'lucide-react';

interface RoleSwitcherProps {
    currentRole: UserRole;
    onRoleChange: (role: UserRole) => void;
}

export function RoleSwitcher({ currentRole, onRoleChange }: RoleSwitcherProps) {
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStart = useRef({ x: 0, y: 0 });
    const startPos = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging) return;
            const dx = e.clientX - dragStart.current.x;
            const dy = e.clientY - dragStart.current.y;
            setPosition({
                x: startPos.current.x + dx,
                y: startPos.current.y + dy
            });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        dragStart.current = { x: e.clientX, y: e.clientY };
        startPos.current = { ...position };
    };

    return (
        <div
            className="fixed bottom-4 right-4 z-50 flex items-center gap-1 p-1 pr-2 bg-background/90 backdrop-blur-md border rounded-full shadow-2xl transition-shadow hover:shadow-xl"
            style={{
                transform: `translate(${position.x}px, ${position.y}px)`,
                cursor: isDragging ? 'grabbing' : 'default'
            }}
        >
            {/* Drag Handle */}
            <div
                onMouseDown={handleMouseDown}
                className="p-1.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
                title="Drag to move"
            >
                <GripVertical className="w-4 h-4" />
            </div>

            <div className="h-4 w-px bg-border mx-0.5" />

            <Button
                variant={currentRole === 'CLIENT' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onRoleChange('CLIENT')}
                className={`rounded-full h-7 px-3 text-xs ${currentRole === 'CLIENT' ? 'shadow-sm' : 'text-muted-foreground'}`}
            >
                <Users className="w-3 h-3 mr-1.5" />
                Client
            </Button>
            <Button
                variant={currentRole === 'MANAGER' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onRoleChange('MANAGER')}
                className={`rounded-full h-7 px-3 text-xs ${currentRole === 'MANAGER' ? 'shadow-sm' : 'text-muted-foreground'}`}
            >
                <Shield className="w-3 h-3 mr-1.5" />
                Manager
            </Button>
            <Button
                variant={currentRole === 'EDITOR' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onRoleChange('EDITOR')}
                className={`rounded-full h-7 px-3 text-xs ${currentRole === 'EDITOR' ? 'shadow-sm' : 'text-muted-foreground'}`}
            >
                <PenTool className="w-3 h-3 mr-1.5" />
                Editor
            </Button>
            <Button
                variant={currentRole === 'SUPER_ADMIN' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onRoleChange('SUPER_ADMIN')}
                className={`rounded-full h-7 px-3 text-xs ${currentRole === 'SUPER_ADMIN' ? 'shadow-sm' : 'text-muted-foreground'}`}
            >
                <Shield className="w-3 h-3 mr-1.5" />
                Super Admin
            </Button>
        </div>
    );
}
