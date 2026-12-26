"""Independent actual pure CSV source audit; Python stdlib parser, no app/renderer.
Root runs only after evidence harness succeeds. All source fixtures synthetic."""
import argparse,csv,hashlib,io,json,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--evidence',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
manifest=a.evidence/'source-proof.json';proof=json.loads(manifest.read_text());assert proof['pass']
positive=['current','stale','retained-without-context','all-pages','empty']
negative={'duplicate':'duplicate-id','invalid-collection':'invalid-collection','standalone-no-reference':'standalone-no-reference','invalid-level':'invalid-inspection-level'}
assert set(proof['records'])==set(positive+list(negative))
report={'scope':'independent Python CSV audit of actual pure helper; no public UI, capacity allocation, installation, approval or JIS proof','sourceProofSha':sha(manifest),'cases':{},'negative':{},'pass':False}
for key,issue in negative.items():
 r=proof['records'][key];assert r=={'state':'HOLD_NO_OUTPUT','issue':issue} and not (a.evidence/(key+'.csv')).exists()
 report['negative'][key]=issue
rowsets={}
for key in positive:
 z=proof['records'][key];assert z['state']=='generated'
 f=a.evidence/(key+'.csv');src=a.evidence/(key+'.json');assert sha(f)==z['csvSha'] and sha(src)==z['sourceSha']
 raw=f.read_bytes();assert raw.startswith(b'\xef\xbb\xbf') and b'\r\n' in raw
 reader=csv.DictReader(io.StringIO(raw.decode('utf-8-sig'),newline=''));rows=list(reader);headers=reader.fieldnames
 assert headers is not None and len(headers)==43 and len(set(headers))==43 and all(None not in row and all(v is not None for v in row.values())for row in rows)
 assert len(rows)==z['rowCount'] and not any('価格'in h or '単価'in h or '合計'in h for h in headers)
 data=json.loads(src.read_text());scene=data['scene'];links=data.get('links') or [];context=scene.get('context');utility=(context or {}).get('utilityHandoffs',[]);returns=scene.get('airReturnHandoffs') or []
 sources=[r for r in rows if r['行種別']=='source'];outlinks=[r for r in rows if r['行種別']=='link']
 assert len(sources)==z['sourceCount']==len(utility)+len(returns);assert len(outlinks)==z['linkCount']==len(links)
 expected_ids=[h['id']for h in utility]+[h['id']for h in returns];assert [r['引渡しID']for r in sources]==expected_ids
 assert [r['取り合い参照ID']for r in outlinks]==[l['id']for l in links]
 assert all(r['接続状態']=='not-designed' and r['容量評価']=='not-assessed' and r['承認判定']=='not-assessed' for r in rows)
 for row,link in zip(outlinks,links,strict=True):
  assert row['引渡しID']==link['source']['handoffId'] and row['記録区画ID']==link['tenantId'] and row['記録階ID']==link['levelId'] and row['記録プロジェクトID']==link['projectId']
  target=link['target'];target_id=target.get('wallId') or target.get('openingId') or target.get('mountId')
  assert row['対象参照ID']==target_id and row['対象参照種別']==target['kind'] and row['対象所有(記録)']==target['owner']
  assert row['資料容量値']==row['資料容量単位']==row['記録X(mm)']==row['記録Y(mm)']==row['記録階FL(mm)']=='' and row['資料容量状態']=='source-row-only'
 for row,h in zip(sources,utility+returns,strict=True):
  loc=h.get('location')
  if loc is None:assert row['位置状態']=='unknown' and row['記録X(mm)']==row['記録Y(mm)']==row['記録階FL(mm)']==''
  else:
   assert row['位置状態']=='recorded'
   assert all(abs(float(row[k])-loc[n]*1000)<1e-6 for k,n in [('記録X(mm)','x'),('記録Y(mm)','y'),('記録階FL(mm)','flM')])
  if 'capacity'in h:
   cap=h['capacity']
   if cap is None:assert row['資料容量状態']=='unknown' and row['資料容量値']==''
   else:assert row['資料容量状態']=='recorded' and float(row['資料容量値'])==cap['value']
   assert row['引渡し所有(記録)']=='unknown-not-in-source-schema'
  else:assert row['資料容量状態']=='not-in-source-schema' and row['資料容量値']=='' and row['引渡し所有(記録)']==h['owner']
 for row in rows:
  for k,v in row.items():
   if k in {'記録X(mm)','記録Y(mm)','記録階FL(mm)','資料容量値','明示リンク記録数'}:continue
   assert not re.match(r'^(?:[\t\r\n]|[\s\ufeff]*[=+\-@])',v),(key,k,v)
 rowsets[key]=rows;report['cases'][key]={'csvSha':sha(f),'sourceSha':sha(src),'rows':len(rows),'sourceRows':len(sources),'linkRows':len(outlinks),'sourceAndLinkIdsExact':True,'numericAndUnknownsExact':True,'formulaGuard':True}
def one(rows,key,value,kind=None):
 result=[r for r in rows if r[key]==value and (kind is None or r['行種別']==kind)];assert len(result)==1,(key,value);return result[0]
r=rowsets['current'];water=one(r,'引渡しID','water','source')
assert water['引渡し名称']=="'=SUM(1,2)" and water['資料容量単位']=="'+L/min" and water['引渡し資料名']=="'@資料" and water['引渡し資料番号']=='QA, "A"\nB' and water['記録X(mm)']=='-0.1' and water['資料容量値']=='0' and water['明示リンク記録数']=='2'
exhaust=one(r,'引渡しID','exhaust','source');assert exhaust['明示リンク記録数']=='0' and exhaust['資料容量状態']=='unknown'
ra=one(r,'引渡しID','return-a','source');assert ra['引渡し種別']=='general-air-return' and ra['記録階FL(mm)']=='2500.1' and ra['資料容量状態']=='not-in-source-schema'
assert one(r,'取り合い参照ID','link-return')['対象参照ID']=='mount-a'
assert one(r,'引渡しID','return-old')['現在範囲']=='out-of-scope'
assert all(one(r,'取り合い参照ID',k)['参照状態']=='reference-only' for k in ['link-water','link-water-wall','link-return'])
s=rowsets['stale'];assert one(s,'取り合い参照ID','link-water')['参照状態']=='stale' and one(s,'取り合い参照ID','link-water')['未確認・不一致理由']=='fingerprint-mismatch'
assert one(s,'取り合い参照ID','foreign-link')['現在範囲']=='out-of-scope' and one(s,'取り合い参照ID','foreign-link')['記録プロジェクトID']=='foreign-project'
assert one(rowsets['retained-without-context'],'取り合い参照ID','link-water')['参照状態']=='not-applicable'
assert [r['取り合い参照ID']for r in rowsets['all-pages']if r['行種別']=='link']==['link-'+str(i)for i in range(13)]
assert len(rowsets['empty'])==1 and rowsets['empty'][0]['参照状態']=='no-registered-references'
report['pass']=True
dest=a.evidence/'independent-csv-audit.json';assert not dest.exists();dest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
