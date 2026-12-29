from pathlib import Path
import hashlib,json,difflib,subprocess
root=Path('/tmp/floorplan-combined1504-initial-actual/candidate'); out=Path(__file__).parent; delta=[]; patches=[]
def edit(path,fn):
 b=(root/path).read_bytes(); s=b.decode(); nl='\r\n' if b'\r\n' in b else '\n'; s=s.replace('\r\n','\n'); t=fn(s); assert t!=s
 new=t.replace('\n',nl).encode(); dest=out/'payload'/path; dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(new)
 def pin(x):return {'bytes':len(x),'sha256':hashlib.sha256(x).hexdigest(),'gitBlob':hashlib.sha1(f'blob {len(x)}\0'.encode()+x).hexdigest()}
 delta.append({'path':path,'before':pin(b),'after':pin(new),'newline':'CRLF' if nl=='\r\n' else 'LF'})
 patches.extend(difflib.unified_diff(s.splitlines(keepends=True),t.splitlines(keepends=True),fromfile='a/'+path,tofile='b/'+path))
def rep(s,a,b):assert s.count(a)==1,(a,s.count(a));return s.replace(a,b,1)
def app(s):
 s=rep(s,'hostZone?: Zone) => {\n    const current = presentRef.current;', 'hostZone?: Zone, onClearanceWarning?:()=>void) => {\n    const current = presentRef.current;')
 s=rep(s,'if (placement.found && clearance.usedPerFixtureM !== null && clearance.usedPerFixtureM < clearance.requestedPerFixtureM) {\n      const mm', 'if (placement.found && clearance.usedPerFixtureM !== null && clearance.usedPerFixtureM < clearance.requestedPerFixtureM) {\n      onClearanceWarning?.();\n      const mm')
 a=s.index('  const handleAddAssetPreset = useCallback(');z=s.index('  const handleAddObstacle = useCallback(',a); h=s[a:z]
 h=rep(h,'      if (activeLevelIsLocked()) return;','      if (activeLevelIsLocked()) return;\n      let clearanceWarning=false;')
 h=rep(h,'if (!settleNewFixture(fixture, { x: cx, y: cy }, host)) return;','if (!settleNewFixture(fixture, { x: cx, y: cy }, host,()=>{clearanceWarning=true;})) return;')
 h=rep(h,"      });\n    },\n    [activeLevelId, activeLevelIsLocked, commit, selection, settleNewFixture, showAlert],", "      });\n      else if(!clearanceWarning)return fixture.id; // presentation receipt only; native commit/selection already complete\n    },\n    [activeLevelId, activeLevelIsLocked, commit, selection, settleNewFixture, showAlert],")
 return s[:a]+h+s[z:]
def inspector(s,pilot):
 s=rep(s,"import { CatalogSearchResultStatus, CatalogSearchEmptyState } from './CatalogSearchResultStatus';","import { CatalogSearchResultStatus, CatalogSearchEmptyState } from './CatalogSearchResultStatus';\nimport {matchesCatalogAddReceipt} from '../lib/catalogContinuousAdd';")
 s=rep(s,'onAddAssetPreset: (presetId: string, explicitSupportId?: string) => void;','onAddAssetPreset: (presetId: string, explicitSupportId?: string) => string | void;')
 s=rep(s,'  const onAddAssetPreset = guardMutation(commitAddAssetPreset);','  const onAddAssetPreset = (presetId:string, explicitSupportId?:string) => readOnly?undefined:commitAddAssetPreset(presetId,explicitSupportId);')
 s=rep(s,'  const selectedPanelRef = useRef<HTMLFieldSetElement>(null);','  const selectedPanelRef = useRef<HTMLFieldSetElement>(null);\n  const catalogAddScrollToken=useRef<string|null>(null);\n  const [catalogAddedFixtureId,setCatalogAddedFixtureId]=useState<string|null>(null);\n  const rememberCatalogAddition=(id:string|void)=>{\n    const receipt=typeof id===\'string\'&&id?id:null;\n    catalogAddScrollToken.current=receipt;\n    setCatalogAddedFixtureId(receipt);\n  };')
 old="  useEffect(() => {\n    if (!selection) return;\n    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';\n    requestAnimationFrame(() => selectedPanelRef.current?.scrollIntoView({ block: 'start', behavior }));\n  }, [selection?.id, selection?.type]);"
 new="  useEffect(() => {\n    const receipt=catalogAddScrollToken.current;\n    catalogAddScrollToken.current=null;\n    const keepCatalog=matchesCatalogAddReceipt(receipt,selection);\n    if(!keepCatalog)setCatalogAddedFixtureId(null);\n    if (!selection||keepCatalog) return;\n    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';\n    const frame=requestAnimationFrame(() => selectedPanelRef.current?.scrollIntoView({ block: 'start', behavior }));\n    return ()=>cancelAnimationFrame(frame);\n  }, [selection?.id, selection?.type]);\n  const editCatalogAddition=()=>{\n    if(readOnly||!catalogAddedFixtureId||selection?.type!=='fixture'||selection.id!==catalogAddedFixtureId)return;\n    const panel=selectedPanelRef.current;if(!panel)return;\n    panel.focus({preventScroll:true});\n    const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';\n    panel.scrollIntoView({block:'start',behavior});\n  };"
 s=rep(s,old,new)
 s=rep(s,'<fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={fixture.locked', '<fieldset ref={selectedPanelRef} tabIndex={-1} className="panel-block selected-properties" disabled={readOnly} aria-describedby={fixture.locked')
 a='readOnly={readOnly} onReset={resetCatalogFilters}/>'
 s=rep(s,a,'readOnly={readOnly} onReset={resetCatalogFilters} onEditCurrent={'+('!floorPointMode&&' if pilot else '')+'catalogAddedFixtureId&&selection?.type===\'fixture\'&&selection.id===catalogAddedFixtureId?editCatalogAddition:undefined}/>')
 if pilot:s=rep(s,'return;}onAddAssetPreset(preset.id, explicitCatalogSupport?.id);}}','return;}rememberCatalogAddition(onAddAssetPreset(preset.id, explicitCatalogSupport?.id));}}')
 else:s=rep(s,'onClick={() => onAddAssetPreset(preset.id, explicitCatalogSupport?.id)}','onClick={() => rememberCatalogAddition(onAddAssetPreset(preset.id, explicitCatalogSupport?.id))}')
 return s
