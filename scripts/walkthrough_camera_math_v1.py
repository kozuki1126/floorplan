#!/usr/bin/env python3
"""Independent source-bound W5 frame camera math; no renderer/audio/video/external execution."""
import argparse
from decimal import Decimal
from fractions import Fraction
import hashlib
import json
import math
from pathlib import Path
import sys
import walkthrough_package_preflight_v1 as preflight
import walkthrough_frame_ledger_v1 as ledger

# Same canonical source neutral view/time contract as walkthroughPlanV1.ts.
NEUTRAL={'template':'work','projection':'perspective','layers':{'spaces':True,'walls':True,'openings':True,'ceilings':False,'fixtures':True,'obstacles':True,'annotations':True,'underlays':True},'sectionBox':{'enabled':False,'minX':-1000,'maxX':1000,'minY':-1000,'maxY':1000,'minZ':-1000,'maxZ':1000},'showShadows':True,'showEdges':True,'showGrid':True,'exposure':1}
NATIVE_MAX=2*1024*1024
PROFILE='floorplan-frame-camera-math-v1'
EPS=1e-10
ROUND_DIGITS=12
class Hold(ValueError):pass
def need(v,code):
    if not v:raise Hold(code)
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def exact_json(raw,code,decimal=False):
    def pairs(items):
        d={}
        for k,v in items:need(k not in d,code);d[k]=v
        return d
    def bad(_):raise Hold(code)
    try:
        opt={'parse_int':Decimal,'parse_float':Decimal}if decimal else {}
        return json.loads(raw.decode('utf-8'),object_pairs_hook=pairs,parse_constant=bad,**opt)
    except (UnicodeError,ValueError,RecursionError)as e:raise Hold(code)from e
def semantic(a,b):
    # Compare exact decimal values rather than recanonicalizing IEEE JS number
    # spellings; JSON booleans remain distinct. -0/0 are source neutral.
    if type(a)is bool or type(b)is bool:return type(a)is type(b)and a==b
    if isinstance(a,(int,float,Decimal))and isinstance(b,(int,float,Decimal)):return Decimal(str(a))==Decimal(str(b))
    if type(a)is not type(b):return False
    if type(a)is dict:return a.keys()==b.keys()and all(semantic(a[k],b[k])for k in a)
    if type(a)is list:return len(a)==len(b)and all(semantic(x,y)for x,y in zip(a,b))
    return a==b
def native_source(native_raw,canonical_raw,raw_sha,source_sha):
    need(preflight.sha_ok(raw_sha)and preflight.sha_ok(source_sha)and 0<len(native_raw)<=NATIVE_MAX and 0<len(canonical_raw)<=NATIVE_MAX and sha(native_raw)==raw_sha and sha(canonical_raw)==source_sha,'source-byte-hash')
    raw=exact_json(native_raw,'native-json',True);canon=exact_json(canonical_raw,'canonical-source-json',True)
    need(type(raw)is dict and raw.get('app')=='floorplan'and semantic(raw.get('version'),4)and type(raw.get('project'))is dict and preflight.id_ok(raw['project'].get('id')),'native-profile')
    need('updatedAt'in raw and 'viewSettings'in raw,'native-view-time')
    normalized={**raw,'updatedAt':'1970-01-01T00:00:00.000Z','viewSettings':NEUTRAL}
    need(semantic(canon,normalized),'canonical-native-mismatch')
    # Return native parsed ordinary numbers only after exact decimal matching.
    return exact_json(native_raw,'native-json')
