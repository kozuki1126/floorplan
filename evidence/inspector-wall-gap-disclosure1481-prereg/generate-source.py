from pathlib import Path
import json,hashlib,re
D=Path(__file__).resolve().parent;P=D/'payload';B=Path('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work/candidate-private')
def txt(p):return p.read_bytes().decode()
def H(s):return hashlib.sha256(s.encode()).hexdigest()
def edits(s,rows):
 t=s
 for a,b in rows:assert t.count(a)==1 and b not in t;t=t.replace(a,b,1)
 u=t
 for a,b in reversed(rows):assert u.count(b)==1;u=u.replace(b,a,1)
 assert u==s
 return t
name='src/components/InspectorFloorPointPilot.tsx';s=txt(B/name)
assert H(s)=='258a7a24ca98fefe42208aa0724a7a75decd7eb825f88a93580128c58c0061a2'
x=json.loads(re.search(r'(?:export )?const FLOOR_POINT_INSPECTOR_EDITS_V2=(\[.*?\]) as const;',txt(B/'src/lib/floorPointExtendedPrivateBuildV2.ts'),re.S)[1]);extended=edits(s,[(r['before'],r['after'])for r in x])
a=s.index("{commitFloorFixtureWallGap&&fixturePlacementMode(fixture)==='floor'&&floorGapWalls.length>0&&(");b=s.index("{commitFloorFixtureReferenceAlign&&",a)
old=s[a:b].rstrip();assert H(old)=='81782eb4495ce54b38cd223bac73471357a0281c0eac8adae317986ffc20dbf6';assert extended.count(old)==1
# Same exact fieldset, inputs, options, handlers, guards, final full explanatory hint.
lines=old.splitlines(keepends=True)
newline='\r\n'
f='            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||!canPreciselyNudgeFixture(fixture,fixtures)}>'
assert f in old
new=old.replace(f,'''            <InspectorCompactWallGapDisclosureV1 key={'compact-wall-gap-'+fixture.id}
              target={chosenFloorGapWall?{id:chosenFloorGapWall.id,name:chosenFloorGapWall.name}:null}
              targetMm={wallGapTarget} preview={wallGapPreview} nominalReference={isMgtxNominalReference(fixture)}
              disabled={readOnly||selectedCount>1||!canPreciselyNudgeFixture(fixture,fixtures)}>
'''.replace('\n','\n')+f,1)
for line in lines:
 if 'aria-label="壁面離れ配置確認"' in line or 'data-role="mgtx-nominal-precision-scope"' in line:
  assert new.count(line)==1;new=new.replace(line,'',1)
new=new.replace('<select aria-label="床置き什器の基準壁"','<select style={{minHeight:44}} aria-label="床置き什器の基準壁"',1).replace('<select aria-label="壁面離れ"','<select style={{minHeight:44}} aria-label="壁面離れ"',1).replace('<input type="text" inputMode="decimal" aria-label="任意壁面離れ"','<input type="text" inputMode="decimal" style={{minHeight:44}} aria-label="任意壁面離れ"',1).replace('<button type="button" className="secondary" disabled={!chosenFloorGapWall||wallGapTarget===null}','<button type="button" className="secondary" style={{minHeight:44}} disabled={!chosenFloorGapWall||wallGapTarget===null}',1)
new=new.replace('            </fieldset>\n          )}', '            </fieldset>\n            </InspectorCompactWallGapDisclosureV1>\n          )}',1)
assert new.count('<InspectorCompactWallGapDisclosureV1')==new.count('</InspectorCompactWallGapDisclosureV1>')==1
for token in ['setFloorGapWallId(event.target.value)','setFloorWallGapMm(Number(event.target.value));setExactWallGapDraft(null);','setExactWallGapDraft({id:fixture.id,text:event.target.value})','onFloorFixtureWallGap(fixture.id,chosenFloorGapWall.id,wallGapTarget)','disabled={!chosenFloorGapWall||wallGapTarget===null}','floorGapWalls.map(wall=>','回転・寸法は維持し']:
 assert old.count(token)==new.count(token)==1
assert old.count('<select')==new.count('<select')==2 and old.count('<input')==new.count('<input')==1 and old.count('<button')==new.count('<button')==1
imp="import {SurfaceQuickRotationControls}" # actual spaces via source
anchor="import { SurfaceQuickRotationControls } from './SurfaceQuickRotationControls';"
assert s.count(anchor)==1 and extended.count(anchor)==1
rows=[(anchor,anchor+"\r\nimport { InspectorCompactWallGapDisclosureV1 } from './InspectorCompactWallGapDisclosureV1';"),(old,new)]
outA=edits(s,rows);outB=edits(extended,rows)
for profile,t in [('compact',outA),('compact-extended',outB)]:
 p=D/'transformed-preview'/profile/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(t.encode())
mod="""// Existing compact touch flag only. Applies after optional extended Inspector transform.
export const WALL_GAP_COMPACT_INSPECTOR_SHA_V1='"""+H(s)+"""';
export const WALL_GAP_COMPACT_EXTENDED_INSPECTOR_SHA_V1='"""+H(extended)+"""';
export const WALL_GAP_EDITS_V1="""+json.dumps([{'before':a,'after':b}for a,b in rows],ensure_ascii=False,indent=2)+""" as const;
export function transformInspectorCompactWallGapV1(source:string,sha:string,extended:boolean){
 const pin=extended?WALL_GAP_COMPACT_EXTENDED_INSPECTOR_SHA_V1:WALL_GAP_COMPACT_INSPECTOR_SHA_V1;
 if(sha!==pin)throw Error('Compact wall gap source mismatch.');
 let result=source;
 for(const e of WALL_GAP_EDITS_V1){const i=result.indexOf(e.before);if(i<0||i!==result.lastIndexOf(e.before)||result.includes(e.after))throw Error('Compact wall gap anchor mismatch.');result=result.replace(e.before,()=>e.after);}
 let inverse=result;
 for(const e of [...WALL_GAP_EDITS_V1].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Compact wall gap inverse mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Compact wall gap inverse differs.');
 return result;
}
"""
(P/'src/lib/inspectorCompactWallGapBuildV1.ts').write_text(mod)
v=txt(B/'vite.config.ts')
importline="import {resolveFloorPointCompactTouchBuildV1,transformFloorPointCompactEditorV1,transformFloorPointCompactControlsV1} from './src/lib/floorPointCompactTouchPrivateBuildV1';"
hook=" if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointCompactControlsV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};"
vr=[(importline,importline+"\nimport {transformInspectorCompactWallGapV1} from './src/lib/inspectorCompactWallGapBuildV1';"),(hook,hook+"\n if(path===floorPointInspectorPath)return {code:transformInspectorCompactWallGapV1(code,createHash('sha256').update(code,'utf8').digest('hex'),floorPointExtended),map:null};")]
vt=edits(v,vr);(P/'vite.config.ts').write_bytes(vt.encode())
proof={'terminal':'SOURCE_EXACT_COMPACT_EXISTING_FLAG_ONLY','baseInspectorSHA':H(s),'extendedInspectorSHA':H(extended),'compactInspectorSHA':H(outA),'compactExtendedInspectorSHA':H(outB),'baseViteSHA':H(v),'candidateViteSHA':H(vt),'normalInspectorNotChanged':True,'existingEditorControlsTransformsUnchanged':True,'appAndGeometryUnchanged':True,'sameOriginalCallbacksAndDisabled':True,'existingFlagNoNewFlag':True,'noTestsOrBrowserActual':True}
(D/'transform-proof.json').write_text(json.dumps(proof,indent=2)+'\n');print(proof)
