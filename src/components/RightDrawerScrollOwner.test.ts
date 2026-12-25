import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('mobile right drawer single scroll owner contract', () => {
  const css=readFileSync(new URL('../styles.css', import.meta.url),'utf8');
  const start=css.lastIndexOf('@media (max-width: 1024px) {');
  const end=css.indexOf('@media (max-width: 680px)',start);
  const mobile=css.slice(start,end);
  it('clips only the outer right modal drawer, preserving inner flex scrolling',()=>{
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    expect(mobile).toMatch(/\.right-panel\[role="dialog"\]\s*\{\s*overflow:\s*clip;\s*\}/);
    expect(mobile).toMatch(/\.right-panel\[role="dialog"\] > \.tab-body\s*\{\s*flex:\s*1 1 0%;\s*min-height:\s*0;\s*overflow-y:\s*auto;\s*\}/);
    expect(css.slice(0,start)+css.slice(end)).not.toContain('.right-panel[role="dialog"]');
  });
  it('locally contains only envelope screen-reader content without hiding it',()=>{
    expect(mobile).toMatch(/\.right-panel\[role="dialog"\] \.fixture-envelope-readout\s*\{\s*position:\s*relative;\s*\}/);
    expect(css).toMatch(/\.sr-only\s*\{[^}]*position:\s*absolute !important;[^}]*clip:\s*rect\(0, 0, 0, 0\) !important;[^}]*\}/);
    expect(mobile).not.toMatch(/\.fixture-envelope-readout[^}]*display:\s*none/);
  });
  it('preserves original left drawer and desktop right panel scroll styling',()=>{
    expect(css).toMatch(/\.sidebar,\s*\.right-panel\s*\{[^}]*overflow-y:\s*auto;/);
    expect(css).toMatch(/\.tab-body\s*\{[^}]*overflow-y:\s*auto;[^}]*flex:\s*1;/);
    expect(css).toMatch(/\.drawer-dialog-header\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;/);
    expect(css).toMatch(/\.tab-bar\s*\{[^}]*flex-shrink:\s*0;/);
    expect(mobile).not.toMatch(/\.sidebar\[role="dialog"\]/);
  });
});
