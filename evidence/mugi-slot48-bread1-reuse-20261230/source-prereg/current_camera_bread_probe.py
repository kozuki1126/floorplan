"""Source-only future slot48 bread V2 materialization/probe adapter. No main, no dispatch.
Called only after resource gate, fresh original slot48 probe and explicit local permit.
Uses immutable original driver (loaded as a module), existing props module, and an independent new BVH.
"""
import hashlib, math
from pathlib import Path
from types import SimpleNamespace

H=lambda b:hashlib.sha256(b).hexdigest()
HOSTS=tuple('fixture-fictional-bakery-mugi-20261227-'+s for s in ('bread-b','bread-c'))
RAW='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
NATIVE='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
GRAPH='81ebc4ea112ddaf268776a9d039b677aca5a8c9a14d450824b6dc573b750e383'
CONFIG='ff62cd6487eb915ebf5bcefb5f56452e701908dcfe2284362804048363857e27'
MASK='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59'
PREV='aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc'
DRIVER_GIT='5c7bfd52a6e3eaadc0cb860ca241d41f4827f846'
PROPS='4c7610a0908b8c19acb36e8ccc582d0af06e89c9dd3d6c41c113e13baa53fab9'
STATIC='2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'
NAME_PREFIX='CG_ONLY_BREAD_REFERENCE_'
def need(ok,msg):
    if not ok: raise ValueError(msg)
def gitblob(p):
    b=Path(p).read_bytes()
    return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()

