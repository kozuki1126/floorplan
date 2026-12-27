import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import { deriveFacadeDesign } from './facadeDesign';
import { normalizeFacadeSpecification } from './facadeSettings';
import { FACADE_ACCENT_TINT_AUTHORITY_V1 } from './facadeAccentTintV1';
import { makeDocument, parseDocument } from './storage';

const authority = FACADE_ACCENT_TINT_AUTHORITY_V1;
const fixture = () => makeDocument({ ...createDefaultProject('cafe'), id: 'accent-authority-fixture', facade: normalizeFacadeSpecification({ materialPreset: 'timber', accentColor: '#b18455' }) }, [], [], []);

describe('native v4 explicit facade accent-only tint authority', () => {
  it('preserves absent legacy rendering marker and exact ordinary source roundtrip', () => {
    const a = fixture();
    expect(Object.hasOwn(a.project.facade!, 'authoredAccentTintV1')).toBe(false);
    const p = parseDocument(JSON.stringify(a));
    expect(p?.project.facade).toEqual(a.project.facade);
    expect(Object.hasOwn(p!.project.facade!, 'authoredAccentTintV1')).toBe(false);
  });
  it('roundtrips explicit mode, canonical existing accent color and all non-facade source collections', () => {
    const a = fixture();
    const b = { ...a, project: { ...a.project, facade: { ...a.project.facade!, accentColor: '#6B452B', authoredAccentTintV1: authority } } };
    const current = parseDocument(JSON.stringify(b));
    expect(current?.project.facade?.authoredAccentTintV1).toEqual(authority);
    expect(current?.project.facade?.accentColor).toBe('#6b452b');
    expect(current?.project.facade).toEqual({ ...a.project.facade!, accentColor: '#6b452b', authoredAccentTintV1: authority });
    for (const k of ['levels', 'walls', 'openings', 'ceilings', 'fixtures', 'zones', 'assets', 'materials', 'obstacles'] as const) expect(current?.[k]).toEqual(a[k]);
    const disabled = normalizeFacadeSpecification({ ...current!.project.facade!, authoredAccentTintV1: undefined });
    expect(Object.hasOwn(disabled, 'authoredAccentTintV1')).toBe(false);
    expect(disabled.accentColor).toBe('#6b452b');
  });
  it('rejects malformed explicit authority or tint in native and does not silently migrate it from v3', () => {
    const a = fixture();
    const withFacade = (facade: unknown, version = 4) => JSON.stringify({ ...a, version, project: { ...a.project, facade } });
    expect(parseDocument(withFacade({ ...a.project.facade!, authoredAccentTintV1: null }))).toBeNull();
    expect(parseDocument(withFacade({ ...a.project.facade!, authoredAccentTintV1: { ...authority, extra: 1 } }))).toBeNull();
    expect(parseDocument(withFacade({ ...a.project.facade!, authoredAccentTintV1: authority, accentColor: 'invalid' }))).toBeNull();
    expect(parseDocument(withFacade({ ...a.project.facade!, authoredAccentTintV1: authority }, 3))).toBeNull();
    expect(() => makeDocument({ ...a.project, facade: { ...a.project.facade!, authoredAccentTintV1: authority, accentColor: 'invalid' } }, [], [], [])).toThrow('Invalid facade accent tint');
  });
  it('changes revision but preserves exact design/edge/opening/elevation geometry with same authored tint', () => {
    const a = fixture();
    const make = (enabled: boolean) => deriveFacadeDesign({ project: { ...a.project, facade: normalizeFacadeSpecification({ ...a.project.facade!, ...(enabled ? { authoredAccentTintV1: authority } : {}) }) }, level: a.levels[0], walls: a.walls, openings: a.openings });
    const old = make(false), next = make(true);
    expect(old.ok && next.ok).toBe(true);
    if (!old.ok || !next.ok) throw new Error('facade');
    expect(next.design.id).toBe(old.design.id);
    expect(next.design.revisionKey).not.toBe(old.design.revisionKey);
    expect(next.design.edges).toEqual(old.design.edges);
    expect(next.design.openingProjections).toEqual(old.design.openingProjections);
    expect(next.design.facadeElevations).toEqual(old.design.facadeElevations);
    expect(next.design.materials).toEqual(old.design.materials);
  });
});
