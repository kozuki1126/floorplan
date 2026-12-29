"""Isolated archival reference only; never imports normal catalog or mutates a project."""
import hashlib,json,sys
from pathlib import Path
BASE=Path(__file__).parent
SHA={
'near':'96ff958b81388e2e77bd832c9d9c4416ebcdbb02cb306e4c876355bf498e19ad',
'mid':'d93c7e4e276a020f40c5059c043d838e3a7ca805e6a6712bebaeab0df5c68894',
'far':'9f46e88100a9414cc90df963fe6e33fe3b589ddeb4338fe9429d77bdf7b2d4d6'}
RAW='e2b7e5f0234f34d8a472835e4870b8f0b85e97af1ee19917239d7ab61c2e5f3c'
ARCH='8a389a16f900e5b46675635758cbd36aab58067df2c584e5dd5e0d0bf0e50379'
NATIVE='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
GATES={'registry':False,'nativePlacement':False,'renderAdmission':False,'estimate':False,'installation':False,'operation':False,'foodPresentation':False}
def digest(bs):return hashlib.sha256(bs).hexdigest()
def validate(d,raw,lods):
    if d['identity']!='SDRS TSR-B090XB' or d['mode']!='isolated-reference-only' or d['nativeAssetPresetId'] is not None: raise ValueError('identity/mode')
    if d['archiveSHA256']!=ARCH or d['rawSHA256']!=RAW or digest(raw)!=RAW: raise ValueError('archive/raw identity')
    if d['lodSHA256']!=SHA or set(lods)!=set(SHA) or any(digest(lods[k])!=SHA[k] for k in SHA): raise ValueError('LOD identity')
    if d['nominalWdhMm']!=[900,493,1000] or d['triangles']!=[1960,1440,488] or d['draws']!=[5,5,5]: raise ValueError('closed static reference dimensions')
    if d['visual']!='HOLD' or d['admission']!=GATES: raise ValueError('admission cannot be enabled')
    return {'status':'PASS_ISOLATED_REFERENCE_IDENTITY_ONLY','lods':list(SHA),'nominalWdhMm':d['nominalWdhMm'],'visual':'HOLD','nativeMutation':False}
def overlap(a,b):
    return [round(max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])),6),round(max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])),6)]
def rect(f): return [round(f[k]*1000,6) for k in ('x','y','width','depth')]
def trial(native_bytes):
    if digest(native_bytes)!=NATIVE: raise ValueError('wrong native provenance')
    p=json.loads(native_bytes)
    out=[]
    for label,a in [('old reservation centered',[350,3928.5,900,493]),('old archive position',[350,4650,900,493])]:
        collisions=[]
        for f in p['fixtures']:
            if f.get('placementMode','floor')!='floor':continue
            # Native source 0/180 for fixtures around candidate. For arbitrary rotated fixtures, reject if near candidate.
            r=rect(f); rot=f.get('rotation',0)%360
            if rot in (90,270):
                r=[r[0]+(r[2]-r[3])/2,r[1]+(r[3]-r[2])/2,r[3],r[2]]
            elif rot not in (0,180): raise ValueError('arbitrary rotation unsupported')
            o=overlap(a,r)
            if min(o)>0: collisions.append({'fixture':f['id'],'overlapMm':o})
        zones=[{'id':z['id'],'kind':z['kind'],'intersectionMm':overlap(a,rect(z))} for z in p['zones'] if min(overlap(a,rect(z)))>0]
        out.append({'trial':label,'closedRectMm':a,'floorFixtureAabbOverlaps':collisions,'intersectingZones':zones,'rearAccessToward':'decreasing planY (hypothetical rotation0)','rearDistanceToKitchenWallCenterlineMm':a[1]-3250,'operationAndService':'HOLD: no source numeric access dimension; native circulation, ventilation, electrical, adjustment, drains unqualified','admitted':False})
    return {'sourceNativeSHA256':NATIVE,'fixtures':len(p['fixtures']),'planningReferencePresent':'planningReference' in p,'status':'HOLD_UNPLACED_REFERENCE_NOT_NATIVE','trials':out}
def data():
    d=json.loads((BASE/'reference-descriptor.json').read_text())
    raw=(BASE/'reverify-raw.json').read_bytes()
    lods={k:(BASE/'run-v001'/f'tsr-b090xb-{k}.glb').read_bytes() for k in SHA}
    return d,raw,lods
if __name__=='__main__':
    print(json.dumps({'descriptor':validate(*data()),'placementTrial':trial(Path(sys.argv[1]).read_bytes())},ensure_ascii=False,indent=2))