def current_camera_probe(scene,frame,driver,propsmod,original_owner,original_mask,
                         historical_bread_receipt,raw_path,native_path,owner_fn):
    """No rendering/writes, returns live isolated dressing + fresh masks/receipt.
    On exception caller must terminate isolated scene, retain HOLD; no retries.
    """
    import bpy, numpy as np, json
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from bpy_extras.object_utils import world_to_camera_view
    need(gitblob(driver.__file__)==DRIVER_GIT,'driver pin')
    need(H(Path(propsmod.__file__).read_bytes())==PROPS and H(propsmod.RECEIPT.read_bytes())==STATIC,'prop source pins')
    need(H(Path(raw_path).read_bytes())==RAW and H(Path(native_path).read_bytes())==NATIVE,'raw/native pin')
    need(H(Path(historical_bread_receipt).read_bytes())==PREV,'prior receipt pin')
    prior=json.loads(Path(historical_bread_receipt).read_bytes())
    previous=prior['sourceMasks']['rows']
    need(prior['terminal']=='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW' and prior['rawSHA']==RAW and prior['nativeSourceSHA']==NATIVE and len(previous)==32,'prior source identity')
    need(H(driver.canon(driver.config(scene,frame)))==CONFIG and driver.source_graph(scene)==GRAPH,'original graph/config')
    need(original_mask.shape==(720,1280) and original_mask.dtype==np.dtype('<i2') and H(original_mask.tobytes())==MASK,'original current mask')
    need(original_owner['maskSha256']==MASK and original_owner['triangles']==102162,'original owner receipt')
    names=original_owner['ownerNames']; ids={n:i for i,n in enumerate(names)}
    need([int((original_mask==ids[n]).sum()) for n in (*HOSTS,'fixture-fictional-bakery-mugi-20261227-cash')]==[39020,16223,22742],'host counts')
    initial=tuple(scene.objects)
    need(not any(o.name.startswith(NAME_PREFIX) for o in initial),'preexisting prop')
    def ancestor(o,k):
        while o:
            if k in o:return o[k]
            o=o.parent
        return None
    def bvh(objects):
        verts=[];tris=[];owners=[]
        for o in sorted(objects,key=lambda x:x.name):
            if o.type!='MESH':continue
            need(not o.hide_render,'hidden source or prop')
            m=o.data;m.calc_loop_triangles();off=len(verts)
            verts.extend(tuple(o.matrix_world@v.co) for v in m.vertices)
            for t in m.loop_triangles:
                tris.append(tuple(off+k for k in t.vertices));owners.append(o)
        return BVHTree.FromPolygons(verts,tris,all_triangles=True),owners
    src,srcobj=bvh(initial)
    need(len(srcobj)==102162,'source triangles')
    C,props,rows=propsmod.build(scene,src,srcobj,ancestor)
    need(rows==previous and len(props)==len(rows)==32 and len({r['id'] for r in rows})==32,'deterministic prop materialization')
    need({r['host'] for r in rows}==set(HOSTS) and all(sum(r['host']==n for r in rows)==16 for n in HOSTS),'exact targets')
    need(sum(r['triangles'] for r in rows)==4192 and sum(len(r['supportRayDistancesMm']) for r in rows)==288,'budget/support')
    def guard():
        now=tuple(o for o in scene.objects if o not in props)
        need(set(now)==set(initial) and driver.source_graph(SimpleNamespace(objects=now))==GRAPH,'non-target geometry/material/image links')
        need(H(driver.canon(driver.config(scene,frame)))==CONFIG,'original camera/rig/config')
        need(H(Path(raw_path).read_bytes())==RAW and H(Path(native_path).read_bytes())==NATIVE,'raw/native unchanged')
    guard()
    pb,po=bvh(props);rowid={r['id']:i for i,r in enumerate(rows)}
    # Independent combined BVH tests against the original and separate prop BVHs per pixel.
    combined,co=bvh((*initial,*props))
    original_new=np.full((720,1280),-1,dtype='<i2')
    mask=np.full((720,1280),-1,dtype='<i2')
    cam=scene.camera;eye=cam.matrix_world.translation;rot=cam.matrix_world.to_quaternion()
    f=rot@Vector((0,0,-1));rt=rot@Vector((1,0,0));up=rot@Vector((0,1,0))
    t=36/(2*24);u=t*720/1280
    for y in range(720):
        for x in range(1280):
            ray=(f+rt*((2*(x+.5)/1280-1)*t)+up*((1-2*(y+.5)/720)*u)).normalized()
            a=src.ray_cast(eye,ray,100);b=pb.ray_cast(eye,ray,100);c=combined.ray_cast(eye,ray,100)
            oid='world' if a[2] is None else owner_fn(srcobj[a[2]])
            original_new[y,x]=ids[oid]
            nearest=b[2] is not None and (a[2] is None or b[3]<a[3]-1e-6)
            if b[2] is not None and a[2] is not None:need(abs(b[3]-a[3])>1e-6,'ambiguous prop/source hit')
            if nearest:
                need(c[2] is not None and co[c[2]].name==po[b[2]].name,'independent combined owner mismatch')
                mask[y,x]=rowid[po[b[2]].name]
            else:
                actual='world' if c[2] is None else owner_fn(co[c[2]])
                need(actual==oid,'non-target combined owner mismatch')
    need(np.array_equal(original_new,original_mask),'original replay')
    counts=np.bincount(mask[mask>=0],minlength=32)
    visible=counts>=16
    projection=[]
    for o,r in zip(props,rows):
        corners=[world_to_camera_view(scene,cam,o.matrix_world@Vector(c)) for c in o.bound_box]
        need(all(math.isfinite(v) for q in corners for v in q),'projection finite')
        front=all(.05<q.z<100 for q in corners)
        xmin,xmax=min(q.x for q in corners),max(q.x for q in corners)
        ymin,ymax=min(q.y for q in corners),max(q.y for q in corners)
        intersect=front and xmin<=1 and xmax>=0 and ymin<=1 and ymax>=0
        need(counts[rowid[o.name]]==0 or intersect,'prop owner outside projection')
        projection.append({'id':o.name,'boxNDC':[xmin,ymin,xmax,ymax],'front':front,'intersects':intersect})
    byhost={n:[i for i,r in enumerate(rows) if r['host']==n] for n in HOSTS}
    byrole={n:[i for i,r in enumerate(rows) if r['role']==n] for n in ('round_roll','elongated_loaf','paper_sleeve')}
    overwritten={n:int(((mask>=0)&(original_mask==i)).sum()) for n,i in ids.items()}
    protected={n:v for n,v in overwritten.items() if n.startswith('fixture-') and n not in HOSTS}
    gates={'noOtherFixtureFirstHitOverride':not any(protected.values()),
           'propPixels':int(counts.sum())>=2400,'distinctProps':int(visible.sum())>=20,
           'eachHostVisible':all(int(visible[v].sum())>=6 for v in byhost.values()),
           'eachHostPixels':all(int(counts[v].sum())>=400 for v in byhost.values()),
           'eachRoleVisible':all(int(visible[v].sum())>=3 for v in byrole.values())}
    guard()
    receipt={'scope':'private CG-only current-camera primary-ray probe, not rendered pixels or placement','counts':counts.tolist(),'gates':gates,
             'propProjection':projection,'originalOwnerReplayed':True,'overwrittenOriginalOwners':overwritten,
             'visibleByHost':{n:int(visible[v].sum()) for n,v in byhost.items()},
             'pixelsByHost':{n:int(counts[v].sum()) for n,v in byhost.items()},
             'visibleByRole':{n:int(visible[v].sum()) for n,v in byrole.items()},
             'sourceRows':rows,'propMaskSHA':H(mask.tobytes()),'sourceMaskSHA':MASK,
             'terminal':'PASS_SLOT48_BREAD_SOURCE_MASK_ONLY' if all(gates.values()) else 'HOLD_SLOT48_BREAD_SOURCE_MASK'}
    return C,props,mask,receipt,guard