def native_context(doc,plan,job=None):
    need(type(doc.get('project'))is dict,'native-project')
    project=doc['project'];w=project.get('frontage');d=project.get('depth')
    need(preflight.number(w,.001,1000)and preflight.number(d,.001,1000)and project.get('id')==plan['source']['projectId'],'native-project')
    def ids(name):
        rows=doc.get(name);need(type(rows)is list and all(type(x)is dict and preflight.id_ok(x.get('id'))for x in rows),'native-'+name)
        out={x['id']:x for x in rows};need(len(out)==len(rows),'native-'+name+'-duplicate');return out
    levels=ids('levels');walls=ids('walls');openings=ids('openings');ceilings=ids('ceilings');zones=ids('zones');fixtures=ids('fixtures')
    need(levels and all(preflight.number(x.get('elevation'))and preflight.number(x.get('height'),.001,1000)for x in levels.values()),'native-level')
    for s in plan['shots']:
        need(s['levelId']in levels,'native-shot-level')
        if s['domain']=='interior':need(s['eyeHeightMm']<levels[s['levelId']]['height']*1000,'native-eye-height')
        tr=s['transition']
        if tr.get('reason')=='closed-door-reference':
            op=openings.get(tr.get('openingId'));wall=walls.get(op.get('hostWallId'))if op else None
            need(op is not None and op.get('kind')=='door'and op.get('operation')in ('sliding','swing-in','swing-out')and wall is not None and wall.get('levelId')==s['levelId']and wall.get('phase')!='demolish','native-closed-door-reference')
    coords={**preflight.AXES,'frontageM':w,'depthM':d,'levels':[{'id':k,'elevationM':v['elevation']}for k,v in levels.items()]}
    if job is not None:
        need(semantic(coords,job['coordinates']),'job-native-coordinates')
        cg=job['cg'];need(cg.get('registeredCeilingIds')==list(ceilings) and cg.get('includedCeilingIds')==(list(ceilings)if cg.get('ceilingPolicy')=='include-registered'else []) and preflight.integer(cg.get('importedFixtureCount'),0,len(fixtures)),'job-native-cg-roster')
        removed=cg.get('removedPlanningRows');need(type(removed)is list and all(type(x)is dict and x.get('zoneId')in zones for x in removed)and {x['zoneId']for x in removed if x.get('role')=='tint'}==set(zones),'job-native-zone-roster')
    return coords,{k:v['elevation']for k,v in levels.items()}
def F(v):return Fraction(str(v))
def tick(v):return int(round(v*1000))
def sample_track(track,t):
    """Exact rational authored key interpolation. t is shot-local seconds."""
    keys=track['keys'];need(F(0)<=t<=Fraction(tick(keys[-1]['timeSeconds']),1000),'sample-time')
    for a,b in zip(keys,keys[1:]):
        at=Fraction(tick(a['timeSeconds']),1000);bt=Fraction(tick(b['timeSeconds']),1000)
        if at<=t<=bt:
            u=(t-at)/(bt-at)
            if track['interpolation']=='smoothstep':u=u*u*(3-2*u)
            elif track['interpolation']!='linear':raise Hold('sample-easing')
            return {k:F(a[k])+(F(b[k])-F(a[k]))*u for k in a if k!='timeSeconds'}
    raise Hold('sample-outside-track')
def gltf_point(xmm,ymm,flmm,w,d,elevation):
    return (float(F(xmm)/1000-F(w)/2),float(F(elevation)+F(flmm)/1000),float(F(ymm)/1000-F(d)/2))
def blender_vec(v):return (v[0],-v[2],v[1])
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(v):return math.sqrt(dot(v,v))
def unit(v,code):
    n=norm(v);need(math.isfinite(n)and n>EPS,code);return tuple(x/n for x in v)
def columns_to_matrix(cols):return tuple(tuple(col[i]for col in cols)for i in range(3))
def audit_basis(right,up,back):
    need(all(abs(norm(v)-1)<=EPS for v in (right,up,back))and all(abs(dot(a,b))<=EPS for a,b in ((right,up),(right,back),(up,back)))and abs(dot(cross(right,up),back)-1)<=EPS,'camera-basis')
