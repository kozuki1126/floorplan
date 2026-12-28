"""Strict independent raw GLB source comparison. No Blender dependency.
python verify.py OUTPUT_DIR
"""
import json, struct, pathlib, sys, collections, hashlib, math
from geometry import geometry, check
root=pathlib.Path(sys.argv[1]); assert root.is_dir()
def sha(data):return hashlib.sha256(data).hexdigest()
def read(p):
    b=p.read_bytes();magic,version,n=struct.unpack_from('<4sII',b);assert (magic,version,n)==(b'glTF',2,len(b));chunks={};i=12
    while i<len(b):
        n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in chunks;chunks[k]=b[i:i+n];i+=n
    assert set(chunks)=={b'JSON',b'BIN\x00'} and i==len(b)
    return b,json.loads(chunks[b'JSON']),chunks[b'BIN\x00']
def accessor(d,bin,idx):
    a=d['accessors'][idx];v=d['bufferViews'][a['bufferView']]
    fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];size=struct.calcsize('<'+fmt*k)
    assert 'sparse' not in a and v.get('buffer',0)==0
    o=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size)
    assert o+(a['count']-1)*stride+size<=len(bin)
    return [struct.unpack_from('<'+fmt*k,bin,o+i*stride) for i in range(a['count'])]
def key(p):
    return tuple(round(x,3) for x in p)
def triangle(v):
    a,b,c=map(key,v)
    return min((a,b,c),(b,c,a),(c,a,b))
results=[]
for lod in ('near','mid','far'):
    p=root/(lod+'.glb');raw,d,bin=read(p);assert len(raw)<=1048576
    assert len(d['scenes'])==1 and len(d['nodes'])==1 and len(d['meshes'])==1
    no=d['nodes'][0];assert no.get('mesh')==0 and not any(k in no for k in ['children','matrix','translation','rotation','scale'])
    assert not d.get('animations') and all('uri' not in x for x in d['buffers'])
    assert not d.get('skins') and len(d.get('materials',[]))==(1 if lod=='far' else 2)
    primitives=d['meshes'][0]['primitives'];assert len(primitives)==(1 if lod=='far' else 2)
    sourcev,sourcef=geometry(lod);expect=collections.Counter(triangle([sourcev[i] for i in tri]) for tri in sourcef)
    actual=collections.Counter();pt=[];roles=[]
    for pr in primitives:
        assert pr.get('mode',4)==4 and 'indices' in pr
        attr=pr['attributes'];assert 'POSITION' in attr and 'NORMAL' in attr
        v=[(x*1000,-z*1000,y*1000) for x,y,z in accessor(d,bin,attr['POSITION'])]
        ns=accessor(d,bin,attr['NORMAL']);assert len(ns)==len(v) and all(abs(math.hypot(*n)-1)<1e-5 for n in ns)
        ind=[i[0] for i in accessor(d,bin,pr['indices'])];assert len(ind)%3==0
        for i in range(0,len(ind),3):
            snapped=[]
            for j in ind[i:i+3]:
                q=min(sourcev,key=lambda p:math.dist(v[j],p));assert math.dist(v[j],q)<.0001,(lod,v[j],q)
                snapped.append(q)
            actual[triangle(snapped)]+=1
            a,b,c=[v[j] for j in ind[i:i+3]];u=[b[k]-a[k] for k in range(3)];w=[c[k]-a[k] for k in range(3)]
            cross=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);L=math.hypot(*cross);assert L>0
            for j in ind[i:i+3]:
                nx,ny,nz=ns[j];n=(nx,-nz,ny);assert sum(a*b for a,b in zip(n,cross))/L>.99999
        pt.extend(v)
        if lod!='far':
            uv=accessor(d,bin,attr['TEXCOORD_0']);assert len(uv)==len(v) and all(math.isfinite(a) for xy in uv for a in xy)
            assert max(x for x,y in uv)-min(x for x,y in uv)>.5
        roles.append(d['materials'][pr['material']]['name'])
    assert expect==actual,(lod,len(expect-actual),len(actual-expect))
    lo=[min(p[k] for p in pt) for k in range(3)];hi=[max(p[k] for p in pt) for k in range(3)]
    assert all(abs(a-b)<.001 for a,b in zip([hi[k]-lo[k] for k in range(3)],[400,250,35])) and abs(lo[2])<.001
    imgs=d.get('images',[]);expected=set() if lod=='far' else {sha((root/'AUTHORED-weave-floor-srgb.png').read_bytes()),sha((root/'AUTHORED-weave-wall-srgb.png').read_bytes())}
    found=set()
    for im in imgs:
        assert im.get('mimeType')=='image/png' and 'uri' not in im
        v=d['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);found.add(sha(bin[o:o+v['byteLength']]))
    assert found==expected and len(imgs)==len(expected),(found,expected)
    assert set(roles)==({'black_pp_approx_far'} if lod=='far' else {'woven_pp_floor_approx','woven_pp_wall_approx'})
    for m in d['materials']:
        assert m.get('alphaMode','OPAQUE')=='OPAQUE' and 'extensions' not in m
        pp=m['pbrMetallicRoughness'];assert abs(pp.get('roughnessFactor',1)-.62)<1e-6 and pp.get('metallicFactor',1)==0
        assert ('baseColorTexture' in pp)==(lod!='far')
    results.append(dict(lod=lod,sha256=sha(raw),bytes=len(raw),triangles=sum(actual.values()),draws=len(primitives),boundsMM=[lo,hi],textureSha=sorted(found),roles=roles,static=check(lod)))
receipt=dict(terminal='PASS_RAW_BB4025BK_NOMINAL_EXTERNAL_APPROX_ONLY_NOT_VISUAL_OR_ADOPTED',results=results,scope='not measured internal geometry, exact weave/finish, physical support, food, load, hygiene, placement or registry')
print(json.dumps(receipt,indent=2))
