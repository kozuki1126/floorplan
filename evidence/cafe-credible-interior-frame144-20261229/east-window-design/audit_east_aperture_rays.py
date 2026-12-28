#!/usr/bin/env python3
"""New native B finite axis-normal rough opening ray gate; actual GLB only, no optics."""
import argparse,hashlib,json,struct
from pathlib import Path
import numpy as np
CENTERS=[3800,5031,6469,7906,9344,10781]
IDS=[f'opening-fictional-cafe-east-court-v1-fixed-{i:02}'for i in range(1,7)]
def require(v,m):
    if not v:raise ValueError(m)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('glb');ap.add_argument('supervisor');a=ap.parse_args()
    raw=Path(a.glb).read_bytes();r=json.loads(Path(a.supervisor).read_bytes());sha=hashlib.sha256(raw).hexdigest()
    require(r['terminal']=='EAST_COURT_RAW_DISCOVERY_ONLY_NOT_ADMITTED'and r['mode']=='b-passive'and r['outputSha']==sha,'B terminal and exact current output')
    h=struct.unpack_from('<III',raw);require(h==(0x46546c67,2,len(raw)),'header')
    n,t=struct.unpack_from('<II',raw,12);require(t==0x4e4f534a,'json chunk');j=json.loads(raw[20:20+n])
    b,k=struct.unpack_from('<II',raw,20+n);require(k==0x004e4942 and 28+n+b==len(raw),'bin chunk');buf=raw[28+n:]
    nodes=j['nodes'];parents={}
    for i,node in enumerate(nodes):
        for ch in node.get('children',[]):require(ch not in parents,'unique parent');parents[ch]=i
    wm={}
    def world(i):
        if i not in wm:
            node=nodes[i];require(not any(k in node for k in ('translation','rotation','scale')),'matrix-only');m=np.array(node.get('matrix',np.eye(4).flatten().tolist())).reshape(4,4).T;wm[i]=world(parents[i])@m if i in parents else m
        return wm[i]
    def lineage(i):
        e={}
        for k in reversed(list(ancestors(i))):e.update(nodes[k].get('extras',{}))
        return e
    def ancestors(i):
        yield i
        while i in parents:i=parents[i];yield i
    def access(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
        typ={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];dim={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        require('sparse'not in a and v.get('buffer',0)==0,'dense')
        s=np.dtype(typ).itemsize;return np.ndarray((a['count'],dim),dtype=typ,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dim*s),s)).copy()
    boxes=[];line_count=0
    for i,node in enumerate(nodes):
        if 'mesh'not in node:continue
        e=lineage(i)
        for p in j['meshes'][node['mesh']]['primitives']:
            mode=p.get('mode',4)
            if mode==1:line_count+=1;continue
            require(mode==4,'unexpected primitive');q=access(p['attributes']['POSITION']);idx=access(p['indices']).ravel()if 'indices'in p else np.arange(len(q));require(len(idx)%3==0,'index')
            pts=(world(i)@np.c_[q,np.ones(len(q))].T).T[:,:3];tri=pts[idx].reshape(-1,3,3)
            lo=tri.min(axis=1);hi=tri.max(axis=1);mask=(hi[:,0]>=3.9)&(lo[:,0]<=5.3)
            if not np.any(mask):continue
            m=j['materials'][p['material']];owner=e.get('sourceOpeningId');pane=owner in IDS and m.get('alphaMode')=='BLEND'and 'KHR_materials_transmission'in m.get('extensions',{})
            shell=e.get('exteriorShellSolid') is True and e.get('shellEdgeIndex')==1
            boxes.append((tri[mask],i,owner,pane,shell))
    def rays(station,fl):
        z=station/1000-5.75;y=fl/1000;hits=[]
        for tri,node,owner,pane,shell in boxes:
            v=tri[:,0];a=tri[:,1]-v;b=tri[:,2]-v
            # Solve barycentric coordinates on yz-plane for ray parallel +X.
            det=a[:,1]*b[:,2]-a[:,2]*b[:,1];valid=np.abs(det)>1e-15
            use=np.where(valid,det,1.0);dy=y-v[:,1];dz=z-v[:,2]
            u=(dy*b[:,2]-dz*b[:,1])/use;w=(a[:,1]*dz-a[:,2]*dy)/use
            x=v[:,0]+u*a[:,0]+w*b[:,0]
            mask=valid&(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8)&(x>=3.9)&(x<=5.3)
            for val in x[mask]:hits.append({'xM':float(val),'node':node,'sourceOpeningId':owner,'actualPaneMaterial':pane,'eastShellSolid':shell})
        return sorted(hits,key=lambda h:(h['xM'],h['node']))
    positives=[];negatives=[]
    for c,id in zip(CENTERS,IDS):
        for fl in (947,1371,1741):
            for ds in (-173,0,173):
                h=rays(c+ds,fl);require(len(h)>=2 and all(q['sourceOpeningId']==id and q['actualPaneMaterial'] for q in h),'blocked or wrong native pane '+str((id,fl,ds,h)))
                require(abs(h[0]['xM']-4.4856)<=1e-6 and abs(h[-1]['xM']-4.5144)<=1e-6,'pane face depth')
                positives.append({'id':id,'stationMm':c+ds,'flMm':fl,'hits':h})
        for fl in (392,2311):
            h=rays(c+13,fl);require(h and h[0]['eastShellSolid'] and not any(x['actualPaneMaterial']for x in h),'wall sill/head control '+str((id,fl,h)))
            negatives.append({'id':id,'stationMm':c+13,'flMm':fl,'hits':h})
    for c,d in zip(CENTERS,CENTERS[1:]):
        s=(c+d)/2+17;h=rays(s,1371)
        require(h and h[0]['eastShellSolid']and not any(x['actualPaneMaterial']for x in h),'pier wall control '+str((s,h)))
        negatives.append({'stationMm':s,'flMm':1371,'hits':h})
    print(json.dumps({'terminal':'EAST_COURT_FINITE_APERTURE_RAY_GEOMETRY_ONLY','sourceGlbSha256':sha,'positive54':positives,'negative17':negatives,'linePrimitiveCountExcluded':line_count,'rendererAdmission':False,'opticalTransmissionAdmission':False,'qualityAdmission':False,'videoAdmission':False},indent=2))
if __name__=='__main__':main()
