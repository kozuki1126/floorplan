"""Validated genuine 11-channel original G EXR -> exact PFM, no filtering or rendering."""
import pathlib,json,hashlib,importlib.util
import numpy as np
P=pathlib.Path;D=P('/tmp/atelier-u4-guided-d-source-v1');G=P('/tmp/atelier-u4-guide-actual-v1');O=P('/tmp/atelier-u4-guided-d-actual-v1')
sp=importlib.util.spec_from_file_location('stream',D/'stream-exr.py');s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)
def need(v,m):
 if not v:raise ValueError(m)
def read_pfm(p):
 with p.open('rb')as f:
  need(f.readline()==b'PF\n' and f.readline()==b'640 360\n' and f.readline()==b'-1.0\n','exact little-endian RGB PFM header')
  b=f.read()
 need(len(b)==640*360*3*4,'PFM byte length');a=np.frombuffer(b,dtype='<f4').reshape(360,640,3);need(np.isfinite(a).all(),'PFM finite');return a
def write_pfm(p,top):
 bot=np.ascontiguousarray(top[::-1],dtype='<f4')
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n');f.write(bot.tobytes())
 need(read_pfm(p).tobytes()==bot.tobytes(),'exact PFM reversed-row readback')
def main():
 q=P('/tmp/atelier-u4-guide-schema-v2/independent.json');need(s.file_sha(q)=='350612c720c4002565360d0c76656da62d4cb824b0cb6c2505a66086603a463c','exact independent G v2 result');r=json.loads(q.read_text());need(r['terminal']=='PASS_U4_GENUINE_GUIDE_V2_SCHEMA_INPUTS_ONLY_OIDN_UNAVAILABLE' and all(r['gates'].values()),'all strict guide validation')
 p=G/'U4-guides.exr';need(s.file_sha(p)=='77678fe80cf7a89c1ba7874fb1ab47d09610c755f69512882909a6acea3701e5','exact original G raw input')
 need(s.file_sha(G/'U4-B.png')=='42c225f3b514cad91af5b0328a3da7b71290bc7833f5df0e8b2ad653035d801b','exact original G PNG')
 names=['ViewLayer.Combined.'+c for c in 'RGBA']+['ViewLayer.Denoising Albedo.'+c for c in 'RGB']+['ViewLayer.Denoising Normal.'+c for c in 'XYZ'];a=np.empty((360,640,10),np.float32);dig=hashlib.sha256()
 def cb(y,b):
  dig.update(np.ascontiguousarray(b,dtype='<f4').tobytes());a[y:y+b.shape[0]]=b.transpose(0,2,1)
 h=s.stream(p,(640,360),names,cb);need(dig.hexdigest()==r['decodedRawSHA256'] and set(h['channels'])==set(names)|{'ViewLayer.Denoising Depth.Z'},'exact independent decoded digest/schema')
 need(np.all(a[:,:,3]==1),'exact opaque alpha')
 O.mkdir(exist_ok=False);d={}
 for k,q,lo,hi in [('beauty',a[:,:,:3],0,np.inf),('albedo',a[:,:,4:7],0,1),('normal',a[:,:,7:10],-1,1)]:
  need(np.isfinite(q).all() and q.min()>=lo and q.max()<=hi,'exact genuine range '+k)
  f=O/(k+'.pfm');write_pfm(f,q);d[k]={'pfmSHA':s.file_sha(f),'topOriginFloatSHA':hashlib.sha256(np.ascontiguousarray(q,dtype='<f4').tobytes()).hexdigest(),'range':[float(q.min()),float(q.max())]}
 (O/'extract-receipt.json').write_text(json.dumps({'terminal':'PASS_GENUINE_GUIDE_PFM_EXACT_ONLY','rawSHA':s.file_sha(p),'v2AuditSHA':s.file_sha(P('/tmp/atelier-u4-guide-schema-v2/independent.json')),'orientation':'EXR top-down -> PFM bottom-up; reversed row exact readback','inputs':d,'noFilter':True},indent=2)+'\n')
if __name__=='__main__':main()
