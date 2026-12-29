from pathlib import Path
import json,hashlib
D=Path('/tmp/floor-point-compact-touch1454-prereg')
P=D/'payload'
B=Path('/workspace/scratch/ccdb7c42ce26/floor-point-ime-boundary1450-work/candidate-private')
T=Path('/workspace/scratch/ccdb7c42ce26/floor-point-ime-boundary1450-work/typecheck-ime-extended')
def sha(x):return hashlib.sha256(x.encode()).hexdigest()
def read(p):return p.read_bytes().decode()
def exact(s,a,b,inverse=False):
 assert s.count(a)==1 and (inverse or b not in s),(a[:200],s.count(a))
 return s.replace(a,b,1)
proof={}
def apply(fname,edits):
 old=read(T/fname);s=old
 for a,b in edits:s=exact(s,a,b)
 r=s
 for a,b in reversed(edits):r=exact(r,b,a,True)
 assert r==old
 proof[fname]={'inputSHA':sha(old),'outputSHA':sha(s),'edits':len(edits)}
 out=D/'transformed-preview'/fname;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(s.encode())
 return old,s
editor='src/components/Editor2DFloorPointPilot.tsx';controls='src/components/FloorPointPlacementPilotControls.tsx'
s=read(T/editor)
eds=[
 ("import {floorPointVisibleCenterV1,floorPointKeyboardNudgeV1} from '../lib/floorPointKeyboardAnchorV1';","import {floorPointKeyboardNudgeV1} from '../lib/floorPointKeyboardAnchorV1';\r\nimport {floorPointCompactCenterV1} from '../lib/floorPointCompactTouchV1';"),
 ("  const floorPointTapRef=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);","  const floorPointTapRef=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);\r\n  const floorPointTrayRef=useRef<HTMLElement>(null),floorPointToolbarRef=useRef<HTMLDivElement>(null),floorPointStatusRef=useRef<HTMLDivElement>(null);\r\n  const [floorPointCenterUnavailable,setFloorPointCenterUnavailable]=useState(false);"),
 ("  const chooseFloorPointVisibleCenter=()=>{if(!floorPointPilot||readOnly)return;const point=floorPointVisibleCenterV1(floorPointPilot.numericDirty,svgRef.current?.getBoundingClientRect()??null,toMeters,snapEnabled?snapStep:null);if(point){floorPointPilot.onPoint(point,true);svgRef.current?.focus();}};",
 """  const chooseFloorPointVisibleCenter=()=>{if(!floorPointPilot||readOnly||floorPointPilot.numericDirty)return;
    const visual=window.visualViewport;
    const viewport=visual?{left:visual.offsetLeft,top:visual.offsetTop,width:visual.width,height:visual.height}:{left:0,top:0,width:window.innerWidth,height:window.innerHeight};
    const point=floorPointCompactCenterV1(false,svgRef.current?.getBoundingClientRect()??null,containerRef.current?.getBoundingClientRect()??null,viewport,[floorPointTrayRef.current?.getBoundingClientRect()??null,floorPointToolbarRef.current?.getBoundingClientRect()??null,floorPointStatusRef.current?.getBoundingClientRect()??null],view,snapEnabled?snapStep:null);
    setFloorPointCenterUnavailable(!point);if(point){floorPointPilot.onPoint(point,true);svgRef.current?.focus();}
  };
  useEffect(()=>{setFloorPointCenterUnavailable(false);},[floorPointPilot?.point,floorPointPilot?.chosen,floorPointPilot?.numericDirty,floorPointPilot?.presetId]);""".replace('\n','\r\n')),
 ('ref={containerRef}>\r\n      <svg','ref={containerRef} onPointerDownCapture={event=>{if(floorPointPilot&&event.target instanceof Node&&svgRef.current?.contains(event.target))setFloorPointCenterUnavailable(false);}}>\r\n      <svg'),
 ('<FloorPointPilotControls key={floorPointPilot.presetId} session={floorPointPilot} onVisibleCenter={chooseFloorPointVisibleCenter}/>','<FloorPointPilotControls key={floorPointPilot.presetId} session={floorPointPilot} onVisibleCenter={chooseFloorPointVisibleCenter} trayRef={floorPointTrayRef} centerUnavailable={floorPointCenterUnavailable}/>'),
 ('<div className="editor2d-tools" role="toolbar"','<div ref={floorPointToolbarRef} className="editor2d-tools" role="toolbar"'),
 ('<div className={`editor2d-status${footprintDraft ? \' is-footprint-drafting\' : \'\'}`} id={statusId}', '<div ref={floorPointStatusRef} className={`editor2d-status${footprintDraft ? \' is-footprint-drafting\' : \'\'}`} id={statusId}')]
