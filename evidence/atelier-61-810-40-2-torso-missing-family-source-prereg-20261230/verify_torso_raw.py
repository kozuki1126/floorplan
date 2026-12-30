"""Future independent raw GLB probe for private torso candidate. Not executed.
Uses Python stdlib only, no Blender. No layout/admission claim.
"""
import pathlib,struct,math,json,hashlib,argparse,collections
P=pathlib.Path
def need(ok,msg):
    if not ok:raise ValueError(msg)
H=lambda b:hashlib.sha256(b).hexdigest()
I=(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)
def matmul(a,b):return tuple(sum(a[k*4+i]*b[j*4+k]for k in range(4))for j in range(4)for i in range(4))
def node_mat(n):
    if 'matrix'in n:return tuple(n['matrix'])
    x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0])
    return ((1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,
            (2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,
            (2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,tx,ty,tz,1)
def point(m,p):return tuple(sum(m[k*4+i]*p[k]for k in range(3))+m[12+i]for i in range(3))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def minus(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def bounds(v):return [[min(p[k]for p in v)*1000 for k in range(3)],[max(p[k]for p in v)*1000 for k in range(3)]]
def probe(path,h,lod):
    raw=path.read_bytes();magic,ver,total,length,kind=struct.unpack_from('<4sIIII',raw)
    need(magic==b'glTF' and ver==2 and total==len(raw)and kind==0x4e4f534a,'header')
    j=json.loads(raw[20:20+length]);bn,bt=struct.unpack_from('<II',raw,20+length)
    need(bt==0x004e4942 and 28+length+bn==len(raw),'BIN closure')
    data=raw[28+length:]
    need(len(j.get('buffers',[]))==1 and not j.get('images') and not j.get('textures')and not any('uri'in b for b in j['buffers']),'embedded untextured')
    def access(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
        need(not a.get('sparse')and not a.get('normalized')and v.get('buffer',0)==0,'strict accessor')
        fmt,size={5126:('f',4),5125:('I',4),5123:('H',2),5121:('B',1)}[a['componentType']]
        width={'SCALAR':1,'VEC3':3}[a['type']];stride=v.get('byteStride',size*width)
        offset=v.get('byteOffset',0)+a.get('byteOffset',0)
        need(stride>=size*width and offset+(a['count']-1)*stride+size*width<=v.get('byteOffset',0)+v['byteLength'] and offset+(a['count']-1)*stride+size*width<=len(data),'accessor bounds')
        return [struct.unpack_from('<'+fmt*width,data,offset+i*stride)for i in range(a['count'])]
    roles={};visited=set();all_materials=set()
    def visit(i,parent):
        need(i not in visited,'single scene hierarchy');visited.add(i)
        n=j['nodes'][i];m=matmul(parent,node_mat(n))
        if 'mesh'in n:
            name=n.get('name','')
            key=next((k for k,s in [('base','Base plate'),('collar','Decorative pole collar'),('pole','Visible 22mm stand pipe'),('body','Unclothed arm-free')]if name.startswith(s)),None)
            need(key is not None and key not in roles,'exact role unique')
            ps=j['meshes'][n['mesh']]['primitives'];need(len(ps)==1,'one draw per role')
            p=ps[0];need(p.get('mode',4)==4,'triangles');all_materials.add(p['material'])
            xyz=access(p['attributes']['POSITION']);norm=access(p['attributes']['NORMAL']);inds=[q[0]for q in access(p['indices'])]
            need(len(inds)%3==0 and max(inds)<len(xyz),'index bounds')
            verts=[point(m,q)for q in xyz];need(all(math.isfinite(c)for q in verts for c in q),'finite')
            tris=[tuple(inds[k:k+3])for k in range(0,len(inds),3)]
            edges=collections.Counter();adj=collections.defaultdict(set);vol=0
            for tri in tris:
                a,b,c=(verts[k]for k in tri);nrm=cross(minus(b,a),minus(c,a))
                need(dot(nrm,nrm)>4e-24,'triangle degeneracy')
                vol+=dot(a,cross(b,c))/6
                weld=[tuple(round(x,6)for x in verts[k])for k in tri]
                need(len(set(weld))==3,'weld degenerate')
                for x,y in zip(weld,weld[1:]+weld[:1]):
                    edges[tuple(sorted((x,y)))]+=1;adj[x].add(y);adj[y].add(x)
            need(all(v==2 for v in edges.values())and vol>0,'watertight mesh shell topology only')
            seen=set();stack=[next(iter(adj))]
            while stack:
                q=stack.pop()
                if q not in seen:seen.add(q);stack.extend(adj[q]-seen)
            need(len(seen)==len(adj),'single connected role')
            roles[key]={'verts':verts,'xyz':xyz,'norm':norm,'indices':inds,'bounds':bounds(verts),'triangles':len(tris),
                        'geometrySignature':H(json.dumps([xyz,norm,inds],separators=(',',':')).encode())}
        for c in n.get('children',[]):visit(c,m)
    for i in j['scenes'][j['scene']]['nodes']:visit(i,I)
    need(set(roles)=={'base','collar','pole','body'}and len(all_materials)==2,'role/material closure')
    need(any(q.get('extras',{}).get('assetId')=='storeexpress-61-810-40-2-pp-black-torso-approx-reference'and q.get('extras',{}).get('nativePlacementAllowed')is False and q.get('extras',{}).get('heightPoseMm')==h and q.get('extras',{}).get('lod')==lod for q in j['nodes']),'exact private extras')
    def span(k):return [b-a for a,b in zip(*roles[k]['bounds'])]
    def close(a,b):return abs(a-b)<=.1
    need(close(span('base')[0],300)and close(span('base')[2],300)and close(span('body')[1],840)and close(span('pole')[0],22)and close(span('pole')[2],22),'source dims')
    lo=min(q['bounds'][0][1]for q in roles.values());hi=max(q['bounds'][1][1]for q in roles.values())
    need(close(lo,0)and close(hi,h),'height pose/base contact')
    lower=h-840;tol=.02 if lod=='far'else .01
    body=roles['body']['verts'];sections=[]
    for z,target in [(285,870),(450,610),(620,840),(745,None)]:
        pts=set((round(x*1000,4),round(k*1000,4))for x,y,k in body if abs(y*1000-(lower+z))<.02)
        need(len(pts)=={'near':32,'mid':20,'far':12}[lod],'exact circumference station vertices')
        if target:
            center=(sum(x for x,k in pts)/len(pts),sum(k for x,k in pts)/len(pts));q=sorted(pts,key=lambda p:math.atan2(p[1]-center[1],p[0]-center[0]))
            length=sum(math.hypot(x[0]-y[0],x[1]-y[1])for x,y in zip(q,q[1:]+q[:1]))
            need(abs(length-target)/target<=tol,'circumference bound');sections.append({'zMm':z,'sourceCmm':target,'actualPolylineCmm':length,'relativeError':abs(length-target)/target})
        else:need(close(max(x for x,z in pts)-min(x for x,z in pts),390),'shoulder width source')
    tri=sum(q['triangles']for q in roles.values());need(tri<={'near':4000,'mid':2500,'far':500}[lod],'tri budget')
    return {'sha256':H(raw),'hMm':h,'lod':lod,'bodySignature':roles['body']['geometrySignature'],'baseSignature':roles['base']['geometrySignature'],'collarSignature':roles['collar']['geometrySignature'],'triangles':tri,'sections':sections,'bounds':{k:q['bounds']for k,q in roles.items()},'proxyDepthNotManufacturerVerified':True}
def main():
    p=argparse.ArgumentParser();p.add_argument('--root',type=P,required=True);a=p.parse_args()
    need(a.root.name=='torso-61-810-40-2-private-v001-actual' and not (a.root/'independent-source-geometry.json').exists(),'fresh isolated receipt')
    rows=[]
    try:
        for lod in ('near','mid','far'):
            subset=[probe(a.root/f'torso-h{h}-{lod}.glb',h,lod)for h in(1100,1400,1700)]
            for k in('bodySignature','baseSignature','collarSignature','triangles'):need(len({r[k]for r in subset})==1,'same geometry across height presets '+k)
            rows.extend(subset)
        result={'terminal':'PASS_PRIVATE_TORSO_DIMENSION_AND_TOPOLOGY_ONLY','rows':rows,'actualSupportAndStability':False,'actualAdjustmentAndInsertion':False,'qualityAdmission':False,'nativePlacementAdmission':False}
    except Exception as e:result={'terminal':'HOLD_PRIVATE_TORSO_RAW','rows':rows,'error':repr(e)}
    with (a.root/'independent-source-geometry.json').open('x')as f:json.dump(result,f,indent=2);f.write('\n')
    print(result['terminal']);return int(result['terminal'].startswith('HOLD'))
if __name__=='__main__':raise SystemExit(main())
