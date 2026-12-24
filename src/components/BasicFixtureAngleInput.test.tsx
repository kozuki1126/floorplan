import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BasicFixtureAngleInput, resolveBasicFixtureAngle } from './BasicFixtureAngleInput';

describe('explicit basic fixture angle commit',()=>{
  it('refuses blank, malformed and non-finite input rather than assigning zero',()=>{
    for(const raw of ['','   ','-','1e','abc','NaN','Infinity','1e999','0x10'])expect(resolveBasicFixtureAngle(raw)).toBeNull();
  });
  it('preserves old signed and over-360 degree 30° modulo rounding including negative ties',()=>{
    for(const [raw,want]of [['0',0],['14.99',0],['15',30],['37.125',30],['44.9',30],['45',60],['-15',0],['-16',330],['360',0],['390',30],['-390',330],['3e2',300]] as const)expect(resolveBasicFixtureAngle(raw)).toBe(want);
  });
  it('does not snap the authored arbitrary value until an explicit edit, and preserves disabled UI',()=>{
    const noop=()=>{};const markup=renderToStaticMarkup(<BasicFixtureAngleInput value={37.125} onCommit={noop}/>);
    expect(markup).toContain('value="37.125"');expect(markup).toContain('aria-invalid="false"');expect(markup).not.toContain('role="alert"');
    const disabled=renderToStaticMarkup(<BasicFixtureAngleInput value={37.125} disabled onCommit={noop}/>);
    expect(disabled).toContain('disabled=""');expect(disabled).toContain('value="37.125"');
  });
});
