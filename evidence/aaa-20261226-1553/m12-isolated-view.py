"""Lightweight independent visual: directly project actual GLB triangles, not app screenshot.
No GPU, no model generation, no source/normal GLB edits. Fixed A/B ortho scale.
"""
import argparse,json,struct,math,hashlib,html
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--svg',type=Path,required=True);a=p.parse_args()
assert not a.svg.exists()
def extract(tag):
 m=json.loads((a.out/(tag+'.manifest.json')).read_text());b=(a.out/(tag+'.reference.glb')).read_bytes();assert hashlib.sha256(b).hexdigest()==m['referenceGlbSha'];assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b))
 n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);raw=b[28+n:];assert m['normalOwnerState']=='old-shell-conflict HOLD'
 def get(i):
  acc=j['accessors'][i];buf=j['bufferViews'][acc['bufferView']];assert not acc.get('sparse');typ={5126:'f',5125:'I',5123:'H',5121:'B'}[acc['componentType']];w={'SCALAR':1,'VEC3':3}[acc['type']];sz=w*struct.calcsize('<'+typ);stride=buf.get('byteStride',sz);off=buf.get('byteOffset',0)+acc.get('byteOffset',0);return [struct.unpack_from('<'+typ*w,raw,off+n*stride)for n in range(acc['count'])]
 root=j['nodes'][j['scenes'][j.get('scene',0)]['nodes'][0]];assert root['extras']['scope']=='isolated-registered-wall-and-old-upper-reference-v1' and len(root['children'])==2
 triangles=[]
 for ix in root['children']:
  node=j['nodes'][ix];assert not any(k in node for k in ('matrix','translation','rotation','scale'));role=node['extras']['role'];pr=j['meshes'][node['mesh']]['primitives'][0];v=get(pr['attributes']['POSITION']);idx=[x[0]for x in get(pr['indices'])];triangles.extend((role,tuple(v[i]for i in idx[k:k+3]))for k in range(0,len(idx),3))
 assert len(triangles)==m['expectedTriangles'] and {x[0]for x in triangles}=={'registered-wall-design-reference','old-upper-shell-reference'}
 return m,triangles
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]
def norm(a):
 d=math.sqrt(dot(a,a));assert d>0;return tuple(x/d for x in a)
def fmt(x):return f'{x:.3f}'
target=(5.2,2.9845,12.0);scale=105
colors={'registered-wall-design-reference':(220,209,184),'old-upper-shell-reference':(117,153,176)}
data={v:extract(v)for v in ('t120','t300')}
out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1160" width="1200" height="1160" font-family="Noto Sans CJK JP, sans-serif">',
'<rect width="1200" height="1160" fill="#152021"/>',
'<text x="28" y="39" fill="#f3f0e5" font-weight="700" font-size="24">登録入口壁・設計参考｜GLB実三角の独立正投影</text>',
'<text x="28" y="66" fill="#b7c4c0" font-size="15">通常3D・アプリ画面ではない。実GLBの頂点のみ、表示色・照明は参考。</text>']
for col,variant in enumerate(('t120','t300')):
 m,triangles=data[variant];th=m['sourceThicknessTicks']/10;x=25+col*585
 for row,(label,theta,phi)in enumerate((('正面',0,0),('斜め',38,15))):
  y=85+row*490;cx=x+280;cy=y+245
  out.append(f'<rect x="{x}" y="{y}" width="565" height="475" rx="10" fill="#1f2c2e" stroke="#405452"/>')
  out.append(f'<text x="{x+18}" y="{y+29}" font-size="19" fill="#f3f0e5" font-weight="700">{variant.upper()} ｜登録厚 {th:g} mm ｜ {label}</text>')
  thd=math.radians(theta);phd=math.radians(phi);d=(math.sin(thd)*math.cos(phd),math.sin(phd),math.cos(thd)*math.cos(phd));r=norm(cross((0,1,0),d));u=norm(cross(d,r));light=norm((.5,.8,.6))
  faces=[]
  for role,tri in triangles:
   normal=norm(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])))
   if dot(normal,d)<=1e-9:continue
   loc=[sub(v,target)for v in tri];pts=[(cx+scale*dot(v,r),cy-scale*dot(v,u))for v in loc];depth=sum(dot(v,d)for v in loc)/3
   shade=.68+.32*max(0,dot(normal,light));color='#'+''.join(f'{round(z*shade):02x}'for z in colors[role]);faces.append((depth,pts,color))
  for _,pts,color in sorted(faces,key=lambda x:x[0]):
   # Same-color thin screen stroke only to suppress raster cracks between exact projected triangles.
   points=' '.join(fmt(x)+','+fmt(y)for x,y in pts);out.append(f'<polygon points="{points}" fill="{color}" stroke="{color}" stroke-width=".18" stroke-linejoin="round"/>')
  out.append(f'<text x="{x+18}" y="{y+452}" font-size="14" fill="#b7c4c0">固定縮尺 105px/m ／ 開口 W1600・H2100 mm（設計値）</text>')
out.extend(['<rect x="29" y="1082" width="22" height="16" fill="#dcd1b8"/><text x="60" y="1096" fill="#e3e8df" font-size="15">登録壁 H2600 mm</text>',
'<rect x="298" y="1082" width="22" height="16" fill="#7599b0"/><text x="329" y="1096" fill="#e3e8df" font-size="15">旧上部参考 t160 mm（既存切欠き保持）</text>',
'<text x="29" y="1125" fill="#f5b986" font-size="15">通常ファサードの所有競合はHOLD。外部ファサード・家具・施工・実通過幅を含まない。</text>',
'<text x="29" y="1148" fill="#b7c4c0" font-size="12">原本 GLB 由来 / 固定カメラ比較 / JIS・施工・承認・材質光学未確認</text></svg>'])
a.svg.write_text('\n'.join(out),encoding='utf-8')
print(json.dumps({'state':'ACTUAL_GLB_TRIANGLE_ORTHOGRAPHIC_REFERENCE_ONLY','svgSha':hashlib.sha256(a.svg.read_bytes()).hexdigest(),'inputGlbSha':{k:v[0]['referenceGlbSha']for k,v in data.items()},'triangles':{k:len(v[1])for k,v in data.items()},'fixedScalePxPerM':scale,'scope':'not app renderer/normal facade/physical materials'},indent=2))
