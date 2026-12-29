"""Procedural ORIGINAL fictional garments, hanger wire and fixed cage. Pure source mesh data only, no Blender.
Use source coordinates and no real brand/SKU, no support contract."""
import json,pathlib,hashlib,math,sys,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();D=P(__file__).parent
src=json.loads((D/'actual.json').read_bytes());assert src['terminal']=='PASS_ATELIER_ONE_RACK_GARMENT_PROPOSAL_STATIC_ONLY'
def unit(a):return a/np.linalg.norm(a)
def polygon_area(v):return sum(v[i][0]*v[(i+1)%len(v)][1]-v[(i+1)%len(v)][0]*v[i][1]for i in range(len(v)))/2
def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def ears(poly):
 if polygon_area(poly)<0:poly=list(reversed(poly));rev=True
 else:rev=False
 ix=list(range(len(poly)));out=[]
 def inside(a,b,c,p):return min(cross(a,b,p),cross(b,c,p),cross(c,a,p))>=-1e-14
 while len(ix)>3:
  for k,b in enumerate(ix):
   a=ix[k-1];c=ix[(k+1)%len(ix)]
   if cross(poly[a],poly[b],poly[c])>1e-14 and not any(inside(poly[a],poly[b],poly[c],poly[p])for p in ix if p not in (a,b,c)):
    out.append([a,b,c]);ix.pop(k);break
  else:raise ValueError('non simple silhouette')
 out.append(ix);return (list(reversed(range(len(poly))))if rev else list(range(len(poly)))),out
def mesh(name,verts,faces,mat):
 v=np.array(verts,float);f=np.array(faces,int);assert len(v)>3 and len(f)>3 and f.min()>=0 and f.max()<len(v)
 vol=float(np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])).sum()/6)
 if vol<0:f=f[:,[0,2,1]];vol=-vol
 edge=collections.Counter(tuple(sorted((int(a),int(b))))for p in f for a,b in zip(p,[p[1],p[2],p[0]]));signed=collections.Counter((int(a),int(b))for p in f for a,b in zip(p,[p[1],p[2],p[0]]));area=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)/2
 assert set(edge.values())=={2}and all(signed[(a,b)]==signed[(b,a)]==1 for a,b in edge)and min(area)>1e-12 and vol>1e-12
 return {'name':name,'verticesM':v.tolist(),'triangles':f.tolist(),'material':mat,'boundsM':[v.min(0).tolist(),v.max(0).tolist()],'closedManifold':True,'signedVolumeM3':vol,'minimumTriangleAreaM2':float(min(area))}
def fabric(q):
 a,b=np.array(q['garmentEnvelopeM']);x=(a[0]+b[0])/2;yc=(a[1]+b[1])/2;w=b[1]-a[1];h=b[2]-a[2]
 # Handmade anonymous silhouettes, no exact copyrighted design or logo. y fraction, height fraction.
 short=[(0,.92),(-.15,1),(-.34,.94),(-.5,.74),(-.41,.61),(-.28,.74),(-.28,.055),(0,0),(.28,.045),(.28,.74),(.41,.61),(.5,.74),(.34,.94),(.15,1)]
 long=[(0,.91),(-.15,1),(-.30,.94),(-.41,.78),(-.5,.23),(-.40,.18),(-.27,.60),(-.26,.035),(0,0),(.26,.025),(.27,.60),(.40,.18),(.5,.23),(.41,.78),(.30,.94),(.15,1)]
 jacket=[(0,.88),(-.16,1),(-.32,.94),(-.5,.42),(-.42,.37),(-.28,.67),(-.30,.07),(0,0),(.30,.06),(.28,.67),(.42,.37),(.5,.42),(.32,.94),(.16,1)]
 p=short if q['shapeIntent']=='short-sleeve-top'else jacket if q['shapeIntent']=='short-jacket'else long
 order,face=ears(p);p=[p[i]for i in order];n=len(p)
 # Thin front/back shell with modest irregular thickness; within conservative source envelope.
 vv=[]
 for side in (-1,1):
  for k,(y,z) in enumerate(p):
   xd=(b[0]-a[0])*.5*(.56+.14*math.cos(2*math.pi*k/n+.4)+.09*math.sin(4*math.pi*k/n))
   vv.append([x+side*xd,yc+y*w,a[2]+z*h])
 fs=[[i,j,k]for i,j,k in face]+[[n+k,n+j,n+i]for i,j,k in face]
 for i in range(n):j=(i+1)%n;fs.extend([[i,n+i,n+j],[i,n+j,j]])
 return mesh(q['presentationId']+'_cloth',vv,fs,{'role':'fictional-matte-textile','baseColorSrgb':q['colorSrgb'],'roughness':.87,'metallic':0})
def tube(name,points,r,material):
 points=np.array(points,float);n=8;v=[];f=[]
 for i,p in enumerate(points):
  tang=unit(points[min(i+1,len(points)-1)]-points[max(0,i-1)]);x=np.array([1.,0,0]);rad=unit(np.cross(tang,x))
  for j in range(n):
   th=math.tau*j/n;v.append(p+r*(math.cos(th)*x+math.sin(th)*rad))
 for i in range(len(points)-1):
  for j in range(n):a=i*n+j;b=i*n+(j+1)%n;c=(i+1)*n+j;d=(i+1)*n+(j+1)%n;f.extend([[a,b,d],[a,d,c]])
 # caps fan, no zero area
 for j in range(1,n-1):f.append([0,j+1,j]);k=(len(points)-1)*n;f.append([k,k+j,k+j+1])
 return mesh(name,v,f,material)
def make(q):
 x,y,_=q['positionWorldM'];top=q['barFourWitnesses'][0]['pointM'][2];center=top-.010;rc=.0115
 pts=[[x,y+rc*math.cos(math.radians(ang)),center+rc*math.sin(math.radians(ang))]for ang in range(-45,196,5)]
 # Stem remains outside the raw source pipe until below it; shoulder starts at lower apex.
 pts.extend([[x,y-.012,center-.023],[x,y-.006,center-.036],[x,y,5.305]])
 steel={'role':'fictional-unbranded-hook','baseColorSrgb':'#B5B6B1','roughness':.43,'metallic':.62}
 wood={'role':'fictional-unbranded-hanger','baseColorSrgb':'#A98D6D','roughness':.68,'metallic':0}
 span=q['hangerShoulderSpanM']/2
 out=[fabric(q),tube(q['presentationId']+'_hook',pts,.0015,steel),tube(q['presentationId']+'_hanger_left',[[x,y,5.305],[x,y-span,5.267]],.0035,wood),tube(q['presentationId']+'_hanger_right',[[x,y,5.305],[x,y+span,5.267]],.0035,wood)]
 return out
def main():
 allm=[]
 for q in src['candidateProps']:allm+=make(q)
 out={'scope':'private-original-anonymous-presentation-mesh-recipe-only, no Blender/actual visualization, no real product/support claim','sourceStaticSha256':H((D/'actual.json').read_bytes()),'sourceNativeModified':False,'objects':allm,'propCount':len(src['candidateProps']),'meshCount':len(allm),'triangleCount':sum(len(q['triangles'])for q in allm),'stockContribution':0,'priceContribution':0,'nativeAssetRegistryModified':False}
 assert len(allm)==16 and out['triangleCount']<=5000
 print(json.dumps(out,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__':main()
