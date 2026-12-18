'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';

import { Sheet } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

import type { ShellUser } from './app-shell';
import { NavList, UserBlock } from './app-sidebar';
import { isActive, NAV_ITEMS } from './nav-items';

const PRIMARY_ITEMS = NAV_ITEMS.filter((item) => item.primary);
const MORE_ITEMS = NAV_ITEMS.filter((item) => !item.primary);

const tabClass =
  'sf-focus-ring flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium';

export function AppBottomBar({ user }: { user: ShellUser }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);

  // Closing without navigating returns focus to the control that opened it.
  function onMoreOpenChange(open: boolean) {
    setMoreOpen(open);
    if (!open) moreButton.current?.focus();
  }
  const moreActive = MORE_ITEMS.some((item) => isActive(pathname, item.href));

  return (
    <>
      <nav
        aria-label="Quick"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {PRIMARY_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              aria-current={active ? 'page' : undefined}
              className={cn(tabClass, active ? 'text-primary' : 'text-muted-foreground')}
              href={item.href}
              key={item.href}
            >
              <Icon aria-hidden="true" className="h-5 w-5" />
              {item.shortLabel}
            </Link>
          );
        })}
        <button
          aria-expanded={moreOpen}
          className={cn(tabClass, moreActive ? 'text-primary' : 'text-muted-foreground')}
          onClick={() => {
            setMoreOpen(true);
          }}
          ref={moreButton}
          type="button"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
          More
        </button>
      </nav>
      <Sheet label="More" onOpenChange={onMoreOpenChange} open={moreOpen}>
        <div className="flex h-full flex-col gap-5 px-3 pb-4 pt-14">
          <nav aria-label="More pages" className="flex-1">
            <NavList
              items={MORE_ITEMS}
              onNavigate={() => {
                setMoreOpen(false);
              }}
            />
          </nav>
          <UserBlock user={user} />
        </div>
      </Sheet>
    </>
  );
}
