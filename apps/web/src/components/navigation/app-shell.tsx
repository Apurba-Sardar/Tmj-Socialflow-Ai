import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { BrandIcon } from '@/components/brand/brand-icon';

import type { Route } from 'next';

import { AppBottomBar } from './app-bottom-bar';
import { AppSidebar } from './app-sidebar';

export interface ShellUser {
  email: string;
  role?: string;
  displayName?: string;
}

export interface AppShellProps {
  user: ShellUser;
  title: string;
  subtitle?: string;
  back?: { href: Route; label: string };
  actions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ user, title, subtitle, back, actions, children }: AppShellProps) {
  return (
    <div className="sf-app-bg min-h-screen text-foreground">
      {/* .sf-app-bg forces position: relative on its direct children, so the
          fixed sidebar and bottom bar live inside this wrapper instead. */}
      <div>
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-border bg-card lg:block">
          <AppSidebar user={user} />
        </aside>
        <div className="min-w-0 pb-20 lg:pb-0 lg:pl-60" data-testid="shell-content">
          {/* Sticky only where there is room: on a phone the title and its actions
              can take three rows, which is too much to pin over the content. */}
          <header className="top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl lg:sticky">
            <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
              <BrandIcon className="h-7 w-7 rounded-md lg:hidden" />
              {back ? (
                <Link
                  className="sf-focus-ring flex items-center gap-1 rounded-md text-sm text-muted-foreground hover:text-foreground"
                  href={back.href}
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  {back.label}
                </Link>
              ) : null}
              <div className="min-w-32 flex-1">
                <h1 className="truncate text-lg font-semibold text-foreground">{title}</h1>
                {subtitle ? (
                  <p className="hidden truncate text-sm text-muted-foreground md:block">
                    {subtitle}
                  </p>
                ) : null}
              </div>
              {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
          </header>
          {children}
        </div>
        <AppBottomBar user={user} />
      </div>
    </div>
  );
}
