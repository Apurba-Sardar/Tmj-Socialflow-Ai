'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function Sheet({
  open,
  onOpenChange,
  label = 'Navigation',
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onOpenChange(false);
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        aria-label={`Close ${label.toLowerCase()}`}
        className="absolute inset-0 bg-background/75 backdrop-blur-md"
        onClick={() => {
          onOpenChange(false);
        }}
        tabIndex={-1}
        type="button"
      />
      <aside
        aria-label={label}
        aria-modal="true"
        className="absolute inset-y-3 left-3 w-[18rem] overflow-y-auto rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
        role="dialog"
      >
        <div className="absolute right-3 top-3">
          <Button
            aria-label="Close"
            autoFocus
            onClick={() => {
              onOpenChange(false);
            }}
            size="sm"
            variant="ghost"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        {children}
      </aside>
    </div>
  );
}
