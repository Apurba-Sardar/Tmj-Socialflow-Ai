// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));

async function build(candidates: string[]): Promise<string> {
  const css = await readFile(resolve(here, 'globals.css'), 'utf8');
  const compiler = await compile(css, { base: here, onDependency: () => undefined });
  return compiler.build(candidates);
}

describe('theme wiring', () => {
  it('generates CSS for the theme colour classes', async () => {
    const css = await build([
      'bg-card',
      'bg-background',
      'bg-muted',
      'bg-primary',
      'text-foreground',
      'text-muted-foreground',
      'border-border',
      'border-input',
      'bg-primary/10',
      'bg-success/10',
      'text-warning',
      'text-info',
    ]);

    for (const selector of [
      '.bg-card',
      '.bg-background',
      '.bg-muted',
      '.bg-primary',
      '.text-foreground',
      '.text-muted-foreground',
      '.border-border',
      '.border-input',
      '.bg-primary\\/10',
      '.bg-success\\/10',
      '.text-warning',
      '.text-info',
    ]) {
      expect(css, selector).toContain(selector);
    }
  });

  it('compiles dark variants to the .dark class, not an OS media query', async () => {
    const css = await build(['dark:bg-card']);
    const start = css.indexOf('.dark\\:bg-card');

    expect(start).toBeGreaterThan(-1);
    expect(css.slice(start, start + 200)).toContain('.dark');
    expect(css.slice(Math.max(0, start - 60), start)).not.toContain('prefers-color-scheme');
  });
});
