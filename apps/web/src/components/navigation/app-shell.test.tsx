import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppShell } from './app-shell';

let pathname = '/scheduler';

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock('@/components/brand/brand-icon', () => ({
  BrandIcon: () => <span data-testid="brand" />,
}));

const user = { email: 'editor@example.com', role: 'SUPER_ADMIN' };

function renderShell(overrides: Partial<Parameters<typeof AppShell>[0]> = {}) {
  return render(
    <AppShell title="Scheduler" user={user} {...overrides}>
      <p>Page body</p>
    </AppShell>,
  );
}

describe('AppShell', () => {
  beforeEach(() => {
    pathname = '/scheduler';
  });
  afterEach(cleanup);

  it('renders the title, actions and page content', () => {
    renderShell({ subtitle: 'Plan the week', actions: <button type="button">New post</button> });

    expect(screen.getByRole('heading', { name: 'Scheduler' })).toBeTruthy();
    expect(screen.getByText('Plan the week')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New post' })).toBeTruthy();
    expect(screen.getByText('Page body')).toBeTruthy();
  });

  it('lists all eight destinations in the sidebar, grouped', () => {
    renderShell();
    const sidebar = screen.getByRole('navigation', { name: 'Main' });

    expect(
      within(sidebar)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Dashboard',
      'Scheduler',
      'AI pipeline',
      'Campaigns',
      'Automation',
      'WordPress hub',
      'Media',
      'Channels',
    ]);
    for (const group of ['Publish', 'Content', 'Setup']) {
      expect(within(sidebar).getByText(group)).toBeTruthy();
    }
  });

  it('marks only the current page as active', () => {
    renderShell();
    const sidebar = screen.getByRole('navigation', { name: 'Main' });
    const current = within(sidebar)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');

    expect(current.map((link) => link.textContent)).toEqual(['Scheduler']);
  });

  it('keeps the parent active on a nested route', () => {
    pathname = '/wordpress-hub/abc';
    renderShell({ title: 'Post' });
    const sidebar = screen.getByRole('navigation', { name: 'Main' });

    expect(
      within(sidebar).getByRole('link', { name: 'WordPress hub' }).getAttribute('aria-current'),
    ).toBe('page');
  });

  it('shows the email local part when there is no display name', () => {
    renderShell();

    expect(screen.getAllByText('editor').length).toBeGreaterThan(0);
    expect(screen.queryByText('undefined')).toBeNull();
  });

  it('shows the display name when there is one', () => {
    renderShell({ user: { ...user, displayName: 'Priya' } });

    expect(screen.getAllByText('Priya').length).toBeGreaterThan(0);
  });

  it('renders a back link when given one', () => {
    renderShell({ back: { href: '/wordpress-hub', label: 'Hub' } });

    expect(screen.getByRole('link', { name: 'Hub' }).getAttribute('href')).toBe('/wordpress-hub');
  });

  it('shows three primary links and More in the bottom bar', () => {
    renderShell();
    const bar = screen.getByRole('navigation', { name: 'Quick' });

    expect(
      within(bar)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Home', 'Schedule', 'Pipeline']);
    expect(within(bar).getByRole('button', { name: 'More' })).toBeTruthy();
  });

  it('opens the More sheet with the remaining links and closes it on Escape', () => {
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    const sheet = screen.getByRole('dialog', { name: 'More' });

    expect(
      within(sheet)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Campaigns', 'Automation', 'WordPress hub', 'Media', 'Channels']);
    expect(within(sheet).getByRole('button', { name: 'Sign out' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'More' })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'More' }));
  });

  it('keeps keyboard focus inside the More sheet', () => {
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    const sheet = screen.getByRole('dialog', { name: 'More' });
    const focusable = within(sheet)
      .getAllByRole('button')
      .concat(within(sheet).getAllByRole('link'));
    const close = within(sheet).getByRole('button', { name: 'Close' });
    const signOut = within(sheet).getByRole('button', { name: 'Sign out' });

    expect(focusable.length).toBeGreaterThan(2);

    signOut.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(signOut);
  });

  it('reserves room for the title beside the actions', () => {
    renderShell({ actions: <button type="button">New post</button> });

    const titleBlock = screen.getByRole('heading', { name: 'Scheduler' }).parentElement;
    expect(titleBlock?.className).toContain('min-w-32');
  });

  it('closes the More sheet when a link is chosen', () => {
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'More' })).getByText('Campaigns'));

    expect(screen.queryByRole('dialog', { name: 'More' })).toBeNull();
  });

  it('pads the content so the bottom bar never covers it', () => {
    renderShell();

    expect(screen.getByTestId('shell-content').className).toContain('pb-20');
    expect(screen.getByTestId('shell-content').className).toContain('lg:pb-0');
  });
});