apply(editor,eds)
c=read(T/controls)
start=c.index(' return <section data-floor-point-controls=')
oldjsx=c[start:c.index('\n}',start)]
# Reuse original exact JSX fragments for input/IME, action and caution authority.
lines=oldjsx.splitlines()
section,header,status=lines[:3]
assert 'onCompositionStart' in section and '施工・通路未確認' in status
central=status[status.index('{onVisibleCenter&&'):status.rindex('}</div>')+1]
status_only=status[:status.index('{onVisibleCenter&&')].replace(' · 向き {session.rotation}° ／ 施工・通路未確認</div>',' · 向き {session.rotation}° ／ 施工・通路未確認{centerUnavailable&&<> · 中央候補なし・図面を選択</>}</div>')+'</div>'
# Primary actions retained verbatim except styling and order.
apply_btn=next(x.strip() for x in lines if '>座標確認</button>' in x)
rotate=next(x.strip() for x in lines if '>90°回転</button>' in x)
confirm=next(x.strip() for x in lines if '>配置確定</button>' in x)
cancel=next(x.strip() for x in lines if '>取消</button>' in x)
primary=lambda x:x.replace('minWidth:0','minWidth:44,flex:\'1 1 auto\'')
coords_start=next(i for i,x in enumerate(lines) if "gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)'" in x)
nudge_end=next(i for i,x in enumerate(lines) if x.strip()=='</div>}')
coords_nudge='\n'.join(lines[coords_start:nudge_end+1]).replace("display:'grid',gridTemplateColumns:'minmax(65px,1.6fr) repeat(4,minmax(44px,1fr))',gap:4","display:'flex',flexWrap:'wrap',gap:4").replace("minHeight:44,minWidth:0,width:'100%'","minHeight:44,minWidth:65,flex:'1 1 65px'").replace("minHeight:44,minWidth:44,padding:0","minHeight:44,minWidth:44,flex:'1 1 44px',padding:0")
section=section.replace('data-floor-point-controls=""','ref={trayRef} data-floor-point-controls="" data-floor-point-compact-tray=""').replace("maxWidth:480,margin:'auto'","maxWidth:480,maxHeight:'calc(100% - 16px)',overflowY:'auto',boxSizing:'border-box',margin:'auto'")
central=central.replace("minWidth:44,padding","minWidth:44,flex:'1 1 auto',padding")
newjsx='\n'.join([section,header,status_only,
 "  <div data-floor-point-primary-actions=\"\" style={{display:'flex',flexWrap:'wrap',gap:6}}>",
 "   "+central,
 "   "+primary(rotate),"   "+primary(confirm),"   "+primary(cancel),
 """   <button type="button" style={{minHeight:44,minWidth:44,flex:'1 1 auto',padding:'4px 8px'}} aria-controls={detailsId} aria-expanded={disclosure.open} disabled={!disclosure.mayToggle} onClick={()=>{if(disclosure.mayToggle&&!compositionRef.current)setDetailsOpen(!disclosure.open);}}>座標・微調整</button>""",
 "  </div>",
 "  <div id={detailsId} data-floor-point-advanced=\"\" hidden={!disclosure.open}>",
 "  <div style={{display:'grid',gap:6}}>",coords_nudge,
 "   "+primary(apply_btn),"  </div>","  </div>"," </section>;"])
ces=[
 ("import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';","import {useEffect,useId,useRef,useState,type KeyboardEvent,type PointerEvent,type RefObject} from 'react';\nimport {floorPointCompactDisclosureV1} from '../lib/floorPointCompactTouchV1';"),
 ("export function FloorPointPilotControls({session,onVisibleCenter}:{session:FloorPointPilotCanvasSession;onVisibleCenter?:()=>void}){","export function FloorPointPilotControls({session,onVisibleCenter,trayRef,centerUnavailable}:{session:FloorPointPilotCanvasSession;onVisibleCenter?:()=>void;trayRef?:RefObject<HTMLElement|null>;centerUnavailable?:boolean}){"),
 (" const [compositionActive,setCompositionActive]=useState(false);"," const [compositionActive,setCompositionActive]=useState(false);\n const detailsId=useId();\n const [detailsOpen,setDetailsOpen]=useState(false);\n const disclosure=floorPointCompactDisclosureV1(detailsOpen,session.numericDirty,compositionActive);\n useEffect(()=>{if(session.numericDirty||compositionActive)setDetailsOpen(true);},[session.numericDirty,compositionActive]);"),
 (oldjsx,newjsx)]
apply(controls,ces)
# Confirm unchanged switch captures (local outer notice reset only), existing ghost source and core functions.
e0=read(T/editor);e1=read(D/'transformed-preview'/editor)
for marker in ['onPointerDownCapture={event=>{if(floorPointPilot){event.preventDefault()', 'onPointerMoveCapture={event=>{if(floorPointPilot)', 'onPointerUpCapture={event=>{if(floorPointPilot)', 'onPointerCancelCapture={event=>{if(floorPointPilot)', 'onKeyDownCapture={event=>{if(!floorPointPilot)return;']:
 start=e0.index(marker);end=e0.index('\r\n',start);assert e0[start:end] in e1
