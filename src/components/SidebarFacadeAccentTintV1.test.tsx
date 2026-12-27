import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDefaultProject } from '../data/templates';
import { FACADE_ACCENT_TINT_AUTHORITY_V1 } from '../lib/facadeAccentTintV1';
import { normalizeFacadeSpecification } from '../lib/facadeSettings';
import { Sidebar } from './Sidebar';

function render(enabled: boolean, readOnly: boolean, sharedStructureReadOnly: boolean) {
  const source = createDefaultProject('cafe');
  const project = { ...source, facade: normalizeFacadeSpecification({ ...source.facade, accentColor: '#6b452b', ...(enabled ? { authoredAccentTintV1: FACADE_ACCENT_TINT_AUTHORITY_V1 } : {}) }) };
  const before = JSON.stringify(project), cb = vi.fn();
  const html = renderToStaticMarkup(<Sidebar project={project} zones={[]} selection={null} readOnly={readOnly} sharedStructureReadOnly={sharedStructureReadOnly} onUpdateProject={cb} onGenerate={cb} onGenerateArchitecture={cb} onAutoFixtures={cb} onAddZone={cb} onSelect={cb} />);
  expect(cb).not.toHaveBeenCalled();
  expect(JSON.stringify(project)).toBe(before);
  return html;
}
describe('sidebar explicit accent 3D tint control', () => {
  it('shows default preset versus explicit existing color within native facade disclosure without writing source', () => {
    const a = render(false,false,false), b = render(true,false,false);
    expect(a).toContain('サイン帯・庇の3D配色');
    expect(a).toMatch(/<select[^>]*data-role="facade-accent-tint-authority"[^>]*min-height:44px[^>]*><option value="preset" selected="">プリセット色<\/option>/);
    expect(b).toContain('<option value="authored" selected="">指定色を使用</option>');
    expect(b).toMatch(/<input[^>]*type="color"[^>]*min-height:44px[^>]*value="#6b452b"/);
  });
  it('protects source control on read-only and shared locked structure', () => {
    expect(render(true,true,false)).toMatch(/<fieldset[^>]*class="panel-block"[^>]*disabled=""/);
    expect(render(true,false,true)).toMatch(/<select[^>]*data-role="facade-accent-tint-authority"[^>]*disabled=""/);
  });
});
