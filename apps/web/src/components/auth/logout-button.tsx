'use client';

import { LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useLogout } from './use-logout';

export function LogoutButton() {
  const logout = useLogout();

  return (
    <Button
      className="whitespace-nowrap"
      variant="outline"
      onClick={() => {
        void logout();
      }}
    >
      <LogOut className="h-4 w-4" />
      <span className="hidden sm:inline">Sign out</span>
    </Button>
  );
}
