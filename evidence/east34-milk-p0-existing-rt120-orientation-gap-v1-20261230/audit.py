#!/usr/bin/env python3
"""Read-only East34 P0 milk gap audit: reuse current RT120 before new registered variant.
No fixtures/files modified, no runtime/app/browser/new model/render.
Backlog may be supplied as UTF-8 path or exact BACKLOG_OVERRIDE during connected read.
"""
import argparse,csv,io,json,hashlib,struct,pathlib
from decimal import Decimal as D
P=pathlib.Path; sha=lambda b:hashlib.sha256(b).hexdigest()
mm=lambda x:D(str(x))*1000
Z=D(0)
def check(c,msg):
 if not c:raise ValueError(msg)
def pin(path,h):
 b=P(path).read_bytes();check(sha(b)==h,f'SHA mismatch {P(path).name}');return b
def overlap(a,b):
 return max(Z,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(Z,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def box(f):
 x,y,w,h=map(mm,(f['x'],f['y'],f['width'],f['depth']))
 check(f['rotation'] in [0,90,180,270],'noncardinal fixture')
 return (x+w/2-h/2,y+h/2-w/2,h,w) if f['rotation'] in [90,270] else (x,y,w,h)
def hit(r,items):
 return [{'id':name,'intersectionMm2':overlap(r,q)} for name,q in items if overlap(r,q)>0]
def outside(r,region):return r[2]*r[3]-overlap(r,region)
def raw_glb(raw,asset,tri_count,expected_minmax):
 magic,ver,size=struct.unpack_from('<III',raw,0);check((magic,ver,size)==(0x46546c67,2,len(raw)),'GLB header')
 l,t=struct.unpack_from('<II',raw,12);check(t==0x4e4f534a,'GLB JSON');j=json.loads(raw[20:20+l])
 l2,t2=struct.unpack_from('<II',raw,20+l);b=raw[28+l:];check(t2==0x004e4942 and l2==len(b),'GLB BIN')
 check(len(j['meshes'])==4 and len(j['nodes'])==5 and j['scenes'][0]['nodes']==[4] and j['nodes'][4]['children']==[0,1,2,3],'source scene layout')
 check(not any(n.get(k) is not None for n in j['nodes'] for k in ['matrix','translation','rotation','scale']),'unhandled node transform')
 e=j['nodes'][4]['extras'];check(e['assetId']==asset and e['lod']=='near','Near source identity')
 roles={}
 for n in j['nodes'][:4]:
  m=j['meshes'][n['mesh']];check(len(m['primitives'])==1,'mesh primitive')
  p=m['primitives'][0];a=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']]
  check(a['type']=='VEC3' and a['componentType']==5126 and v['buffer']==0 and not a.get('sparse'),'raw POSITION contract')
  off=v.get('byteOffset',0)+a.get('byteOffset',0); stride=v.get('byteStride',12)
  pts=[struct.unpack_from('<fff',b,off+i*stride) for i in range(a['count'])]
  lo=[min(q[k] for q in pts) for k in range(3)];hi=[max(q[k] for q in pts) for k in range(3)]
  check(lo==a['min'] and hi==a['max'],'actual raw bounds differ')
  count=j['accessors'][p['indices']]['count'];check(count%3==0,'indices')
  role=n['extras']['assetRole']
  roles[role]={'minMm':[round(v*1000,6) for v in lo],'maxMm':[round(v*1000,6) for v in hi],'triangles':count//3}
 check(sum(r['triangles'] for r in roles.values())==tri_count,'Near tri count')
 bounded=[[min(a['minMm'][k] for a in roles.values()) for k in range(3)],[max(a['maxMm'][k] for a in roles.values()) for k in range(3)]]
 check(all(abs(bounded[i][k]-expected_minmax[i][k])<.001 for i in range(2) for k in range(3)),'Near extents')
 return {'positionsBoundsMm':bounded,'rawRoles':roles,'triangles':tri_count,'rootMetadata':e}
def main():
 p=argparse.ArgumentParser()
 p.add_argument('--native',required=True);p.add_argument('--registry-ledger',required=True);p.add_argument('--backlog')
 p.add_argument('--source-tree',required=True)
 a=p.parse_args();src=P(a.source_tree)
 raw=pin(a.native,'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c')
 d=json.loads(raw);check(d['app']=='floorplan' and d['version']==4 and len(d['fixtures'])==34,'native schema')
 project=d['project'];check(project['id']=='fictional-cafe-morning-light-east-court-v1','source project')
 regraw=pin(a.registry_ledger,'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369')
 rows=list(csv.DictReader(io.StringIO(regraw.decode())));reg={r['preset_id']:r for r in rows};check(len(rows)==len(reg)==157,'registered count')
 if a.backlog:
  backlog=P(a.backlog).read_bytes()
 else:
  backlog=globals()['BACKLOG_OVERRIDE'].encode('utf-8')
 git=hashlib.sha1(b'blob '+str(len(backlog)).encode()+bytes([0])+backlog).hexdigest()
 check(git=='d9e6f12924aeeb8453f4ca85080406f5fb436edf','current connected backlog Git SHA')
 b=list(csv.DictReader(io.StringIO(backlog.decode(),newline='')));check(len(b)==68,'68-row backlog')
 bid={r['backlog_id']:r for r in b}
 req=next(g for g in project['planningReference']['gaps'] if g['key']=='milk')
 check(req['priority']=='P0' and req['state']=='unplaced-reference' and req['backlogIds']==['BL-010','BL-014'] and 'rectMm' not in req,'historical milk requirement')
 ids=['hoshizaki-rts90std-front459','hoshizaki-rt150mncj-handle626','hoshizaki-rt120mncgml']
 n={i:sum(f['assetPresetId']==i for f in d['fixtures']) for i in ids};check(list(n.values())==[0,0,1],'registered placement counts')
 check(all(f.get('assetPresetId') in reg for f in d['fixtures']),'unregistered native')
 for bk,asset in zip(req['backlogIds'], ids[:2]):
  check(bid[bk]['priority']=='P0' and bid[bk]['model_status']=='integrated_development' and asset in reg, 'P0 registered identity')
 f=next(f for f in d['fixtures'] if f['assetPresetId']==ids[2])
 check(f['model']=='RT-120MNCG-ML' and f['rotation']==0 and f['placementMode']=='floor','current exact cold worktable')
 q=next(t for t in d['fixtureTypes'] if t['id']==f['fixtureTypeId'])
 asset=next(t for t in d['assets'] if t['id']==q['assetModelId']);check(asset['storageKey']=='builtin:hoshizaki-rt120mncgml-0.1.2-near-807cd04e8f52' and asset['byteLength']==104100,'runtime native link')
 check(q['frontClearance']==.9 and q['sideClearance']==.1 and not q['utilities'],'authored clearance reference or utilities changed')
 prev=pin(src/'components/ThreePreview.tsx','b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154').decode()
 check("frontAlignment.name='VerifiedNativeFrontAlignment'" in prev and 'frontAlignment.rotation.y=Math.PI' in prev and 'toSceneZ(fixture.y + fixture.depth / 2, project)' in prev and 'importedRoot.rotation.y = (-fixture.rotation * Math.PI) / 180;' in prev,'current app source front wrapper')
 drawing=pin(src/'lib/strictRefrigerationDrawingReference.ts','ff865da028a33ad6c5eb18cca1c1a25fc2c841b26b4e075537dadeef02ef4983').decode()
 check('const front=cy-depth/2' in drawing and 'RTS-90STD' in drawing,'source plan front')
 rt=raw_glb(pin(src/'assets/builtin/hoshizaki-rt120mncgml-v0.1.2-near.glb','807cd04e8f52a852620196042e3b391fbf087951faaf7ab3d270c92e98778921'),ids[2],1940,[[-600,0,-313],[600,800,313]])
 rts=raw_glb(pin(src/'assets/builtin/hoshizaki-rts90std-front459-v0.1.2-near.glb','e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb'),ids[0],1384,[[-450,0,-229.5],[450,800,229.5]])
 check(rt['rawRoles']['door']['minMm'][2]>0 and rts['rawRoles']['glass-left']['minMm'][2]>0 and rts['rawRoles']['glass-right']['minMm'][2]>0,'raw front roles')
 cb=box(f);check(cb==(4750,250,1200,626),'expected closed Rt120 AABB')
 check(not any(v.get('supportFixtureId')==f['id'] for v in d['fixtures']),'support children require separate rotation plan')
 fps=project['footprint']['base']['regions'];check(len(fps)==1 and not fps[0]['holes'] and [(q['x'],q['y']) for q in fps[0]['outer']['points']]==[(0,0),(9,0),(9,11.5),(0,11.5)],'authored shell topology')
 shell=(0,0,9000,11500)
 z=next(z for z in d['zones'] if z['kind']=='kitchen');kitchen=tuple(mm(z[k]) for k in ('x','y','width','depth'));check(kitchen==(0,0,9000,3250),'kitchen geometry')
 floors=[(v['id'],box(v)) for v in d['fixtures'] if v.get('placementMode','floor')=='floor' and v['id']!=f['id']]
 check(len(floors)==28 and not d['obstacles'],'other floor fixtures/obstacles')
 walls=[]
 for v in d['walls']:
  x,y,xx,yy=map(mm,(v['start']['x'],v['start']['y'],v['end']['x'],v['end']['y']))
  t=mm(v['thickness'])/2;check((x==xx)!=(y==yy),'cardinal wall solids')
  # Entire wall stroke considered solid, conservative for this narrow comparison.
  walls.append((v['id'],(min(x,xx)-t,min(y,yy)-t,abs(xx-x)+2*t,abs(yy-y)+2*t)))
 check(not any(w[1][1]<=0<=w[1][1]+w[1][3] and w[1][0]<=cb[0] and w[1][0]+w[1][2]>=cb[0]+cb[2] for w in walls),'north closed span wall actually authored')
 xx,y,w,dep=cb
 # Manufacturer RT120 drawing D22287: closed body600 +26 handle; open reference
 # total D1007 incl 407 beyond front body; side 146 one side. Use both sides as
 # conservative AABB, no door sweep claim. Closed front clearance from current
 # fixtureType 900mm is a native design assumption, not an official minimum.
 side=D(146);opened=D(1007);front=mm(q['frontClearance'])
 Aopen=(xx-side,y+dep-opened,w+2*side,opened)
 Bopen=(xx-side,y,w+2*side,opened)
 Astrip=(xx,y-front,w,front);Bstrip=(xx,y+dep,w,front)
 rows=[]
 for lab,rot,frontDir,closed,openedBox,strip in [('A_current',0,'-Y',cb,Aopen,Astrip),('B_rotation_only_hypothesis',180,'+Y',cb,Bopen,Bstrip)]:
  rows.append({'label':lab,'rotationDeg':rot,'frontDirectionApp':frontDir,'closedBoxMm':closed,
   'closedOutsideFootprintMm2':outside(closed,shell),'closedOverlaps':hit(closed,floors+walls),
   'conservativeOpenBoxMm':openedBox,'openOutsideFootprintMm2':outside(openedBox,shell),'openOutsideKitchenMm2':outside(openedBox,kitchen),'openOverlaps':hit(openedBox,floors+walls),
   'authoredFrontClearanceStripMm':strip,'stripOutsideFootprintMm2':outside(strip,shell),'stripOutsideKitchenMm2':outside(strip,kitchen),'stripOverlaps':hit(strip,floors+walls)})
 check(rows[0]['openOutsideFootprintMm2']==D(195452) and rows[0]['stripOutsideFootprintMm2']==D(780000),'old north overrun')
 check(rows[1]['openOutsideFootprintMm2']==rows[1]['stripOutsideFootprintMm2']==rows[1]['openOutsideKitchenMm2']==rows[1]['stripOutsideKitchenMm2']==0 and not rows[1]['openOverlaps'] and not rows[1]['stripOverlaps'] and not rows[1]['closedOverlaps'],'B static-only check')
 # Additional registered RTS90 if a dedicated milk unit is later required.
 # A deterministic one-box option on remaining kitchen north line; no automatic
 # addition, no inferred use/capacity, not a native transaction.
 c=(D(6900),D(250),D(900),D(459)); floorWithOld=floors+[(f['id'],cb)]
 extra={'presetId':ids[0],'rotationDegHypothetical':180,'closedAabbMm':c,'outsideFootprintMm2':outside(c,shell),'outsideKitchenMm2':outside(c,kitchen),'overlaps':hit(c,floorWithOld+walls),'nearbySSBClosedFaceGapXmm':D(215),'eastNominalWallInnerFaceGapXmm':D(1120),'frontOperationUnknown':True,'milkSpecificUseUnconfirmed':True}
 check(not extra['overlaps'] and extra['outsideKitchenMm2']==0,'RTS90 static alternate')
 # Keep closed y footprint fixed for rotation B; no floor write.
 receipt={'status':'PASS_READONLY_EAST34_NATIVE_STATIC_DIAGNOSTIC_ONLY_REQUIREMENT_UNFULFILLED',
  'nativeSHA256':sha(raw),'currentRegisteredLedgerSHA256':sha(regraw),'registeredRows':len(reg),'backlogRows':len(b),'backlogGit':git,'backlogSHA256':sha(backlog),
  'requirement':req,'placementCountsMatchingP0VariantsAndExisting':n,'otherFloorFixtureCount':len(floors),'nativeSupportChildCount':0,'nativeUtilityEntryCount':0,
  'existingRT120':{'fixture':f,'authoredTypeFrontClearanceMm':900,'authoredTypeSideClearanceMm':100,'sourceClosedNominalMm':[1200,600,800],'sourceClosedReferenceMm':[1200,626,800],'sourceOpenTotalDepthMm':1007,'sourceOneSideProjectionMm':146,'sourceReferenceVolumeLitres':245,'sourceAdjustableTemperatureC':[-3,12],'rawNearSHA256':'807cd04e8f52a852620196042e3b391fbf087951faaf7ab3d270c92e98778921','actualRawGeometry':rt,'sourceDrawingURL':'https://www.hoshizaki.co.jp/dimensions/RT-120MNCG-ML_D22287.PDF#page=1','sourceDrawingId':'D22287 / created 2018-10-23, revision 2023-05-21','sourceAirflow':'manufacturer drawing shows rear/side exhaust and machine region front intake/exhaust; exact site handling unknown','closedRearToNorthFootprintBoundaryBmm':250,'northWallAuthored':False,'actualNorthWallAndTrimDistanceUnknown':True,'closedLeftFixtureXGapMm':750,'closedRightFixtureXGapMm':250,'oldOpenOutsideNorthMm':131,'oldFrontAuthoredStripOutsideNorthMm':650,'BSourceOpenFrontYmm':1257,'BFrontStripEndYmm':1776},
  'A_B_static':rows,'optionalRegisteredRTS90':{**extra,'rawNearSHA256':'e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb','actualRawGeometry':rts,'sourceDrawingURL':'https://www.hoshizaki.co.jp/dimensions/RTS-90STD_D27314.PDF#page=1','sourceConfidence':'existing ledger official D27314 2019-10-04 archived exact size, current official browser redirected maintenance; not newly reverified'},
  'scope':'No actual runtime rotation or placement, no new Native or model, no route/operation/installation or cost claim. BL010/014 requirement not fulfilled. 900mm authored clearance is current fixtureType field, not regulation or manufacturer clearance. A north boundary is floor plan footprint, not authored north wall.',
  'recommendedNext':'Reuse existing RT120 orientation-only actual native helper when separately resource-approved; keep plan milk requirement unresolved until dedicated refrigeration role, usable temperature, capacity and hygiene verified. Consider registered RTS90 only if independent additional unit required; no new model or automatic quantity.',
  'originalNativeUnchanged':sha(P(a.native).read_bytes())==sha(raw),'physicalApproved':False,'routeApproved':False,'actualRuntimeRotation':False,'newNative':False,'newModel':False}
 print(json.dumps(receipt,ensure_ascii=False,indent=2,default=lambda v:float(v) if isinstance(v,D) else str(v)))
if __name__=='__main__':main()
