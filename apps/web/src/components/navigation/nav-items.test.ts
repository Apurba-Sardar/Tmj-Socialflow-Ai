import { describe, expect, it } from 'vitest';

import { isActive, NAV_GROUPS, NAV_ITEMS } from './nav-items';

describe('NAV_ITEMS', () => {
  it('lists the eight pages in group order', () => {
    expect(NAV_GROUPS).toEqual(['Publish', 'Content', 'Setup']);
    expect(NAV_ITEMS.map((item) => `${item.group}:${item.href}`)).toEqual([
      'Publish:/dashboard',
      'Publish:/scheduler',
      'Publish:/ai-pipeline',
      'Publish:/campaigns',
      'Publish:/automation',
      'Content:/wordpress-hub',
      'Content:/media-library',
      'Setup:/admin/channels',
    ]);
  });

  it('has no duplicate destinations', () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('marks exactly three primary items for the bottom bar', () => {
    expect(NAV_ITEMS.filter((item) => item.primary).map((item) => item.href)).toEqual([
      '/dashboard',
      '/scheduler',
      '/ai-pipeline',
    ]);
  });
});

describe('isActive', () => {
  it('matches the exact route', () => {
    expect(isActive('/dashboard', '/dashboard')).toBe(true);
    expect(isActive('/admin/channels', '/admin/channels')).toBe(true);
  });

  it('matches nested routes', () => {
    expect(isActive('/wordpress-hub/abc', '/wordpress-hub')).toBe(true);
  });

  it('does not match a route that only shares a prefix', () => {
    expect(isActive('/dashboard-old', '/dashboard')).toBe(false);
    expect(isActive('/scheduler', '/dashboard')).toBe(false);
  });
});
