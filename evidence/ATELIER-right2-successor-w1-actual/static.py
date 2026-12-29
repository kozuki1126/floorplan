"""Actual-import static composition/route proof only, no rendering."""
import ast,pathlib,hashlib
P=pathlib.Path
raw=P('/tmp/atelier-right2-rich-v1/preview-v2.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='d1f924bc16f8c845d95604d3e8a324d229353581'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<prior-current-source>','exec')").body;ast.fix_missing_locations(a);ns0={};exec(compile(a,'<right2-current-wrapper>','exec'),ns0)
s=ns0['s'].replace("need(not OUT.exists(),'fresh actual output');OUT.mkdir();","").replace(";rec(r)","")
t=ns0['t'].split("  p=OUT/'U4-right2-owners.npz';p.write_bytes")[0]
assert 'bpy.ops.render.render' not in s+t
t+=r'''  plan=gitread(P('/tmp/atelier-right2-successor-v1/plan.json'),'449a2c1c4cb45baf4b9876c16dd986b57d420ee0')
  need(plan['terminal']=='PASS_ATELIER_RIGHT2_SUCCESSOR_SOURCE_CAMERA_MATH_ONLY'and all(plan['gates'].values())and len(plan['wide']['frames'])==8 and len(plan['wide']['continuous'])==71 and len(plan['production']['wideFrames'])==72,'exact source successor composition')
  current=P('/tmp/atelier-right2-rich-u4-v2-actual');hist=json.loads(read(current/'receipt.json','b7e8343c67fcfe3dbfc576c6b4ffd1d02cfb57150a6bb9c2bd20fabb2a53f44a'))
  need(hist['terminal']=='CAPTURED_RIGHT2_RICH_U4_V2_A0_B_A1_PENDING_INDEPENDENT_LOCAL_AND_VISUAL_REVIEW'and hist['right2StaticProof']==exact,'exact current right2 A0/B/A1 source')
  read(current/'B.png','0e7c3212e753d25a97d3476717590b50f7097f1530ec774e8e3f87af3fdc0ebb');read(current/'U4-right2-owners.npz',exact['maskSHA256'])
  with np.load(current/'U4-right2-owners.npz',allow_pickle=False)as z:need(np.array_equal(z['candidate'],am),'exact current actual U4 dense owner')
  need(full[3]==71516 and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint']and not any(o.name.startswith('CG_ONLY_ATELIER_IDENTITY_')for o in scene.objects),'exact current source no identity')
  from bpy_extras.object_utils import world_to_camera_view
  def basis(v):
   e=Vector(v['position']);f=(Vector(v['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');return e,f,q@Vector((1,0,0)),q@Vector((0,1,0))
  def direction(v,f,rr,up,x,y):return (f+rr*x*36/(2*v['lens'])+up*y*20.25/(2*v['lens'])).normalized()
  def physical(v):
   e,f,rr,up=basis(v);dn=src.hit(full,e,Vector((0,0,-1)));head=src.hit(full,e,Vector((0,0,1)))
   nearest=[full[0].find_nearest(Vector((e.x,e.y,4.2+float(z))))for z in np.linspace(.35,1.82,31)]
   body=min(float(h[3])if h[0]is not None else -1 for h in nearest)
   near=sum(full[0].ray_cast(e,direction(v,f,rr,up,x,y),.35)[0]is None for x,y in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)))
   ok=bool(dn and dn['owner']=='Shell_Floor'and abs(dn['distanceM']-1.62)<=2e-5 and head and head['owner']=='ceiling-atelier-facility-fitout-reference'and abs(head['distanceM']-1.12)<=2e-5 and body>=.34998 and near==5)
   return dict(point=list(e),floor=dn,head=head,bodyMinM=body,nearFrustumClear=near,passed=ok)
  def camera_pose(v,w,h):
   cd.lens=v['lens'];cam.location=Vector(v['position']);cam.rotation_quaternion=(Vector(v['aim'])-cam.location).to_track_quat('-Z','Y')
   scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples==32 and scene.cycles.seed==17 and scene.render.threads==1 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling,'fixed source render parameters not executed')
  groupsObj={'JACKET':[o for o in rich if o.name.endswith('JACKET_cloth')],'COAT':[o for o in rich if o.name.endswith('COAT_cloth')],'left2':[o for o in geo if o.name.startswith('CG_ONLY_ATELIER_GARMENT_')and o.name.endswith('_cloth')],'left1':[o for o in left if o.name.endswith('_cloth')],'right1':[o for o in right if o.name.endswith('_cloth')],'counter':[o for o in meshes if src.owner(o)[0]=='fx-atelier-checkout'],'QT300':[o for o in allMeshes if o.name.startswith('CG_ONLY_QT300::')]}
  need(len(groupsObj['JACKET'])==len(groupsObj['COAT'])==1 and len(groupsObj['left2'])==len(groupsObj['left1'])==len(groupsObj['right1'])==4 and len(groupsObj['counter'])>0 and len(groupsObj['QT300'])==4,'all source projected subject meshes')
  def projection(names):
   out={}
   for k in names:
    pts=[world_to_camera_view(scene,cam,o.matrix_world@v.co)for o in groupsObj[k]for v in o.data.vertices]
    need(pts and all(p.z>0 for p in pts),'subject in camera forward half')
    bb=[min(p.x for p in pts)*640,(1-max(p.y for p in pts))*360,max(p.x for p in pts)*640,(1-min(p.y for p in pts))*360]
    out[k]=dict(bboxPx=bb,minEdgeMarginPx=min(bb[0],bb[1],640-bb[2],360-bb[3]))
   return out
  lr={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3'};rr={'fx-atelier-right1','fx-atelier-right2'};fit={'fx-atelier-fitting1','fx-atelier-fitting2'};glass={'opening-atelier-left-glass','opening-atelier-right-glass'}
  def groups(c):
   return dict(left=sum(c.get(k,0)for k in lr),right=sum(c.get(k,0)for k in rr),oldCloth=sum(v for k,v in c.items()if 'GARMENT_'in k and k.endswith('_cloth')),jacket=c.get('CG_ONLY_ATELIER_RIGHT2_JACKET_cloth',0),coat=c.get('CG_ONLY_ATELIER_RIGHT2_COAT_cloth',0),fitting=sum(c.get(k,0)for k in fit),floor=c.get('Shell_Floor',0),wall=sum(v for k,v in c.items()if k.startswith('wall-atelier-')),outerGlass=sum(c.get(k,0)for k in glass),unknown=c.get('__UNKNOWN__',0),counter=c.get('fx-atelier-checkout',0),device=sum(v for k,v in c.items()if k.startswith('CG_ONLY_QT300::')),screen=c.get('CG_ONLY_QT300::Inactive touch screen surface',0))
  nd=[(float(x),float(y))for y in np.linspace(-.95,.95,17)for x in np.linspace(-.95,.95,31)]+[(x,y)for x in(-1.,1.)for y in(-1.,1.)]
  def grids(v):
   e,f,rt,u=basis(v);c={};raw=[]
   for x,y in nd:
    h=src.hit(full,e,direction(v,f,rt,u,x,y));k=h['owner']if h else '__UNKNOWN__';c[k]=c.get(k,0)+1;raw.append([k,h['distanceM']if h else None])
   return groups(c),c,raw
  def dense(v,w,h):
   camera_pose(v,w,h);m=np.zeros((h,w),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];l,rt=min(xs),max(xs);btm,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(h):
    for x in range(w):
     dr=mat@Vector((l+(x+.5)*(rt-l)/w,top-(y+.5)*(top-btm)/h,-1));p,n,i,d0=full[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[full[1][i]]
   c={k:int((m==i).sum())for k,i in lookup.items()};c['__UNKNOWN__']=int(np.sum(m==0));return groups(c),c,m
  wp=[];last=None
  for row0 in plan['wide']['continuous']:
   v=row0['pose'];p=physical(v);e=Vector(v['position']);p['stepM']=0 if last is None else (e-last).length;p['timeSeconds']=v['timeSeconds'];p['passed']=p['passed']and p['stepM']<=.05;wp.append(p);last=e
  wide=[];wm=[]
  for v in plan['wide']['frames']:
   gd,gc,gh=grids(v);dg,dc,m=dense(v,320,180);pr=projection(('JACKET','COAT','left1','left2','right1'))
   gp=(gd['unknown']==gd['outerGlass']==0 and gd['oldCloth']>=5 and gd['jacket']>=1 and gd['coat']>=1 and gd['fitting']>=4 and gd['floor']>=100 and gd['wall']>=80)
   dp=(dg['unknown']==dg['outerGlass']==0 and dg['jacket']>=80 and dg['coat']>=80 and dg['jacket']+dg['coat']>=250 and dg['oldCloth']>=500 and dg['left']>=80 and dg['right']>=80 and dg['fitting']>=300 and dg['floor']>=10000 and dg['wall']>=8000)
   pp=all(x['minEdgeMarginPx']>=(25 if k in ('JACKET','COAT')else 15)for k,x in pr.items())
   wide.append(dict(frame=v['frame'],pose=v,gridGroups=gd,gridRoleCounts=gc,gridHits=gh,denseGroups=dg,denseRoleCounts=dc,projection=pr,gridPass=gp,densePass=dp,projectionPass=pp,ownerDigest=H(m.tobytes()),quaternion=list(cam.rotation_quaternion)));wm.append(m)
  widePass=len(wp)==71 and all(x['passed']for x in wp)and len(wide)==8 and all(x['gridPass']and x['densePass']and x['projectionPass']for x in wide)and len({x['ownerDigest']for x in wide})==8
  checkout=[];qm=[]
  for v in plan['checkout']:
   ph=physical(v);gd,gc,gh=grids(v);dg,dc,m=dense(v,640,360);pr=projection(('counter','QT300'))
   gp=(gd['unknown']==gd['outerGlass']==0 and gd['counter']>=60 and gd['device']>=6 and gd['screen']>=3)
   dp=(dg['unknown']==dg['outerGlass']==0 and dg['counter']>=16000 and dg['device']>=2400 and dg['screen']>=800)
   pp=all(x['minEdgeMarginPx']>=12 for x in pr.values())
   checkout.append(dict(id=v['id'],pose=v,physical=ph,gridGroups=gd,gridRoleCounts=gc,gridHits=gh,denseGroups=dg,denseRoleCounts=dc,projection=pr,gridPass=gp,densePass=dp,projectionPass=pp,passed=bool(ph['passed']and gp and dp and pp),ownerDigest=H(m.tobytes()),quaternion=list(cam.rotation_quaternion)));qm.append(m)
  chosen=next((x['id']for x in checkout if x['passed']),None)
  activecheck();need(base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'unchanged new right2 and old right1')
  import io,base64
  bio=io.BytesIO();np.savez_compressed(bio,wideOwner=np.stack(wm),checkoutOwner=np.stack(qm),roles=np.array(sorted(lookup,key=lookup.get)))
  result2=dict(terminal='PASS_ATELIER_RIGHT2_SUCCESSOR_STATIC_BOTH_SHOTS_ONLY'if widePass and chosen else 'ATELIER_RIGHT2_SUCCESSOR_STATIC_SCOPED_HOLD',prereg='06281c563350819d4d724ce64928b8f55d893296',sourcePlan='449a2c1c4cb45baf4b9876c16dd986b57d420ee0',sourceCurrent='afe896e7e6b154d3453caebaf28bf918136d91ee',triangles=full[3],widePass=widePass,wideContinuous=wp,wideFrames=wide,checkoutCandidates=checkout,selectedCheckout=chosen,hardCutOnly=True,maskSHA256=H(bio.getvalue()),maskBase64=base64.b64encode(bio.getvalue()).decode(),actualStatic=True,actualRender=False,videoAdmission=False,qualityAdmission=False,nativeMutation=False,physicalSupportAdmission=False)
  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))
 except Exception as e:
  import traceback
  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_RIGHT2_SUCCESSOR_STATIC',failure=str(e),traceback=traceback.format_exc())))
  return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert 'bpy.ops.render.render' not in s+t
exec(compile(s+t,'<right2-successor-static-only>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
