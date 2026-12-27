import { afterEach, describe, expect, it, vi } from 'vitest';
import { historyReducer, historyStateFromDocument } from '../App';
import { createDefaultProject } from '../data/templates';
import type { StoreProject } from '../types';
import { normalizeFacadeSpecification } from './facadeSettings';
import { makeDocument } from './storage';
import { FACADE_ACCENT_TINT_AUTHORITY_V1, projectCommitKeyForFacadeAccentV1 } from './facadeAccentTintV1';

const authority = FACADE_ACCENT_TINT_AUTHORITY_V1;
afterEach(() => vi.restoreAllMocks());
function fixture() {
  const present = historyStateFromDocument(makeDocument({ ...createDefaultProject('cafe'), id: 'accent-history', facade: normalizeFacadeSpecification({ materialPreset: 'timber', accentColor: '#b18455' }) }, [], [], []));
  const initial = { present, past: [], future: [], lastKey: null, lastTime: 0 };
  const apply = (h: ReturnType<typeof historyReducer>, patch: Partial<StoreProject>) => historyReducer(h, { type: 'commit', next: { ...h.present, project: { ...h.present.project, ...patch } }, key: projectCommitKeyForFacadeAccentV1(h.present.project, patch) });
  const color = (h: ReturnType<typeof historyReducer>, accentColor: string) => apply(h, { facade: normalizeFacadeSpecification({ ...h.present.project.facade, accentColor }) });
  const mode = (h: ReturnType<typeof historyReducer>, enabled: boolean) => apply(h, { facade: normalizeFacadeSpecification({ ...h.present.project.facade, authoredAccentTintV1: enabled ? authority : undefined }) });
  return { present, initial, apply, color, mode };
}
describe('facade accent mode discrete history boundary', () => {
  it('rapid existing color drag remains one grouped step, enable and disable each separate even under frozen time', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const { initial, present, color, mode } = fixture();
    const a = color(initial, '#785335'), draft = color(a, '#6b452b');
    expect(draft.past).toHaveLength(1);
    expect(draft.lastKey).toBe('project:facade');
    expect(draft.present.project.facade!.accentColor).toBe('#6b452b');
    const active = mode(draft, true), disabled = mode(active, false);
    expect(active.past).toHaveLength(2);expect(active.lastKey).toBeNull();
    expect(disabled.past).toHaveLength(3);expect(disabled.lastKey).toBeNull();
    expect(active.present.project.facade!.authoredAccentTintV1).toEqual(authority);
    expect(disabled.present.project.facade!.accentColor).toBe('#6b452b');
    expect(Object.hasOwn(disabled.present.project.facade!, 'authoredAccentTintV1')).toBe(false);
    const u1 = historyReducer(disabled, { type: 'undo' });expect(u1.present).toEqual(active.present);
    const u2 = historyReducer(u1, { type: 'undo' });expect(u2.present).toEqual(draft.present);
    const u3 = historyReducer(u2, { type: 'undo' });expect(u3.present).toEqual(present);
    const r1 = historyReducer(u3, { type: 'redo' });expect(r1.present).toEqual(draft.present);
    const r2 = historyReducer(r1, { type: 'redo' });expect(r2.present).toEqual(active.present);
    const r3 = historyReducer(r2, { type: 'redo' });expect(r3.present).toEqual(disabled.present);
    for (const state of [draft, active, disabled, u1, u2, u3, r1, r2, r3]) {
      for (const k of ['levels','walls','openings','ceilings','fixtures','zones','obstacles','materials','assets','verticalConnections','viewSettings'] as const) expect(state.present[k]).toEqual(present[k]);
    }
  });
  it('keeps existing coalescing keys for non-target fields and subsequent active color changes', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const { initial, apply, color, mode } = fixture();
    expect(projectCommitKeyForFacadeAccentV1(initial.present.project, { notes: 'memo' })).toBe('project:notes');
    expect(projectCommitKeyForFacadeAccentV1(initial.present.project, { facade: normalizeFacadeSpecification({ ...initial.present.project.facade, panelColor: '#223344' }) })).toBe('project:facade');
    const active = mode(initial, true), c1 = color(active, '#785335'), c2 = color(c1, '#6b452b');
    expect(active.past).toHaveLength(1);expect(c2.past).toHaveLength(2);expect(c2.lastKey).toBe('project:facade');
    expect(c2.present.project.facade!.authoredAccentTintV1).toEqual(authority);
    const note = apply(c2, { notes: 'memo' });expect(note.lastKey).toBe('project:notes');
    expect(historyReducer(c2, { type: 'undo' }).present).toEqual(active.present);
  });
});
