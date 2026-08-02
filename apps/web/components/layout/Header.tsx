'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User as UserIcon } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Button } from '@repo/ui/components/button';

interface User {
  fullName: string;
  email: string;
}

interface HeaderProps {
  title: string;
  user: User | null;
}

export function Header({ title, user }: HeaderProps) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (error) {
      console.error('Logout failed:', error);
      // Fallback redirect anyway
      router.push('/login');
    }
  };

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
      <div className="flex flex-1 items-center">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-3">
          <div className="flex flex-col text-right">
            <span className="text-sm font-medium leading-none">{user?.fullName || 'Loading...'}</span>
            <span className="text-xs text-muted-foreground mt-1">{user?.email || ''}</span>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
            <UserIcon className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout" className="text-muted-foreground hover:text-foreground">
          <LogOut className="h-5 w-5" />
          <span className="sr-only">Logout</span>
        </Button>
      </div>
    </header>
  );
}
