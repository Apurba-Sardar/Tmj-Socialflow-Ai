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

    // Tailwind nests the condition inside the rule, so inspect the rule body.
    const rule = css.slice(start, css.indexOf('\n  }\n', start));
    expect(rule).toContain('&:where(.dark, .dark *)');
    expect(css).not.toContain('prefers-color-scheme');
  });

  it('keeps element defaults in the base layer so utilities can override them', async () => {
    const css = await build(['text-xs', 'border-primary']);

    // Unlayered rules beat every utility regardless of specificity, so each
    // of these declarations must sit inside an `@layer base` block.
    function enclosingLayer(declaration: string): string {
      const at = css.lastIndexOf(declaration);
      expect(at, declaration).toBeGreaterThan(-1);
      const layerAt = css.lastIndexOf('@layer ', at);
      return css.slice(layerAt, layerAt + 20);
    }

    expect(enclosingLayer('border-color: hsl(var(--border))')).toContain('@layer base');
    expect(enclosingLayer('font: inherit')).toContain('@layer base');
  });

  it('keeps the sf-* component classes in the components layer', async () => {
    const css = await build(['bg-card']);

    // Unlayered, .sf-card would override every bg-*, border-* and shadow-*
    // utility placed on a Card.
    for (const selector of [
      '.sf-card {',
      '.sf-focus-ring {',
      '.sf-app-bg > * {',
      '.font-display {',
    ]) {
      const at = css.lastIndexOf(selector);
      expect(at, selector).toBeGreaterThan(-1);
      const layerAt = css.lastIndexOf('@layer ', at);
      expect(css.slice(layerAt, layerAt + 24), selector).toContain('@layer components');
    }
  });
});
