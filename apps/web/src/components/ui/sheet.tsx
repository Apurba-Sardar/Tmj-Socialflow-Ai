'use client';

import { useEffect, useRef, type ReactNode } from 'react';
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
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onOpenChange(false);
        return;
      }

      if (event.key !== 'Tab' || !panel.current) return;

      // Keep Tab and Shift+Tab cycling inside the dialog while it is open.
      const focusable = Array.from(
        panel.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      const active = document.activeElement;
      const outside = !panel.current.contains(active);

      if (event.shiftKey && (active === first || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault();
        first.focus();
      }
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
        ref={panel}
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