assert read(T/controls).split('export function FloorPointPilotControls')[0].split('export function FloorPointPilotGhost')[1]==read(D/'transformed-preview'/controls).split('export function FloorPointPilotControls')[0].split('export function FloorPointPilotGhost')[1]
module='''// Independent private modifier. Runs only after keyboard and IME transforms.
export const FLOOR_POINT_COMPACT_TOUCH_FLAG_V1='VITE_FLOOR_POINT_COMPACT_TOUCH_V1';
export function resolveFloorPointCompactTouchBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FLOOR_POINT_COMPACT_TOUCH_FLAG_V1]==='1';
 if(enabled&&(env.VITE_FLOOR_POINT_PLACEMENT_PILOT!=='1'||env.VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1!=='1'||env.VITE_FLOOR_POINT_IME_BOUNDARY_V1!=='1'))throw Error('Compact touch requires the private floor-point, keyboard and IME pilots.');
 if(enabled&&(env.VITE_HIBIKI_FULL_NATIVE_PDF_V2==='1'||env.VITE_BUILTIN_EXTERNAL_DELIVERY_V1==='1'))throw Error('Compact touch cannot combine with private full native PDF or external delivery.');
 return enabled;
}
'''
for name,filename,pairs in [('EDITOR',editor,eds),('CONTROLS',controls,ces)]:
 module+=f"export const FLOOR_POINT_COMPACT_{name}_SHA_V1='{proof[filename]['inputSHA']}';\n"
 module+=f'export const {name}_EDITS='+json.dumps([dict(before=a,after=b)for a,b in pairs],ensure_ascii=False,indent=2)+' as const;\n'
module+='''function transform(source:string,sha:string,pin:string,edits:ReadonlyArray<Readonly<{before:string;after:string}>>){
 if(sha!==pin)throw Error('Compact touch source mismatch.');
 let result=source;
 for(const e of edits){const i=result.indexOf(e.before);if(i<0||i!==result.lastIndexOf(e.before)||result.includes(e.after))throw Error('Compact touch anchor mismatch.');result=result.replace(e.before,()=>e.after);}
 let inverse=result;
 for(const e of [...edits].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Compact touch inverse mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Compact touch source inverse differs.');
 return result;
}
export const transformFloorPointCompactEditorV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_COMPACT_EDITOR_SHA_V1,EDITOR_EDITS);
export const transformFloorPointCompactControlsV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_COMPACT_CONTROLS_SHA_V1,CONTROLS_EDITS);
'''
(P/'src/lib/floorPointCompactTouchPrivateBuildV1.ts').write_text(module)
# Vite change exact previous flag dependency and composition order.
v0=read(B/'vite.config.ts');v=v0
veds=[
("import {resolveFloorPointImeBuildV1,transformFloorPointImeAppV1,transformFloorPointImeEditorV1,transformFloorPointImeControlsV1} from './src/lib/floorPointImePrivateBuildV1';","import {resolveFloorPointImeBuildV1,transformFloorPointImeAppV1,transformFloorPointImeEditorV1,transformFloorPointImeControlsV1} from './src/lib/floorPointImePrivateBuildV1';\nimport {resolveFloorPointCompactTouchBuildV1,transformFloorPointCompactEditorV1,transformFloorPointCompactControlsV1} from './src/lib/floorPointCompactTouchPrivateBuildV1';"),
("const floorPointIme=resolveFloorPointImeBuildV1(process.env);","const floorPointIme=resolveFloorPointImeBuildV1(process.env);\nconst floorPointCompactTouch=resolveFloorPointCompactTouchBuildV1(process.env);"),
("const pilotAliases=[","""const floorPointCompactTouchPlugin:Plugin={name:'floorplan-private-floor-point-compact-touch-v1',enforce:'pre',transform(code,id){
 const path=id.replace(/\\\\/g,'/');
 if(path===floorPointKeyboardEditorPath)return {code:transformFloorPointCompactEditorV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointCompactControlsV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};
 return null;
}};
const pilotAliases=["""),
("...(floorPointIme?[floorPointImePlugin]:[]), react()","...(floorPointIme?[floorPointImePlugin]:[]),...(floorPointCompactTouch?[floorPointCompactTouchPlugin]:[]), react()")]
for a,b in veds:v=exact(v,a,b)
r=v
for a,b in reversed(veds):r=exact(r,b,a,True)
assert r==v0
(P/'vite.config.ts').write_bytes(v.encode())
proof['vite.config.ts']={'inputSHA':sha(v0),'outputSHA':sha(v),'edits':len(veds)}
(D/'transform-proof.json').write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(proof,indent=2))
