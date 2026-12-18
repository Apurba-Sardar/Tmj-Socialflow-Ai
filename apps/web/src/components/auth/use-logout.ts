'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';

import { ACCESS_TOKEN_COOKIE } from '@/lib/auth-constants';
import { getApiBaseUrl } from '@/lib/env';

export function useLogout(): () => Promise<void> {
  const router = useRouter();

  return useCallback(async () => {
    try {
      await fetch(`${getApiBaseUrl()}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // The development fallback session is local to the browser.
    }

    document.cookie = `${ACCESS_TOKEN_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
    router.replace('/login');
    router.refresh();
  }, [router]);
}