def quaternion(matrix):
    # Blender quaternion order WXYZ, camera local -Z looks forward, +Y up.
    a,b,c=matrix;tr=a[0]+b[1]+c[2]
    if tr>0:
        q=math.sqrt(tr+1)*2;out=(q/4,(c[1]-b[2])/q,(a[2]-c[0])/q,(b[0]-a[1])/q)
    elif a[0]>=b[1]and a[0]>=c[2]:
        q=math.sqrt(1+a[0]-b[1]-c[2])*2;out=((c[1]-b[2])/q,q/4,(a[1]+b[0])/q,(a[2]+c[0])/q)
    elif b[1]>=c[2]:
        q=math.sqrt(1+b[1]-a[0]-c[2])*2;out=((a[2]-c[0])/q,(a[1]+b[0])/q,q/4,(b[2]+c[1])/q)
    else:
        q=math.sqrt(1+c[2]-a[0]-b[1])*2;out=((b[0]-a[1])/q,(a[2]+c[0])/q,(b[2]+c[1])/q,q/4)
    out=unit(out,'camera-quaternion')
    first=next((x for x in out if abs(x)>EPS),1)
    if first<0:out=tuple(-x for x in out)
    return out
def rotate_quaternion(q,v):
    w,x,y,z=q;axis=(x,y,z);t=tuple(2*i for i in cross(axis,v));return add(add(v,tuple(w*i for i in t)),cross(axis,t))
def wrapped(yaw):
    # Output representation only, no shortest-path interpolation; +180=>-180.
    return (yaw+180)%360-180
def rounded(v):
    x=round(float(v),ROUND_DIGITS);return 0.0 if x==0 else x
def vec(v):return [rounded(x)for x in v]
def fraction_dict(f):return {'numerator':f.numerator,'denominator':f.denominator}
def frame_pose(shot,sp,job_fps,aspect,coords,elev,previous_quat):
    t=Fraction(sp['localFrame'],job_fps);p=sample_track(shot['position'],t)
    w=coords['frontageM'];d=coords['depthM'];eye=F(shot['eyeHeightMm']);level=elev[shot['levelId']]
    position=gltf_point(p['xMm'],p['yMm'],eye,w,d,level)
    aim=shot['aim']
    if aim['kind']=='target':
        target=sample_track(aim['track'],t);g_target=gltf_point(target['xMm'],target['yMm'],target['flMm'],w,d,level)
        forward=unit(sub(g_target,position),'camera-coincident-target')
        angles={'kind':'target','planTargetMmFL':vec([target['xMm'],target['yMm'],target['flMm']]),'gltfTargetM':vec(g_target),'blenderTargetM':vec(blender_vec(g_target))}
    else:
        yaw=sample_track(aim['yaw'],t)['degrees'];pitch=sample_track(aim['pitch'],t)['degrees']
        yr,pr=math.radians(float(yaw)),math.radians(float(pitch))
        forward=unit((math.sin(yr)*math.cos(pr),math.sin(pr),-math.cos(yr)*math.cos(pr)),'camera-angle')
        angles={'kind':'yaw-pitch','authoredYawUnwrappedDeg':rounded(yaw),'displayYawWrappedDeg':rounded(wrapped(yaw)),'pitchDeg':rounded(pitch)}
    # Horizon reference glTF +Y and Blender +Z. Near-vertical target poses fail
    # rather than invent roll. Authored pitch track is bounded [-89,+89].
    right=unit(cross(forward,(0.,1.,0.)),'camera-up-singular')
    up=unit(cross(right,forward),'camera-up-singular');back=tuple(-x for x in forward)
    audit_basis(right,up,back)
    br,bu,bb=map(blender_vec,(right,up,back));audit_basis(br,bu,bb)
    matrix=columns_to_matrix((br,bu,bb));q=quaternion(matrix)
    # Sign continuity is just representation of the same rotation, shot-local
    # only; not a slerp, shortest-yaw override or new interpolation policy.
    if previous_quat is not None and dot(previous_quat,q)<-EPS:q=tuple(-x for x in q)
    need(norm(sub(rotate_quaternion(q,(0.,0.,-1.)),blender_vec(forward)))<=EPS and norm(sub(rotate_quaternion(q,(0.,1.,0.)),bu))<=EPS,'camera-quaternion-axis')
    lens=shot['lens'];f=F(lens['focalLengthMm']);sensor=F(lens['sensorWidthMm']);sensor_h=sensor*aspect['height']/aspect['width']
    hf=math.degrees(2*math.atan(float(sensor/(2*f))));vf=math.degrees(2*math.atan(float(sensor_h/(2*f))))
    need(0<hf<180 and 0<vf<180 and math.isfinite(hf+vf),'camera-lens')
    return {'index':sp['index'],'shotId':shot['id'],'levelId':shot['levelId'],'localFrame':sp['localFrame'],'timeSecondsExact':fraction_dict(Fraction(sp['index'],job_fps)),'localTimeSecondsExact':fraction_dict(t),'firstFrameOfShot':sp['localFrame']==0,'transitionAtFirstFrame':shot['transition']if sp['localFrame']==0 else None,'planEyeMmFL':vec([p['xMm'],p['yMm'],eye]),'gltfEyeM':vec(position),'blenderEyeM':vec(blender_vec(position)),'gltfForward':vec(forward),'blenderForward':vec(blender_vec(forward)),'blenderUp':vec(bu),'blenderCameraBasisRows': [vec(row)for row in matrix],'blenderQuaternionWXYZ':vec(q),'aim':angles,'lens':{'sensorFit':'HORIZONTAL','focalLengthMm':rounded(f),'sensorWidthMm':rounded(sensor),'sensorHeightEquivalentMm':rounded(sensor_h),'nearClipM':rounded(F(lens['nearClipMm'])/1000),'horizontalFovDeg':rounded(hf),'verticalFovDeg':rounded(vf),'aspect':aspect,'pixelAspect':1}},q
