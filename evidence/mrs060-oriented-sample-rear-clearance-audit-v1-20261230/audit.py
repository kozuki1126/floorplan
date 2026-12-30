#!/usr/bin/env python3
"""Read-only source-backed rear/door envelope audit for the two exact orientation candidates.
Run on existing V2/V3 output directories; no source writes or new model generation.
"""
import argparse, pathlib, json, hashlib, struct
from decimal import Decimal as D
P=pathlib.Path
sha=lambda b:hashlib.sha256(b).hexdigest()
d=lambda x:D(str(x))
mm=lambda x:d(x)*1000
zero=D(0)
def check(ok,msg):
    if not ok: raise ValueError(msg)
def pin(path,expect):
    raw=P(path).read_bytes()
    check(sha(raw)==expect,f"source SHA mismatch: {P(path).name}")
    return raw
def plain(x):
    if isinstance(x,D):return float(x)
    raise TypeError(str(type(x)))
def interval(a,b,c,e):return max(zero,min(b,e)-max(a,c))
def area(a,b):
    return interval(a[0],a[0]+a[2],b[0],b[0]+b[2])*interval(a[1],a[1]+a[3],b[1],b[1]+b[3])
def plan(f):
    x,y,w,z=map(mm,(f['x'],f['y'],f['width'],f['depth']))
    rot=f['rotation']
    check(rot in (0,90,180,270), "noncardinal fixture requires different method")
    if rot in (90,270):return (x+w/2-z/2,y+z/2-w/2,z,w)
    return (x,y,w,z)
def wallbox(w):
    x,y=map(mm,(w['start']['x'],w['start']['y']))
    xx,yy=map(mm,(w['end']['x'],w['end']['y']))
    t=mm(w['thickness'])/2
    check((x==xx)!=(y==yy),"noncardinal or zero wall")
    # Rectangular thickness, no miter/junction claim. End caps included conservatively.
    return (min(x,xx)-t,min(y,yy)-t,abs(xx-x)+2*t,abs(yy-y)+2*t)
def parse_glb(raw, isolated=False):
    magic,version,total=struct.unpack_from('<III',raw)
    check((magic,version,total)==(0x46546c67,2,len(raw)),'GLB header')
    lj,tj=struct.unpack_from('<II',raw,12)
    check(tj==0x4e4f534a,'JSON chunk')
    j=json.loads(raw[20:20+lj])
    lb,tb=struct.unpack_from('<II',raw,20+lj)
    b=raw[28+lj:]
    check(tb==0x004e4942 and len(b)==lb,'BIN chunk')
    return j,b
