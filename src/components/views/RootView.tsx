"use client";
import React, { useState } from 'react';
import ClientView from '@/components/views/ClientView';
import ManagerView from '@/components/views/ManagerView';
import EditorView from '@/components/views/EditorView';
import AdminView from '@/components/views/AdminView';
import { RoleSwitcher } from '@/components/dev/RoleSwitcher';
import { UserRole } from '@/types';

export default function RootView() {
    const [currentRole, setCurrentRole] = useState<UserRole>('CLIENT');
    const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(null);

    const handleImpersonate = (role: UserRole, userId: string) => {
        setImpersonatedUserId(userId);
        setCurrentRole(role);
    };

    // Reset impersonation when manually switching roles via dev tool
    const handleRoleChange = (role: UserRole) => {
        setImpersonatedUserId(null); // Clear impersonation logic when switching normally
        setCurrentRole(role);
    };

    return (
        <>
            {currentRole === 'CLIENT' && <ClientView viewingAsClientId={impersonatedUserId || undefined} />}
            {currentRole === 'MANAGER' && <ManagerView viewingAsUserId={impersonatedUserId || undefined} />}
            {currentRole === 'EDITOR' && <EditorView viewingAsUserId={impersonatedUserId || undefined} />}
            {currentRole === 'SUPER_ADMIN' && <AdminView onImpersonate={handleImpersonate} />}

            <RoleSwitcher currentRole={currentRole} onRoleChange={handleRoleChange} />
        </>
    );
}
