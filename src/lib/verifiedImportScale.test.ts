import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { verifiedImportedFixtureScale, type VerifiedImportManifest } from './verifiedImportScale';

const manifest: VerifiedImportManifest = {
  dimensionsMm: { width: 600, depth: 320, height: 164 },
  fidelity: { dimensions: 'manufacturer-listing-verified' },
  coordinateSystem: { anchor: 'support-plane-centered' },
};
const fixture = { width: 0.6, depth: 0.32, height: 0.164 };
const box = () => new Box3(new Vector3(-0.3, 0, -0.16), new Vector3(0.3, 0.164, 0.16));

describe('manufacturer verified import native scale admission', () => {
  it('accepts a native meter GLB and matches declared mm dimensions', () => {
    expect(verifiedImportedFixtureScale(manifest, box(), fixture)).toBe(1);
  });
  it('rejects fixture edits and undersized GLBs without offering fit scaling', () => {
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, width: 0.59 })).toBeNull();
    const narrow = box(); narrow.min.x += 0.005; narrow.max.x -= 0.005;
    expect(verifiedImportedFixtureScale(manifest, narrow, fixture)).toBeNull();
  });
  it('rejects displaced center and support plane', () => {
    expect(verifiedImportedFixtureScale(manifest, box().translate(new Vector3(.002, 0, 0)), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale(manifest, box().translate(new Vector3(0, .002, 0)), fixture)).toBeNull();
  });
  it('does not round away an error over one millimetre', () => {
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, depth: .321 })).toBe(1);
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, depth: .321001 })).toBeNull();
  });
  it('rejects manifest uncertainty and invalid data', () => {
    expect(verifiedImportedFixtureScale({ ...manifest, fidelity: {dimensions: 'unverified'} }, box(), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale({ ...manifest, coordinateSystem: {anchor: 'unknown'} }, box(), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale({ ...manifest, dimensionsMm: { ...manifest.dimensionsMm, width: 0 } }, box(), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, height: NaN })).toBeNull();
    expect(verifiedImportedFixtureScale(manifest, new Box3(), fixture)).toBeNull();
  });
});

it('admits only the reviewed SS-U1 fractional registry revision at exact declared dimensions',()=>{
 const ssu={...manifest,presetId:'toshibatec-ssu1-156-20deg',revision:'0.1.1',dimensionsMm:{width:237,depth:200,height:657.5}};
 const envelope={width:.237,depth:.2,height:.6575},raw=new Box3(new Vector3(-.1185,0,-.1),new Vector3(.1185,.6575,.1));
 expect(verifiedImportedFixtureScale(ssu,raw,envelope)).toBe(1);
 expect(verifiedImportedFixtureScale({...ssu,presetId:'other'},raw,envelope)).toBeNull();
 expect(verifiedImportedFixtureScale({...ssu,revision:'0.1.0'},raw,envelope)).toBeNull();
 expect(verifiedImportedFixtureScale({...ssu,dimensionsMm:{...ssu.dimensionsMm,height:658}},raw,envelope)).toBeNull();
 expect(verifiedImportedFixtureScale(ssu,raw,{...envelope,height:.658})).toBeNull();
 expect(verifiedImportedFixtureScale(ssu,raw.clone().translate(new Vector3(.0001,0,0)),envelope)).toBeNull();
});

it('admits only the exact reviewed AGV fractional depth registry revision',()=>{
 const agv={...manifest,presetId:'sdrs-agvg390x-handle4745',revision:'0.1.2',dimensionsMm:{width:423,depth:474.5,height:1378}};
 const envelope={width:.423,depth:.4745,height:1.378},raw=new Box3(new Vector3(-.2115,0,-.23725),new Vector3(.2115,1.378,.23725));
 expect(verifiedImportedFixtureScale(agv,raw,envelope)).toBe(1);
 expect(verifiedImportedFixtureScale({...agv,presetId:'other'},raw,envelope)).toBeNull();
 expect(verifiedImportedFixtureScale({...agv,revision:'0.0.0'},raw,envelope)).toBeNull();
 expect(verifiedImportedFixtureScale({...agv,dimensionsMm:{...agv.dimensionsMm,depth:475}},raw,envelope)).toBeNull();
 expect(verifiedImportedFixtureScale(agv,raw,{...envelope,depth:.475})).toBeNull();
 expect(verifiedImportedFixtureScale(agv,raw.clone().translate(new Vector3(0,0,.0001)),envelope)).toBeNull();
});