def plan_summary(plan):
    return {'id':plan['id'],'durationSeconds':sum(tick(s['durationSeconds'])for s in plan['shots'])/1000,'frameRate':plan['frameRate'],'aspect':plan['aspect'],'shotIds':[s['id']for s in plan['shots']]}
def audit(native_raw,canonical_raw,sidecar_raw,expected_native_sha,expected_source_sha,expected_sidecar_sha,preflight_raw=None,expected_preflight_sha=None,expected_job_hash=None):
    need(preflight.sha_ok(expected_sidecar_sha)and 0<len(sidecar_raw)<=preflight.SIDECAR_MAX and sha(sidecar_raw)==expected_sidecar_sha,'sidecar-byte-hash')
    doc=native_source(native_raw,canonical_raw,expected_native_sha,expected_source_sha)
    plan=exact_json(sidecar_raw,'sidecar-json');project=doc['project']['id']
    need(type(plan)is dict and type(plan.get('source'))is dict and plan['source'].get('sha256')==expected_source_sha and plan['source'].get('projectId')==project,'sidecar-source')
    job=None
    if preflight_raw is not None:
        need(expected_preflight_sha is not None and expected_job_hash is not None,'job-receipt-required')
        try:job=ledger.job_from_receipt(preflight_raw,expected_preflight_sha,expected_job_hash)
        except ledger.Hold as e:raise Hold('job-'+str(e))from e
        need(job['sidecarSha256']==expected_sidecar_sha and semantic(job['source'],plan['source']),'job-sidecar-source')
    else:need(expected_preflight_sha is None and expected_job_hash is None,'source-mode-no-job')
    # Reuse the previous strict offline plan validator, including bounded keys,
    # exact frame-aligned cuts, unwrapped yaw and shot domains.
    source_levels=doc.get('levels')
    need(type(source_levels)is list and all(type(x)is dict and preflight.id_ok(x.get('id'))for x in source_levels),'native-level')
    initial_levels={x['id']:x.get('elevation')for x in source_levels}
    try:schedule,count=preflight.plan_schedule(plan,plan_summary(plan),initial_levels,expected_source_sha,project)
    except preflight.Hold as e:raise Hold('plan-'+str(e))from e
    coords,elev=native_context(doc,plan,job)
    if job is not None:
        need(job['frameRate']==plan['frameRate']and job['frameCount']==count and semantic(job['shots'],schedule),'job-schedule')
        st=job['settings'];need(st['width']*plan['aspect']['height']==st['height']*plan['aspect']['width'],'job-lens-aspect')
    fps=plan['frameRate'];frames=[];previous=None
    for s,interval in zip(plan['shots'],schedule):
        # No state, easing, quaternion sign reference or interpolation across cuts.
        previous=None
        for i in range(interval['firstFrame'],interval['endFrameExclusive']):
            sp={'index':i,'localFrame':i-interval['firstFrame']}
            pose,previous=frame_pose(s,sp,fps,plan['aspect'],coords,elev,previous);frames.append(pose)
    need(len(frames)==count and all(row['index']==i for i,row in enumerate(frames)),'camera-frame-coverage')
    identity={'schema':PROFILE,'scope':'job-bound-math-only'if job is not None else 'source-math-only-no-package-admission','source':plan['source'],'nativeRawSha256':expected_native_sha,'canonicalSourceSha256':expected_source_sha,'sidecarSha256':expected_sidecar_sha,'jobFingerprintSha256':expected_job_hash,'preflightReceiptSha256':expected_preflight_sha,'coordinates':coords,'frameRate':fps,'frameCount':count,'frameRange':[0,count],'shotIntervals':schedule,'outputResolution':[job['settings']['width'],job['settings']['height']]if job else None,'profiles':{'timeline':'zero-based half-open frame, exact local/global rational seconds, hard cuts never interpolated','interpolation':'linear or smoothstep per independent authored track, rational time and value arithmetic; yaw unwrapped numerical, display [-180,180) only','axes':'plan local X right/Y down/FL mm -> glTF (X=planX/1000-W/2,Y=elevation+FL/1000,Z=planY/1000-D/2) -> Blender rotate +90deg X: (X,-Z,Y)','orientation':'world-up +Y glTF/+Z Blender, camera local -Z forward +Y up, WXYZ quaternion sign continuity within shot only; no slerp/shortest-turn substitution; each frame pose authoritative','rounding':'float trig/basis audited 1e-10 before output rounded to 12 decimals; no cross-platform byte reproducibility certification'},'packageAdmission':False,'rendererAdmission':False,'videoAdmission':False,'audio':'none','video':'none','limitations':['collision not assessed','door reference identity checked, physical pose/state not assessed','geometry quality and camera occlusion not assessed','render quality not assessed','renderer execution admission false']}
    # Hash the exact pose rows and context including job/source; never a new
    # renderer-receipt or change to the immutable job fingerprint.
    frame_sha=sha(canonical(frames));return {'terminal':'CAMERA_MATH_PASS_RENDER_BLOCKED'if job is not None else 'SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'poseSetSha256':sha(canonical({'identity':identity,'framesSha256':frame_sha})),'framesSha256':frame_sha,'identity':identity,'frames':frames}
def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--mode',choices=['job','source-math-only'],required=True);p.add_argument('--native-json',type=Path,required=True);p.add_argument('--canonical-source-json',type=Path,required=True);p.add_argument('--sidecar',type=Path,required=True)
    p.add_argument('--expected-native-json-sha256',required=True);p.add_argument('--expected-source-sha256',required=True);p.add_argument('--expected-sidecar-sha256',required=True)
    p.add_argument('--preflight',type=Path);p.add_argument('--expected-preflight-sha256');p.add_argument('--expected-job-fingerprint')
    a=p.parse_args(argv)
    try:
        needed=(a.preflight is not None,a.expected_preflight_sha256 is not None,a.expected_job_fingerprint is not None)
        need(all(needed)if a.mode=='job'else not any(needed),'mode-job-receipt')
        out=audit(ledger.safe_read(a.native_json,NATIVE_MAX),ledger.safe_read(a.canonical_source_json,NATIVE_MAX),ledger.safe_read(a.sidecar,preflight.SIDECAR_MAX),a.expected_native_json_sha256,a.expected_source_sha256,a.expected_sidecar_sha256,ledger.safe_read(a.preflight,ledger.RECEIPT_MAX)if a.preflight else None,a.expected_preflight_sha256,a.expected_job_fingerprint)
        print(json.dumps(out,ensure_ascii=False,separators=(',',':'),allow_nan=False));return 0
    except (Hold,ledger.Hold,preflight.Hold) as e:issue=str(e)
    except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,ArithmeticError):issue='malformed-or-unreadable-input'
    print(json.dumps({'terminal':'HOLD','issue':issue,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'audio':'none','video':'none'}));return 1
if __name__=='__main__':raise SystemExit(main())