def raw_bounds(glb):
    j,b=parse_glb(glb)
    check(len(j['meshes'])==5 and len(j['nodes'])==6 and j['scenes'][0]['nodes']==[5], 'unexpected source scene')
    check(j['nodes'][5]['children']==[0,1,2,3,4] and all(not any(k in n for k in ('matrix','translation','rotation','scale')) for n in j['nodes']), 'unhandled source transforms')
    out={}
    for m in j['meshes']:
        check(len(m['primitives'])==1,'primitive count')
        p=m['primitives'][0]; ac=j['accessors'][p['attributes']['POSITION']]; v=j['bufferViews'][ac['bufferView']]
        check(ac['type']=='VEC3' and ac['componentType']==5126 and v['buffer']==0 and not ac.get('sparse'),'POSITION contract')
        off=v.get('byteOffset',0)+ac.get('byteOffset',0);stride=v.get('byteStride',12)
        points=[struct.unpack_from('<fff',b,off+i*stride) for i in range(ac['count'])]
        mins=[min(q[k] for q in points) for k in range(3)]; maxs=[max(q[k] for q in points) for k in range(3)]
        check(mins==ac['min'] and maxs==ac['max'],'accessor bounds not actual')
        ix=j['accessors'][p['indices']]
        check(ix['count']%3==0,'index triangles')
        out[m['name']]={'minMm':[round(x*1000,6) for x in mins],'maxMm':[round(x*1000,6) for x in maxs],'vertices':len(points),'triangles':ix['count']//3}
    check(sum(v['triangles'] for v in out.values())==712,'Near triangle count')
    check(abs(min(v['minMm'][2] for v in out.values())+371.75)<0.001,'rear extent')
    white=out['White painted cabinet and aluminium side frame']
    check(abs(white['minMm'][2]+321.75)<0.001,'painted rear extent')
    one=j['nodes'][5]['extras']
    check(one['carcassMm']==[600,600] and one['rearTabReferenceMm']==50 and one['openDepthMmSourceOnly']==1262 and not one['installationVerified'],'source metadata')
    return out,one
def nearest_front(box, obstacles):
    hits=[]
    for i,b in obstacles:
        if b[0]+b[2]<=box[0] and interval(b[1],b[1]+b[3],box[1],box[1]+box[3])>0:
            hits.append((box[0]-(b[0]+b[2]),i))
    return sorted(hits)
sources=[
    ('local','fx-mart-freezer','local-mart-mrs060-orientation-v1.floorplan.json',33,
     '29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',
     '9c0415339e3e34e31a72f08839ec429cdf1674806eff62edf32add72b644cb16',
     'dd0b32982843184192959b3c9f47eb2148e06a387ee54ec5d02bcdc53bedaa6d',
     '5b89f6603723e3ae345f3d3b0d371fa7e9a668c56dfe644b130c371824d02279',
     (D('9450'),D('5800'),D('743.5'),D('602')),D('10725')),
    ('hibiki','fixture-fictional-mini-super-hibiki-20261227-freezer-shop','hibiki-mrs060-orientation-v1.floorplan.json',28,
     '4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
     '4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
     'e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f',
     '1eb449c904dabac6b3b2613b69a1850dbb051cd178d5eb8a368c35bca81ba495',
     (D('11650'),D('6300'),D('743.5'),D('602')),D('12720'))]
def main():
    pa=argparse.ArgumentParser()
    pa.add_argument('--near',required=True)
    pa.add_argument('--local-original',required=True)
    pa.add_argument('--hibiki-original',required=True)
    pa.add_argument('--local-output',required=True)
    pa.add_argument('--hibiki-output',required=True)
    pa.add_argument('--candidates',required=True)
    args=pa.parse_args()
    near_hash='c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff'
    geom,extra=raw_bounds(pin(args.near,near_hash))
    rows=[]
    for name,target,file,count,origsha,a_sha,b_sha,rrsha,expected_box,expected_wall in sources:
        original=pin(getattr(args,name+'_original'),origsha)
        out=P(getattr(args,name+'_output'))
        a=pin(out/(name+'-A0-native.json'),a_sha)
        b=pin(out/(name+'-B-native.json'),b_sha)
        a1=pin(out/(name+'-A1-native.json'),a_sha)
        cand=pin(P(args.candidates)/file,b_sha)
        rr=json.loads(pin(out/(name+'-receipt.json'),rrsha))
        check(a==a1 and b==cand,'actual A0/A1/candidate identity')
        A=json.loads(a); B=json.loads(b); check(json.loads(original)==A,'original parsed identity')
        check(A['app']==B['app']=='floorplan' and A['version']==B['version']==4 and len(B['fixtures'])==count,'sample schema')
        ar=[f for f in A['fixtures'] if f['id']==target]; br=[f for f in B['fixtures'] if f['id']==target]
        check(len(ar)==len(br)==1,'fixture identity')
        fa,fb=ar[0],br[0]
        check(fa['rotation']==90 and fb['rotation']==270 and fa['assetPresetId']==fb['assetPresetId']==extra['assetId'],'orientation identity')
        fb['rotation']=90;check(A==B,'only rotation differs');fb['rotation']=270
        ab=plan(fa);bb=plan(fb)
        check(ab==bb==expected_box,'closed footprint not preserved')
        check(rr['glb']['sourceSHA']==near_hash and rr['glb']['A0A1Exact'] and rr['glb']['unchangedBinaryGeometry'] and rr['glb']['targetRotationOnly'],'prior actual GLB proof')
        for arm,sgn in zip(rr['glb']['results'],(1,-1,1)):
            v=arm['reopened'];check(abs(v['paneFrontDeltaX']*1000-sgn*323.25)<0.001 and v['triangles']==712,'pane front prior scope')
        wall=[w for w in B['walls'] if w['levelId']==fb['levelId'] and w['start']['x']==w['end']['x'] and mm(w['start']['x'])>bb[0]+bb[2] and interval(mm(w['start']['y']),mm(w['end']['y']),bb[1],bb[1]+bb[3])==bb[3]]
        check(len(wall)==1,'expected unique east wall covering closed width')
        w=wall[0]; wallX=mm(w['start']['x'])-mm(w['thickness'])/2
        check(wallX==expected_wall and w['baseOffset']==0 and w['height']>=fb['height'],'wall geometry')
        openings=[x['id'] for x in B['openings'] if x['hostWallId']==w['id']]
        check(not openings,'east wall openings need separate analysis')
        check(not B['obstacles'],'obstacles require dedicated handling')
        floor=[(f['id'],plan(f)) for f in B['fixtures'] if f['id']!=target and f['levelId']==fb['levelId'] and f['placementMode']=='floor' and f['phase']!='demolish']
        walls=[(q['id'],wallbox(q)) for q in B['walls'] if q['levelId']==fb['levelId'] and q['phase']!='demolish']
        x,y,wid,depth=bb; rear=x+wid; backGap=wallX-rear
        rearStrip=(rear,y,backGap,depth)
        rearOverlap=[{'id':i,'areaMm2':area(rearStrip,v)} for i,v in floor+walls if area(rearStrip,v)>0]
        check(not rearOverlap,'east rear stripe blocked in authored conservative AABB')
        # Rear limit is actual raw Near geometry. Painted body group minZ is 50mm forward,
        # but machine grille / exact airflow aperture is not separately tagged in this GLB.
        cabinet=rear-D('50'); cabinetGap=wallX-cabinet
        openWest=(rear-D('1262'),y-D('227'),D('1262'),depth+D('454'))
        openEast=(x,y-D('227'),D('1262'),depth+D('454'))
        openEastWallResidual=wallX-(x+D('1262'))
        westOverlaps=[{'id':i,'areaMm2':area(openWest,v)} for i,v in floor+walls if area(openWest,v)>0]
        check(not westOverlaps,'west source-only envelope overlaps')
        nearClosed=nearest_front(bb,floor+walls);nearOpen=nearest_front(openWest,floor+walls)
        check(nearClosed and nearOpen,'opposed obstacle absent')
        side=[]
        for i,box in floor:
            if interval(x,rear,box[0],box[0]+box[2])>0:
                if box[1]>=y+depth:side.append((box[1]-(y+depth),'south',i))
                elif box[1]+box[3]<=y:side.append((y-(box[1]+box[3]),'north',i))
        side.sort()
        rows.append({'scenario':name,'candidateSHA256':b_sha,'priorReceiptSHA256':rrsha,'originalSHA256':origsha,'actualA0A1SHA256':a_sha,'oneNativeRotationOnly':True,
            'closedAabbMm':bb,'frontA0':'+X','frontB':'-X','rearB':'+X', 'eastWall':{'id':w['id'],'centerlineXmm':mm(w['start']['x']),'thicknessMm':mm(w['thickness']),'solidInnerFaceXmm':wallX,'hostOpeningCount':len(openings)},
            'rearExtentBmm':rear,'paintedCabinetRearReferenceBmm':cabinet,'rearEnvelopeToWallMm':backGap,'paintedCabinetReferenceToWallMm':cabinetGap,
            'rearStripeMm':rearStrip,'rearStripeFloorAndWallOverlap':rearOverlap,'otherFloorFixtureCount':len(floor),'obstacleCount':len(B['obstacles']),
            'closedReferenceNearestWesternFaceNormalGapMm':nearClosed[0][0],'closedGapOpposingId':nearClosed[0][1],
            'openSourceBoundingWestMm':openWest,'openWestOverlaps':westOverlaps,'openEastOldMm':openEast,'oldOpenEastInnerWallResidualMm':openEastWallResidual,
            'openSourceBoundingNearestWesternFaceNormalGapMm':nearOpen[0][0],'openGapOpposingId':nearOpen[0][1],
            'nearestClosedSideFixtureGapMmIfProjectedXOverlap':side[0][0] if side else None,'nearestClosedSideFixtureId':side[0][2] if side else None,'nearestClosedSide':side[0][1] if side else None,
            'floorFixtureBBoxOnly':True,'baseboardProjectionUnknown':True,'unrecordedTrimOrServicesUnknown':True,'airflowApertureAndHeatAcceptanceUnknown':True})
    receipt={'status':'PASS_AUTHENTICATED_NATIVE_STATIC_NUMERIC_AUDIT_ONLY_INSTALLATION_HOLD','scope':'No new render or app run; source exact native A0/B/A1, prior real isolated export metadata, actual existing Near raw POSITION bounds and conservative axis-aligned plan arithmetic. Not opening sweep, airflow simulation, operational or construction verification.',
          'sourceRef':'7e57934b0ba26e01ef920a58184a66a983341307','sourceDrawing':'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf','sourceDrawingDate':'2025-03-28','documentedIntakeDirection':'front lower machine region','documentedOutletDirection':'rear lower machine region',
          'referenceFullClosedDepthMm':743.5,'drawingRearStripMm':50,'sourceOpenTotalDepthMm':1262,'sourceOpenDepthIncreaseMm':518.5,'sourceOpenSideProjectionMm':227,'source50mmIsNotMinimumClearance':True,'rawNearSHA256':near_hash,'nearRoleRawPOSITIONBounds':geom,
          'candidateAirflowClearanceFormula':'authored rear envelope to nominal wall minus actual inward trim / localized services projection, if measured; not an airflow specification',
          'rows':rows,'physicalApproved':False,'airflowApproved':False,'installationApproved':False,'routeApproved':False,'actualAppBrowser':False,'sourceOrCatalogMutation':False}
    print(json.dumps(receipt,ensure_ascii=False,indent=2,default=plain))
if __name__=='__main__':main()
