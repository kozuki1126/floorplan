from pathlib import Path
import json,hashlib,struct,re,difflib
B=Path('/tmp/floorplan-combined1504-initial-actual/candidate')
P=Path(__file__).parent; O=P/'overlay'; O.mkdir(exist_ok=True)
D='AI0' # alias does not change raw bytes or source original
preset='aio-ah1200-serving-table-reference'; shape='serving-table-ah1200-static-reference'
maker='アイオ産業'; model='AH-1200'; url='https://www.aio.co.jp/wp/images/drawing/pdf/prokitchen/AH.pdf#page=1'
assetfile=preset+'-v0.1.0-near.glb'
sha=lambda a:hashlib.sha256(a).hexdigest()
rawdir=Path('/tmp/aio-ah1200-model/actual-NEW')
raw={}
for lod in ['near','mid','far']:
 b=(rawdir/f'aio-ah1200-serving-table-reference-UNADOPTED-{lod}.glb').read_bytes()
 g=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
 roles=[]
 for m in g['meshes']:
  for r in m['primitives']:
   mt=g['materials'][r['material']]; v=mt['pbrMetallicRoughness']
   roles.append(dict(name=mt['name'],role=mt['name'],tri=g['accessors'][r['indices']]['count']//3,rgb=v['baseColorFactor'][:3],metal=v['metallicFactor'],rough=v['roughnessFactor']))
 raw[lod]=dict(bytes=len(b),sha256=sha(b),draws=len(roles),triangles=sum(r['tri'] for r in roles),roles=roles)
 if lod=='near': near=b
assert raw['near']['sha256']=='9259061ea57173aeaaf48d517beacedc645c46931c5d6bb1933772de6d3efe20'
desc=dict(key='AH1200-floor-development-near-reference',presetId=preset,shapeKey=shape,maker=maker,model=model,sku=model,kind='custom',nominalMm=[1200,600,800],closedModelMm=[1200,600,800],realOccupiedMm=None,sourceUrl=url,priceSource=None,referencePriceExTaxYen=None,priceObservedJst='未確認',rawReceiptSha256=sha(Path('/tmp/aio-ah1200-model/actual-run/raw-receipt.json').read_bytes()),sourceArchive='26f8a07728fc196c627b02b914a61f0ce2b51fa0a160b44bd358ca10f76ec97c',layoutExample='East34 distinct handover reference only; no replacement',layoutStatus='床置空台の設計参考のみ。支持・荷重・衛生・運用・設置・外観・価格未確認。既存H850配膳台置換不可。',revision='0.1.0',placement='floor',admissionScope='isolated-near-only',appearanceStatus='illustrative-unverified',installationStatus='unverified',evidenceStatus='candidate-visual-HOLD-not-adopted',lods=raw)
changes={}
def edit(path,old,new):
 a=changes.get(path,(B/path).read_bytes().decode())
 if a.count(old)!=1:raise ValueError((path,old[:95],a.count(old)))
 changes[path]=a.replace(old,new,1)
def linecopy(path,needle,transform):
 a=changes.get(path,(B/path).read_bytes().decode()); ls=a.splitlines(keepends=True); found=[v for v in ls if needle in v]
 if len(found)!=1: raise ValueError((path,needle,len(found)))
 edit(path,found[0],found[0]+transform(found[0]))
def copyblock(path,start,end,transform):
 a=changes.get(path,(B/path).read_bytes().decode()); x=a.index(start); y=a.index(end,x); block=a[x:y];edit(path,block,block+transform(block))
def w(s):return s.replace('W900_TRIAL','AH1200_TRIAL').replace('W900','AH1200').replace('w900','ah1200')
changes['src/lib/ah1200TrialDescriptor.ts']="import type {FloorTrial} from './rcs612nTrialContract';\n/** Development-branch planning-only registration candidate. Exact original Near bytes. */\nexport const AH1200_TRIAL = "+json.dumps(desc,ensure_ascii=False,indent=2)+" as const satisfies FloorTrial;\n"
path='src/types.ts'
linecopy(path,"  | 'checkout-w900-flat-open-isolated-reference'",lambda s:s.replace('checkout-w900-flat-open-isolated-reference',shape))
path='src/data/fixtureAssets.ts'
linecopy(path,"{id:'storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'",lambda s:"  {id:'"+preset+"',category:'kitchen',label:'AH-1200 配膳台（開発配置参考・外観HOLD）',manufacturer:'"+maker+"',model:'"+model+"',kind:'custom',widthMm:1200,depthMm:600,heightMm:800,color:'#aeb5b7',sourceUrl:'"+url+"',sourceNote:'公式W1200 D600 H800、天板40折返し・SUS430・下棚FL200・脚φ38。脚位置/棚割り/アジャスター/外観推定。空台床置参考のみ、支持・荷重・衛生・実運用・施工・価格未確認。H850既存台を置換しない。外観HOLD。'},\n")
linecopy(path,"'storeexpress-61-829-91-1-white-flat-open-w900-h900-reference': {shapeKey:",lambda s:s.replace('storeexpress-61-829-91-1-white-flat-open-w900-h900-reference',preset).replace('checkout-w900-flat-open-isolated-reference',shape))
path='src/lib/verifiedImportRegistry.ts'
linecopy(path,'const w900Trial=',lambda s:s.replace('w900Trial','ah1200Trial').replace('storeexpress-61-829-91-1-white-flat-open-w900-h900-reference',preset).replace('width:900,depth:600,height:900','width:1200,depth:600,height:800'))
linecopy(path,'...w900Trial,lod:',lambda s:s.replace('w900Trial','ah1200Trial').replace('100148',str(len(near))).replace('78dcba9bfdc0c603bf49e4e40375a3125c77bd385e17c23f1905a2a48aa33710',sha(near)))
path='src/lib/builtinAssets.ts'
linecopy(path,'import w900TrialNearUrl ',lambda s:"import ah1200TrialNearUrl from '../assets/builtin/"+assetfile+"?inline';\n")
linecopy(path,"record('storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'",lambda s:"  record('"+preset+"','near','AH-1200（開発配置参考・外観HOLD）',ah1200TrialNearUrl,'0.1.0'),\n")
for path in ['src/lib/fixturePlacement.ts','src/lib/storage.ts','src/lib/fixtureModelStatus.ts','src/components/ThreePreview.tsx','src/components/Inspector.tsx','src/components/InspectorFloorPointPilot.tsx']:
 linecopy(path,'import {W900_TRIAL}',lambda s:w(s))
path='src/lib/fixturePlacement.ts'
for needle in ['if(referencesTrial(W900_TRIAL,fixture))return false;','if(referencesTrial(W900_TRIAL,fixture))return null;','if(rejectTrialSupport(W900_TRIAL,child,support))return false;']:
 linecopy(path,needle,w)
path='src/lib/storage.ts'
edit(path,"'checkout-w900-flat-open-isolated-reference',","'checkout-w900-flat-open-isolated-reference', '"+shape+"',")
linecopy(path,'if (hasInvalidW900RawPlacement(marker))',w)
copyblock(path,'function hasInvalidW900RawPlacement(', '\nfunction normalizeLevelIds',lambda s:'\n'+w(s))
path='src/lib/fixtureModelStatus.ts'
def status(s):
 s=w(s)
 s=s.replace('61-829-91-1','AH-1200').replace('ストア・エキスプレス',maker)
 s=s.replace("f.width===.9&&f.depth===.6&&f.height===.9","f.width===1.2&&f.depth===.6&&f.height===.8").replace("t.width===.9&&t.depth===.6&&t.height===.9","t.width===1.2&&t.depth===.6&&t.height===.8")
 s=s.replace("['幅',900","['幅',1200").replace("['高さ',900","['高さ',800").replace('900×600×900','1200×600×800').replace('白平台・閉2引出・空開放静止参考','空の配膳台・下棚').replace('未採用試験・視覚HOLD','開発配置参考・視覚HOLD').replace('視覚HOLD・隔離Nearのみ。公式W900 D600 H900／収納855×577×647、天板30、台輪894×556×70。閉2引出・右錠・可動棚0。公式税抜72,000円（掲載値、積算外）。支持・実運用・施錠・荷重・施工・動線未確認。元要求未充足。','視覚HOLD・Near床置参考のみ。公式W1200 D600 H800、下棚FL200、天板折返し40、脚φ38。脚位置・棚割り・仕上げ推定。支持・荷重・衛生・施工・動線・価格未確認。H850既存台を置換せず元要求未充足。')
 # W900 replaced in earlier pass (literal W900 in referenced note); overwrite exact note line robustly.
 s=re.sub(r"referenceNote:'[^']*',","referenceNote:'視覚HOLD・Near床置参考のみ。公式W1200 D600 H800、下棚FL200、天板折返し40、脚φ38。脚位置・棚割り・仕上げ推定。支持・荷重・衛生・施工・動線・価格未確認。H850既存台を置換せず元要求未充足。',",s)
 return '\n'+s
copyblock(path,'function inspectW900TrialReference(','/** RCS612N is only',status)
linecopy(path,'const w900=inspectW900TrialReference',w)
for path in ['src/components/Inspector.tsx','src/components/InspectorFloorPointPilot.tsx']:
 linecopy(path,'if(presetId===W900_TRIAL.presetId)',lambda s:"  if(presetId===AH1200_TRIAL.presetId)return {label:'開発配置参考・視覚HOLD／Near',detail:'公式W1200×D600×H800、床置の空配膳台。脚位置・棚割り・仕上げ推定、実荷重・支持・衛生・施工・動線・価格未確認。既存H850台の自動置換なし。'};\n")
path='src/components/ThreePreview.tsx'
linecopy(path,'if(referencesTrial(W900_TRIAL,fixture)||selected?',w)
copyblock(path,'  if(referencesTrial(W900_TRIAL,fixture)||verified?', '  if(referencesTrial(RCS612N_TRIAL,fixture)||verified?',lambda s:w(s).replace('Math.abs(size.x-.9)','Math.abs(size.x-1.2)').replace('Math.abs(size.y-.9)','Math.abs(size.y-.8)'))
linecopy(path,"...(verified.presetId===W900_TRIAL.presetId?",w)
copyblock(path,'  // W900 is an isolated Near-only trial.', '  let disposed = false;',w)
# external build asset transport exact pin preserves historical pins and independently changes only target.
p='src/lib/externalBuiltinDeliveryPinsV1.json'
pins=json.loads((B/p).read_bytes()); assert len(pins)==251
new=dict(presetId=preset,lod='near',revision='0.1.0',var='ah1200TrialNearUrl',file=assetfile,bytes=len(near),sha256=sha(near))
pins.insert(1,new); changes[p]=json.dumps(pins,ensure_ascii=False,indent=2)+'\n'
p='src/lib/externalBuiltinDeliveryBuildV1.ts'
prev=sha((B/'src/lib/builtinAssets.ts').read_bytes()); now=sha(changes['src/lib/builtinAssets.ts'].encode())
edit(p,prev,now)
p='src/lib/externalBuiltinDeliveryV1.test.ts'; old=(B/p).read_bytes().decode(); assert old.count('251')==5; changes[p]=old.replace('251','252').replace('19458408','19505108')
# Requalify exact existing Inspector transforms: independent source-only forward/reverse,
# no old mode change other than AH catalog entry on adopted candidate.
p0='src/components/InspectorFloorPointPilot.tsx'; b0=(B/p0).read_bytes().decode(); n0=changes[p0]
p='src/lib/floorPointExtendedPrivateBuildV2.ts'; t=(B/p).read_text()
edits=json.loads(t.split('export const FLOOR_POINT_INSPECTOR_EDITS_V2=',1)[1].split(' as const;',1)[0])
def transform(s,es):
 original=s
 for e in es:
  assert s.count(e['before'])==1 and e['after'] not in s
  s=s.replace(e['before'],e['after'],1)
 inverse=s
 for e in reversed(es):
  assert inverse.count(e['after'])==1
  inverse=inverse.replace(e['after'],e['before'],1)
 assert inverse==original
 return s
e0=transform(b0,edits); e1=transform(n0,edits)
edit(p,sha(b0.encode()),sha(n0.encode()))
p='src/lib/inspectorCompactWallGapBuildV1.ts'
t=(B/p).read_text(); ce=json.loads(t.split('export const WALL_GAP_EDITS_V1=',1)[1].split(' as const;',1)[0])
assert sha(e0.encode()) in t
for x in [b0,n0,e0,e1]:transform(x,ce)
edit(p,sha(b0.encode()),sha(n0.encode()));edit(p,sha(e0.encode()),sha(e1.encode()))
# Focused actual-gate test cloned from the proven trial test with exact independent SKU.
t=(B/'src/lib/w900AppTrial.test.ts').read_text()
t=t.replace('W900','AH1200').replace('w900','ah1200')
t=t.replace('expect(f.unitCostYen).not.toBe(72000)','expect(f.unitCostYen).toBeUndefined()').replace('toBe(72000)','toBeNull()')
t=t.replace("[3,3.45,.9,.6,.9,0]","[2.85,3.45,1.2,.6,.8,0]").replace("kind:'counter'","kind:'custom'")
t=t.replace("expect(status.referenceNote).toContain('72,000円（掲載値、積算外）')","expect(status.referenceNote).toContain('価格未確認')")
t=t.replace("catalogModelAvailability(C.presetId).label).toBe('未採用・視覚HOLD／Near候補')","catalogModelAvailability(C.presetId).label).toBe('開発配置参考・視覚HOLD／Near')")
t=t.replace("height:.9000001","height:.8000001").replace("height:'0.9'","height:'0.8'").replace("width:.901","width:1.201").replace("width:.90000001","width:1.20000001")
t=t.replace("toBe(100148)","toBe(46700)").replace("importedAssetRenderedTriangleCount:2172","importedAssetRenderedTriangleCount:844")
t=t.replace("{width:900,depth:600,height:900}","{width:1200,depth:600,height:800}").replace("REGISTERED_W_MM=900","REGISTERED_W_MM=1200").replace("REGISTERED_H_MM=900","REGISTERED_H_MM=800").replace("csv).toContain('61-829-91-1')","csv).toContain('AH-1200')")
t=t.replace("import type {Fixture} from '../types';","import type {Fixture} from '../types';\nimport {decideBuiltinPresetAttachment,verifiedNativeFixtureMismatch} from '../App';")
t=t.replace("describe('AH1200 exact isolated near-only planning reference',()=>{","describe('AH1200 exact isolated near-only planning reference',()=>{\n it('real catalog add attachment path accepts exact source with no mutation of existing records',()=>{\n  const {d,f,a}=trial();const old=JSON.stringify(d);const m=builtinManifestForPreset(C.presetId,'near',C.revision)!;\n  expect(verifiedNativeFixtureMismatch(m,f)).toBeNull();\n  expect(decideBuiltinPresetAttachment(a,f,[],[])).toEqual({status:'linked',assets:[a],assetModelId:a.id});\n  expect(decideBuiltinPresetAttachment(a,f,[],[{...a,byteLength:a.byteLength+1}]).status).toBe('conflict');\n  expect(JSON.stringify(d)).toBe(old);\n });")
changes['src/lib/ah1200AppTrial.test.ts']=t
# preserve source raw original exact; alias only.
for p,s in changes.items():
 f=O/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(s.encode())
p=O/'src/assets/builtin'/assetfile;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(near)
manifest=[]
for p in sorted(O.rglob('*')):
 if p.is_file():
  k=str(p.relative_to(O));b=p.read_bytes();old=(B/k).read_bytes() if (B/k).is_file() else None
  manifest.append(dict(path=k,preSHA256=None if old is None else sha(old),sha256=sha(b),bytes=len(b)))
(P/'overlay-inventory.json').write_text(json.dumps(manifest,indent=2)+'\n')
