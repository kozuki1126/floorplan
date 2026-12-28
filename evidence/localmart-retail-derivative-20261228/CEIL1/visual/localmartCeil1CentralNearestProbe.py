#!/usr/bin/env python3
"""LOCAL MART actual central ceiling nearest witness; no render."""
import bpy,sys,pathlib,json,hashlib,argparse,importlib.util,copy
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact '+str(p));return b
def main():
 p=argparse.ArgumentParser()
 for n in ['a','b','base','plan','static','hold','importDifferential','importProof','out']:p.add_argument('--'+n,type=pathlib.Path,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');r={'terminal':'HOLD','scope':'central camera BVH differential reference only; no rendering or physical access certification'}
 try:
  rawA=read(a.a,'5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b');rawB=read(a.b,'474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283')
  plan=json.loads(read(a.plan,'f9af0904c1b9f4ec08b28a14254bbab3e80e83b5fd93179e4fde0a904466160d'));static=json.loads(read(a.static,'bb757db65b663a74f51e5ccf3b7a439dfe8b222c2853f7072ce0b9d9f036da35'))
  hold=json.loads(read(a.hold,'b62e0a5d3efbe79b0e77e23e54943da155fa75058870540b4fc76922d2c78dd0'));need(hold['error']=='central fixed rays unchanged' and hold['importIndexLineage']['freshAAndBFullyExact'],'V2 actual prior HOLD and index proof')
  d=json.loads(read(a.importDifferential,'de27e5cbcb137650c03202dbf3a6fc48795de53870b6f2558f5e9925372d070f'));read(a.importProof,'e12f61c226a4de5c286fee1e5034fcd83b40ba9bdb421e028f767893ece8f4b8');s=importlib.util.spec_from_file_location('proof',a.importProof);pr=importlib.util.module_from_spec(s);s.loader.exec_module(pr);need(pr.verify(d,rawA,rawB)['terminal']=='LOCALMART_CEIL1_IMPORT_INDEX_LINEAGE_PASS_REFERENCE_ONLY','actual prior source binding')
  read(a.base,'c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b');s=importlib.util.spec_from_file_location('base',a.base);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
  shot=plan['shots'][0];need(shot['id']=='I-central' and shot['eyeMm']==[5213,7600,1620],'same central pose')
  bv,role,tri,n,objs=m.init_bvh(a.a);need(tri==86690 and n==975 and m.digest(objs)==d['a']['baseFingerprint'],'A import exact');wa=m.probes(shot,plan,bv,role);r['A']=wa
  need(wa==static['shots'][0],'historical A exact')
  bv,role,tri,n,objs=m.init_bvh(a.b);need(tri==86702 and n==976 and m.digest([o for o in objs if m.object_role(o)['sourceId']!='ceiling-mart-fitout-reference-ceil1'])==d['b']['baseFingerprint'],'B import exact known actual')
  wb=m.probes(shot,plan,bv,role);r['B']=wb;r['differingFields']=[k for k in wa if wa[k]!=wb[k]]
  need(wa.keys()==wb.keys() and r['differingFields']==['nearest'],'only expected nearest geometric witness changes')
  old,new=wa['nearest'],wb['nearest']
  need(old['role']['object']=='Shell_Floor'and abs(old['distanceM']-1.620)<=2e-6,'old actual floor nearest')
  need(new and new['role']['sourceId']=='ceiling-mart-fitout-reference-ceil1' and new['role']['role']=='ceiling','new physical ceiling nearest source owner')
  need(all(abs(x-y)<=2e-6 for x,y in zip(new['pointM'],[-.187,-2.8,2.64]))and abs(new['distanceM']-1.020)<=2e-6,'exact new FL2640 overhead nearest coordinate and clearance')
  need(wa['gates']==wb['gates'] and all(wb['gates'].values())and wb['targetHitCount']==5 and all(x['hit']is None for x in wb['nearFrustum']),'all original same camera gates retained')
  r['terminal']='LOCALMART_CEIL1_CENTRAL_ONLY_NEAREST_CEILING_REFERENCE_PASS'
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].endswith('REFERENCE_PASS')else 2
if __name__=='__main__':sys.exit(main())
