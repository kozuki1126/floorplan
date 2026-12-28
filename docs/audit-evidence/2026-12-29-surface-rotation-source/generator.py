"""Source-only quick rotation UX candidate. Dry-run default, optional fresh payload directory only."""
from pathlib import Path
import argparse,hashlib,json,os
BASE=Path('/tmp/offline-cg-source-package-combined-final-1287')
OLD='cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012'
H=lambda b:hashlib.sha256(b).hexdigest()
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n' for k,(n,h) in sorted(d.items())).encode())
def sig(b):return len(b),H(b)
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def replace_once(s,a,b):
 assert s.count(a)==1,a[:100]
 return s.replace(a,b,1)
PINS={
 'src/components/Inspector.tsx':(213298,'3f5bb606b87151a48689c69529deff40de4f34dceefcd65268dc86f3c30d7b47'),
 'src/components/InspectorFloorPointPilot.tsx':(214844,'7cb74f9533874b078287e7105ea9b98b126bdb344d40d7c22b86495563fb8ee1')
}
NEW={
 'src/components/SurfaceQuickRotationControls.tsx':"import { useState } from 'react';\nimport type { Fixture } from '../types';\nimport { planSurfaceFixtureInPlaceRotation, SURFACE_ROTATION_ANGLES } from '../lib/fixturePlacement';\n\ntype State = 'current'|'current-arbitrary'|'blocked'|'ready';\nexport function resolveSurfaceQuickRotation(fixture:Fixture, fixtures:Fixture[], requested:number, disabled:boolean):{state:State;canConfirm:boolean} {\n  if(requested===fixture.rotation)return {state:SURFACE_ROTATION_ANGLES.includes(requested)?'current':'current-arbitrary',canConfirm:false};\n  if(disabled||!SURFACE_ROTATION_ANGLES.includes(requested)||!planSurfaceFixtureInPlaceRotation(fixture,fixtures,requested))return {state:'blocked',canConfirm:false};\n  return {state:'ready',canConfirm:true};\n}\n\n/** Prevent an uncommitted angle from surviving a selection, Undo/Redo, support or pose change. */\nexport function surfaceQuickRotationDraftKey(fixture:Fixture,disabled:boolean):string{\n  return JSON.stringify([fixture.levelId,fixture.id,fixture.supportFixtureId,fixture.placementMode,fixture.x,fixture.y,fixture.width,fixture.depth,fixture.height,fixture.rotation,fixture.locked,fixture.phase,disabled]);\n}\ninterface Props {\n  fixture:Fixture;\n  fixtures:Fixture[];\n  disabled:boolean;\n  onCommit:(id:string,rotation:number)=>void;\n}\nexport function SurfaceQuickRotationControls(props:Props){\n  return <SurfaceQuickRotationSession key={surfaceQuickRotationDraftKey(props.fixture,props.disabled)} {...props}/>;\n}\nfunction SurfaceQuickRotationSession({fixture,fixtures,disabled,onCommit}:Props){\n  const [draft,setDraft]=useState<number|null>(null);\n  const requested=draft??fixture.rotation;\n  const result=resolveSurfaceQuickRotation(fixture,fixtures,requested,disabled);\n  const status=result.state==='current-arbitrary'?'現在の任意角度を保持（クイック操作は30°刻み）':result.state==='current'?'現在の角度を保持':result.state==='ready'?'指定角で外形配置可能':'指定角では配置不可';\n  return <fieldset className=\"property-fields\" disabled={disabled}>\n    <label className=\"field\"><span>台上で中心回転</span>\n      <select aria-label=\"台上指定回転角\" value={requested} onChange={event=>setDraft(Number(event.target.value))}>\n        {!SURFACE_ROTATION_ANGLES.includes(fixture.rotation)&&<option value={fixture.rotation}>{fixture.rotation}°（現在値保持）</option>}\n        {SURFACE_ROTATION_ANGLES.map(angle=><option key={angle} value={angle}>{angle}°</option>)}\n      </select>\n    </label>\n    <small role=\"status\" aria-label=\"台上回転確認\">{status}</small>\n    <button type=\"button\" className=\"secondary\" disabled={!result.canConfirm} onClick={()=>{\n      // Recheck the latest rendered source; the existing App mutator independently\n      // checks the current project, footprint, support and sibling overlap again.\n      if(!resolveSurfaceQuickRotation(fixture,fixtures,requested,disabled).canConfirm)return;\n      onCommit(fixture.id,requested);setDraft(null);\n    }}>同じ位置で回転</button>\n    <small className=\"hint\">現在の中心・天板・FLを維持し、指定角（30°刻み）で回転します。天板外形と同面他機器の重なりを確認し、合わない場合は移動も回転もしません。施工・操作条件は未認証です。</small>\n  </fieldset>;\n}\n",
 'src/components/SurfaceQuickRotationControls.test.tsx':"import { describe, expect, it } from 'vitest';\nimport { renderToStaticMarkup } from 'react-dom/server';\nimport type { Fixture } from '../types';\nimport { resolveSurfaceQuickRotation, surfaceQuickRotationDraftKey, SurfaceQuickRotationControls } from './SurfaceQuickRotationControls';\nimport { measureSurfaceFixtureSupport, planSurfaceFixtureInPlaceRotation } from '../lib/fixturePlacement';\n\nfunction makeFixture(patch:Partial<Fixture>&Pick<Fixture,'id'>):Fixture{\n  const {id,...rest}=patch;\n  return {id,name:id,kind:'custom',levelId:'level_ground',x:0,y:0,width:.3,depth:.3,height:.2,rotation:0,color:'#888888',locked:false,...rest};\n}\nconst support=makeFixture({id:'support',kind:'counter',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});\nconst child=makeFixture({id:'hmn',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'hmn-type'});\ndescribe('surface quick rotation remains an explicit scoped intent',()=>{\n  it('ready only for a different feasible exact 30° angle; same angle and arbitrary input cannot commit',()=>{\n    const fixtures=[support,child],before=JSON.stringify(fixtures);\n    expect(resolveSurfaceQuickRotation(child,fixtures,120,false)).toEqual({state:'ready',canConfirm:true});\n    expect(resolveSurfaceQuickRotation(child,fixtures,30,false)).toEqual({state:'current',canConfirm:false});\n    expect(resolveSurfaceQuickRotation(child,fixtures,31,false)).toEqual({state:'blocked',canConfirm:false});\n    expect(resolveSurfaceQuickRotation(child,fixtures,120,true)).toEqual({state:'blocked',canConfirm:false});\n    const arbitrary={...child,rotation:37.125};\n    expect(resolveSurfaceQuickRotation(arbitrary,[support,arbitrary],37.125,false)).toEqual({state:'current-arbitrary',canConfirm:false});\n    expect(planSurfaceFixtureInPlaceRotation(child,fixtures,120)).toEqual({...child,rotation:120});\n    expect(measureSurfaceFixtureSupport(child,fixtures)?.bottomElevation).toBe(.85);\n    expect(JSON.stringify(fixtures)).toBe(before);\n  });\n  it('uses existing geometry gates without moving, including overhang, sibling, missing host, lock, and dependent child',()=>{\n    const narrow={...support,depth:.5,y:1.05},wide={...support,depth:.8,y:.9};\n    const sibling={...child,id:'sibling',x:child.x+.445*Math.cos(Math.PI/6),y:child.y+.445*Math.sin(Math.PI/6)};\n    expect(resolveSurfaceQuickRotation(child,[narrow,child],60,false).canConfirm).toBe(false);\n    expect(resolveSurfaceQuickRotation(child,[wide,child],60,false).canConfirm).toBe(true);\n    expect(resolveSurfaceQuickRotation(child,[wide,child,sibling],60,false).canConfirm).toBe(false);\n    expect(resolveSurfaceQuickRotation(child,[child],120,false).canConfirm).toBe(false);\n    expect(resolveSurfaceQuickRotation({...child,locked:true},[support,child],120,false).canConfirm).toBe(false);\n    expect(resolveSurfaceQuickRotation(child,[support,child,{...sibling,supportFixtureId:child.id}],120,false).canConfirm).toBe(false);\n  });\n  it('draft key differs for selection, level, support, stored rotation, precise geometry or permissions; stable for unchanged source',()=>{\n    const key=surfaceQuickRotationDraftKey(child,false);\n    expect(surfaceQuickRotationDraftKey({...child},false)).toBe(key);\n    for(const patch of [{id:'another'},{levelId:'upper'},{supportFixtureId:'new'},{rotation:120},{x:child.x+.0001},{height:child.height+.0001},{locked:true}]){\n      expect(surfaceQuickRotationDraftKey({...child,...patch},false)).not.toBe(key);\n    }\n    expect(surfaceQuickRotationDraftKey(child,true)).not.toBe(key);\n  });\n  it('native initial select keeps the existing angle including arbitrary value; no initial confirmation or source mutation',()=>{\n    let calls=0;const fixtures=[support,child],before=JSON.stringify(fixtures);\n    const render=(fixture:Fixture,disabled=false)=>renderToStaticMarkup(<SurfaceQuickRotationControls fixture={fixture} fixtures={[support,fixture]} disabled={disabled} onCommit={()=>{calls++;}}/>);\n    const html=render(child);\n    expect(html).toContain('aria-label=\"台上指定回転角\"');\n    expect(html).toContain('value=\"30\" selected=\"\"');\n    expect(html).toMatch(/<button[^>]*disabled=\"\"[^>]*>同じ位置で回転<\\/button>/);\n    expect(html).toContain('現在の角度を保持');\n    expect(html).toContain('施工・操作条件は未認証');\n    const arbitrary=render({...child,rotation:37.125});\n    expect(arbitrary).toContain('37.125°（現在値保持）');\n    expect(arbitrary).toContain('value=\"37.125\" selected=\"\"');\n    expect(render(child,true)).toContain('<fieldset class=\"property-fields\" disabled=\"\">');\n    expect(calls).toBe(0);expect(JSON.stringify(fixtures)).toBe(before);\n  });\n});\n"
}
STATE="""  const [surfaceRotationAngle,setSurfaceRotationAngle]=useState<number|null>(null);
  const pendingSurfaceRotationAngle=surfaceRotationAngle??fixture?.rotation??0;
  const surfaceRotationCandidate=fixture&&supportMeasurement?.status==='grounded'?planSurfaceFixtureInPlaceRotation(fixture,fixtures,pendingSurfaceRotationAngle):null;
"""
BEGIN="          {selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(\n"
END="          {commitApplyPreciseSurfaceHeading&&selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(\n"
NEWBLOCK="""          {selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(
            <SurfaceQuickRotationControls fixture={fixture} fixtures={fixtures}
              disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}
              onCommit={(id,rotation)=>onUpdateFixture(id,{rotation})}/>
          )}
"""
def make(root):
 current=inventory(root);assert len(current)==1287 and invsha(current)==OLD
 out={k:v.encode() for k,v in NEW.items()}
 for k in out:assert k not in current
 original_blocks=[]
 for k,v in PINS.items():
  assert current[k]==v
  s=(root/k).read_bytes().decode(); assert '\r' not in s
  start=s.index(BEGIN+"            <fieldset className=\"property-fields\" disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}>\n              <label className=\"field\"><span>台上で中心回転</span>")
  end=s.index(END,start)
  old=s[start:end];original_blocks.append(old)
  assert old.count('aria-label="台上指定回転角"')==1 and old.count('同じ位置で回転')==1
  assert old.count('施工・操作条件は未認証です。')==1
  s=replace_once(s,old,NEWBLOCK)
  s=replace_once(s,STATE,'')
  s=replace_once(s,'planSurfaceFixtureCenterTransfer, planSurfaceFixtureInPlaceRotation, planPreciseSurfaceFixtureInPlaceRotation','planSurfaceFixtureCenterTransfer, planPreciseSurfaceFixtureInPlaceRotation')
  s=replace_once(s,"import { FixturePlacementModeControls } from './FixturePlacementModeControls';\n","import { FixturePlacementModeControls } from './FixturePlacementModeControls';\nimport { SurfaceQuickRotationControls } from './SurfaceQuickRotationControls';\n")
  assert 'pendingSurfaceRotationAngle' not in s and 'surfaceRotationCandidate' not in s
  out[k]=s.encode()
 assert original_blocks[0]==original_blocks[1]
 combined={**current,**{k:sig(b)for k,b in out.items()}}
 return out,{"terminal":"SOURCE_ONLY_SURFACE_QUICK_ROTATION_INTENT_V1","base":[1287,OLD],"candidate":[len(combined),invsha(combined)],"paths":[{"path":k,"pre":current.get(k),"post":sig(b),"git":git(b)}for k,b in sorted(out.items())],"actual":False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,default=BASE);p.add_argument('--payload',type=Path);a=p.parse_args()
 out,m=make(a.base)
 if a.payload:
  assert not os.path.lexists(a.payload)
  a.payload.mkdir(parents=True)
  for k,b in out.items():
   q=a.payload/k;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(b)
 print(json.dumps(m,ensure_ascii=False,indent=2))
