'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Moon, Sun } from 'lucide-react';

import { useLogout } from '@/components/auth/use-logout';
import { BrandIcon } from '@/components/brand/brand-icon';
import { useTheme } from '@/components/theme/use-theme';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type { ShellUser } from './app-shell';
import { isActive, NAV_GROUPS, NAV_ITEMS, type NavItem } from './nav-items';

export function displayNameFor(user: ShellUser): string {
  // Empty strings must fall through to the next candidate, so || is intended.
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
  return user.displayName?.trim() || user.email.split('@')[0] || user.email;
}

export function roleLabelFor(user: ShellUser): string {
  const role = user.role ?? 'Member';
  const words = role.toLowerCase().split('_');
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-4">
      {NAV_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group);
        if (!groupItems.length) return null;

        return (
          <div key={group}>
            <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">{group}</p>
            <ul className="flex flex-col gap-0.5">
              {groupItems.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'sf-focus-ring flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                      href={item.href}
                      onClick={onNavigate}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function UserBlock({ user }: { user: ShellUser }) {
  const logout = useLogout();
  const { isDark, toggle } = useTheme();

  return (
    <div className="border-t border-border pt-3">
      <div className="px-3">
        <p className="truncate text-sm font-medium text-foreground">{displayNameFor(user)}</p>
        <p className="truncate text-xs text-muted-foreground">{roleLabelFor(user)}</p>
      </div>
      <div className="mt-3 flex gap-2 px-1">
        <Button
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={toggle}
          size="sm"
          variant="ghost"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button
          className="flex-1 justify-start"
          onClick={() => {
            void logout();
          }}
          size="sm"
          variant="ghost"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );
}

export function AppSidebar({ user }: { user: ShellUser }) {
  return (
    <div className="flex h-full flex-col gap-5 px-3 py-4">
      <Link className="flex items-center gap-2.5 px-2" href="/dashboard">
        <BrandIcon className="h-8 w-8 rounded-lg" priority />
        <span className="font-display text-sm font-semibold text-foreground">TMJ SocialFlow</span>
      </Link>
      <nav aria-label="Main" className="flex-1 overflow-y-auto">
        <NavList items={NAV_ITEMS} />
      </nav>
      <UserBlock user={user} />
    </div>
  );
}
