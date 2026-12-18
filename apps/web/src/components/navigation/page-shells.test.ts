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
});
