// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const src = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

function read(path: string): string {
  return readFileSync(resolve(src, path), 'utf8');
}

const topBarPages = [
  'components/ai-pipeline/ai-pipeline.tsx',
  'components/campaigns/campaign-management.tsx',
  'components/admin/channel-management.tsx',
  'app/automation/page.tsx',
  'components/wordpress/wordpress-post-detail.tsx',
];

describe('pages use the shared shell', () => {
  it.each(topBarPages)('%s renders AppShell and no private chrome', (path) => {
    const source = read(path);

    expect(source).toContain('<AppShell');
    expect(source).not.toContain('AppHeader');
    expect(source).not.toContain('sf-app-bg');
    expect(source).not.toContain("'socialflow-theme'");
    expect(source).not.toContain("'sf-theme'");
  });

  const sidebarPages = [
    ['components/scheduler/post-scheduler.tsx', 'SchedulerSidebar'],
    ['components/media/media-library.tsx', 'MediaSidebar'],
    ['components/wordpress/wordpress-hub.tsx', 'HubSidebar'],
  ] as const;

  it.each(sidebarPages)('%s renders AppShell and drops %s', (path, sidebar) => {
    const source = read(path);

    expect(source).toContain('<AppShell');
    expect(source).not.toContain(sidebar);
    expect(source).not.toContain('AppHeader');
    expect(source).not.toContain('LogoutButton');
    expect(source).not.toContain('sf-app-bg');
    expect(source).not.toContain("'socialflow-theme'");
  });

  it('the dashboard renders AppShell, keeps its tools, and drops its private chrome', () => {
    const source = read('components/dashboard/enterprise-dashboard.tsx');

    expect(source).toContain('<AppShell');
    for (const removed of ['DashboardSidebar', 'DashboardHeader', 'LogoutButton', 'sf-app-bg']) {
      expect(source, removed).not.toContain(removed);
    }
    expect(source).not.toContain("'socialflow-theme'");
    for (const kept of ['Search dashboard', 'Create new', 'aria-label="Notifications"']) {
      expect(source, kept).toContain(kept);
    }
    // Every in-page link must point at a section the dashboard renders. The
    // analytics panel exists in the file but is not rendered, so no link to it.
    const anchors = [...source.matchAll(/href="#([a-z-]+)"/g)].map((match) => match[1] ?? '');
    expect(anchors).toEqual(['queue', 'approvals', 'ai']);
    for (const anchor of anchors) {
      expect(source, anchor).toContain(`id="${anchor}"`);
    }
  });

  it('leaves the page title to the shell: no migrated page renders its own h1', () => {
    const files = [
      ...topBarPages,
      ...sidebarPages.map(([path]) => path),
      'components/dashboard/enterprise-dashboard.tsx',
    ];

    for (const path of files) {
      expect(read(path), path).not.toContain('<h1');
    }
  });

  it('no page refers to the old header or the wrong theme key', () => {
    const files = [
      ...topBarPages,
      ...sidebarPages.map(([path]) => path),
      'components/dashboard/enterprise-dashboard.tsx',
    ];

    for (const path of files) {
      expect(read(path), path).not.toContain('app-header');
      expect(read(path), path).not.toContain('sf-theme');
    }
  });
});
