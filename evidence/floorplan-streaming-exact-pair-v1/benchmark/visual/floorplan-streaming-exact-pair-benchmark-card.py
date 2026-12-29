"""Measured comparator benchmark card. No application screenshot or invented data."""
from pathlib import Path
import argparse,hashlib,json,statistics,io,base64
from PIL import Image,ImageDraw,ImageFont
P=Path
R=P('/tmp/floorplan-streaming-exact-pair-v1-benchmark-actual.log')
H=lambda b:hashlib.sha256(b).hexdigest()
raw=R.read_bytes();assert H(raw)=='8ca4a1c3ae9c994373c20dee0d5a41d7c1acf93afaa4611a00e097079f4e3a8c'
d=json.loads(raw);assert d['terminal']=='EXACT_PAIR_COMPARATOR_WARM_CACHE_PAIRED_BENCHMARK_ONLY'and d['measuredCount']==16 and d['warmupCount']==4 and d['actualViteNewBuildCount']==0 and not d['sourceOrRuntimeChange']and not d['cacheDropOrForce']
def rows(mode,n):
 x=d['sourceModeStats'][mode];pairs=x['measuredPairs'];assert len(pairs)==4 and x['allSampleHashesAndDirectCompareExact']
 old=[next(y for y in p if y['algorithm']=='old')for p in pairs];new=[next(y for y in p if y['algorithm']=='new')for p in pairs]
 assert all(y['directAll']and y['paths']==n and len(y['cpuAffinity'])==1 for y in old+new)
 med=lambda key:[statistics.median([y[key]for y in a])for a in (old,new)]
 wall=med('wallNs');rss=med('processPeakRSSKiB');assert wall==x['medianWallNsOldNew']and rss==x['medianProcessPeakRSSKiBOldNew']
 ratios=[o['wallNs']/n['wallNs']for o,n in zip(old,new)];assert ratios==x['pairedWallRatioOldDivNew']
 return {'wall':[v/1e6 for v in wall],'mem':[v/1024 for v in rss],'ratios':ratios,'faster':sum(v>1 for v in ratios)}
off=rows('off',8);ext=rows('external',259)
bg='#f0f4f6';ink='#162b34';muted='#526774';line='#dce5e9';oldcol='#8b9ca6';newcol='#00856f';amber='#8c621a'
I=Image.new('RGB',(1280,720),bg);dr=ImageDraw.Draw(I)
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc',n,index=0)
def tx(x,y,s,n=18,c=ink,b=False):dr.text((x,y),s,font=font(n,b),fill=c)
def rect(box,fill,outline=None,r=16):dr.rounded_rectangle(box,r,fill=fill,outline=outline,width=1)
def right(x,y,s,n=18,c=ink,b=False):
 f=font(n,b);dr.text((x-dr.textlength(s,font=f),y),s,font=f,fill=c)
tx(38,24,'出力の完全一致検証を軽量化',32,b=True)
tx(40,67,'旧：全体を再読込　→　新：同時に分割読込し、直接比較とハッシュ計算',18,muted)
rect((40,110,1240,163),'#ffffff',line,12);tx(58,124,'CPU 1 / 各4組（ウォームアップ除外）',17,muted,True)
tx(465,124,'全比較：バイト・SHA-256・Gitハッシュ一致',17,newcol,True)
def box(x,y,title,subtitle,data):
 rect((x,y,x+580,y+444),'#ffffff',line)
 tx(x+22,y+16,title,26,b=True); tx(x+23,y+53,subtitle,16,muted)
 # Shared scale across both panels; charts labeled in exact observed units.
 for i,(label,key,unit,limit)in enumerate([('比較時間・中央値','wall','ms',400),('ピークプロセスメモリ・中央値','mem','MiB',100)]):
  yy=y+97+i*142;tx(x+22,yy,label,18,b=True);v=data[key]
  left=x+100;bw=330
  for j,a in enumerate(v):
   z=yy+37+j*34;tx(x+23,z-4,['旧方式','新方式'][j],15,muted)
   rect((left,z,left+bw,z+17),'#e9eef0',r=4);rect((left,z,left+max(1,bw*a/limit),z+17),oldcol if j==0 else newcol,r=4)
   right(x+552,z-8,f'{a:.1f} {unit}',18,ink,True)
  pct=100*(1-v[1]/v[0]);note=f'中央値 {pct:.1f}%減' if key=='mem' or data['faster']==4 else f'中央値 {pct:.1f}%減・ばらつきあり'
  right(x+552,yy+106,note,15,newcol if key=='mem' or data['faster']==4 else amber,True)
  if i==0:dr.line((x+22,yy+133,x+558,yy+133),fill=line,width=1)
 if data['faster']==4:
  note=f'時間：4/4組で改善（{min(data["ratios"]):.2f}–{max(data["ratios"]):.2f}倍）'
  tx(x+22,y+391,note,16,newcol,True)
 else:tx(x+22,y+391,'時間：2/4組では新方式が遅い。優位性は未確定。',16,amber,True)
box(40,180,'OFF｜8ファイル','大容量HTML中心・約38.5 MB',off)
box(660,180,'EXTERNAL｜259ファイル','多数小ファイル・約32.0 MB',ext)
tx(42,646,'対象は既存の実ビルド成果物の比較処理のみ。新規Viteビルド0回／本番・実行時未採用。',17,muted)
tx(42,676,'メモリは各比較プロセスのHWM（GPUメモリではない）。全開発時間の改善率を示していません。',15,muted)
buf=io.BytesIO();I.save(buf,format='PNG');data=buf.getvalue()
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--out',type=P);a.add_argument('--chunk-start',type=int);a.add_argument('--chunk-size',type=int,default=49152);v=a.parse_args()
 if v.out:
  with v.out.open('xb')as f:f.write(data)
  print(str(v.out),len(data),H(data))
 elif v.chunk_start is not None:print(base64.b64encode(data[v.chunk_start:v.chunk_start+v.chunk_size]).decode())
 else:print(json.dumps({'bytes':len(data),'sha256':H(data),'git':hashlib.sha1(b'blob '+str(len(data)).encode()+bytes([0])+data).hexdigest(),'sourceLogSHA':H(raw),'off':off,'external':ext},ensure_ascii=False))