def status(s):
 s=rep(s,'onReset:()=>void}>;','onReset:()=>void;onEditCurrent?:()=>void}>;')
 s=rep(s,'readOnly,onReset}:Props)','readOnly,onReset,onEditCurrent}:Props)')
 s=rep(s,'(readOnly||mayNavigate||activeFilters)', '(readOnly||mayNavigate||activeFilters||onEditCurrent)')
 s=rep(s,'   {activeFilters&&<button', '''   {!readOnly&&onEditCurrent&&<button type="button" className="asset-reset-filter" style={{minHeight:44,minWidth:44}} aria-label="追加した選択中の什器を編集" onKeyDown={e=>{if(e.key===' '||e.key==='Enter'||e.code==='Space')e.stopPropagation();}} onClick={onEditCurrent}>編集</button>}
   {activeFilters&&<button''')
 return s
for p in ('src/App.tsx','src/AppFloorPointPilot.tsx'):edit(p,app)
for p in ('src/components/Inspector.tsx','src/components/InspectorFloorPointPilot.tsx'):edit(p,lambda s,p=p:inspector(s,'Pilot' in p))
edit('src/components/CatalogSearchResultStatus.tsx',status)
def add(path,s):
 b=s.encode(); dest=out/'payload'/path;assert not (root/path).exists();dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 delta.append({'path':path,'before':None,'after':{'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'gitBlob':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()},'newline':'LF'})
 patches.extend(difflib.unified_diff([],s.splitlines(keepends=True),fromfile='/dev/null',tofile='b/'+path))
add('src/lib/catalogContinuousAdd.ts',"""/** Only a fresh exact auto-add fixture receipt may keep the catalog viewport. Caller consumes the receipt. */
export function matchesCatalogAddReceipt(receipt:string|null,selection:{type:string;id:string}|null|undefined):boolean{
 return Boolean(receipt&&selection?.type==='fixture'&&receipt===selection.id);
}
""")
add('src/lib/catalogContinuousAdd.test.tsx',"""import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {matchesCatalogAddReceipt} from './catalogContinuousAdd';
import {CatalogSearchResultStatus} from '../components/CatalogSearchResultStatus';
describe('continuous catalog addition presentation contract',()=>{
 it('requires an exact newly committed fixture receipt',()=>{
  expect(matchesCatalogAddReceipt('new',{type:'fixture',id:'new'})).toBe(true);
  for(const selection of [null,undefined,{type:'fixture',id:'old'},{type:'zone',id:'new'},{type:'wall',id:'new'}])expect(matchesCatalogAddReceipt('new',selection)).toBe(false);
  expect(matchesCatalogAddReceipt(null,{type:'fixture',id:'new'})).toBe(false);
  expect(matchesCatalogAddReceipt('',{type:'fixture',id:''})).toBe(false);
 });
 it('shows a separate one-click 44px edit action only when explicitly available in editable catalog',()=>{
  const reset=vi.fn(),edit=vi.fn();
  const html=(readOnly:boolean,onEditCurrent?:()=>void)=>renderToStaticMarkup(<CatalogSearchResultStatus resultCount={2} totalCount={4} activeFilters={true} readOnly={readOnly} onReset={reset} onEditCurrent={onEditCurrent}/>);
  const active=html(false,edit);expect(active).toContain('2 / 4件');expect(active).toContain('全解除');
  const control=active.match(/<button[^>]*aria-label="追加した選択中の什器を編集"[^>]*>編集<\/button>/)?.[0]??'';
  expect(control).toContain('min-height:44px;min-width:44px');expect(control).toContain('type="button"');
  expect(html(false)).not.toContain('追加した選択中の什器を編集');expect(html(true,edit)).not.toContain('追加した選択中の什器を編集');expect(reset).not.toHaveBeenCalled();expect(edit).not.toHaveBeenCalled();
 });
});
""")
(out/'proposed.patch').write_text(''.join(patches));(out/'source-delta.json').write_text(json.dumps({'classification':'SOURCE_ONLY_NOT_EXECUTED','base':'1504 f9dc0c8fd2b8bb1bd60ae8139a97b80af7035585caffbb6a77c7e61f0d3c7511','changed':delta},indent=2)+'\n')
print(json.dumps(delta,indent=2))
