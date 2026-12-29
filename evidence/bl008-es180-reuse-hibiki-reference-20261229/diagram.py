"""Actual HIBIKI source rectangle comparison (not screenshot/approved plan).
Historical ES180 studio thumbnail is original 12/27 actual archived PNG."""
import pathlib,sys,json,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from matplotlib.font_manager import FontProperties
from PIL import Image
p=pathlib.Path(sys.argv[1]);native=pathlib.Path(sys.argv[2]);j=json.load(open(p/'native-fit.json'));doc=json.load(open(native))
jp=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
bold=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
def box(f):
 x,y,w,d=[1000*f[k] for k in ['x','y','width','depth']];cx=x+w/2;cy=y+d/2
 if f['rotation']%180:return [cx-d/2,cy-w/2,d,w]
 return [x,y,w,d]
others=[f for f in doc['fixtures'] if 'island-' not in f['id']]
fig=plt.figure(figsize=(15.3,8.3),facecolor='#f5f8fa',dpi=140)
fig.text(.035,.968,'HIBIKI｜冷蔵アイランド改良の比較参考',fontsize=23,fontproperties=bold,color='#152d42',va='top')
fig.text(.035,.914,'実ネイティブ配置＋元動線の座標から作成した独立計画図（アプリ画面ではない）',fontsize=13,fontproperties=jp,color='#436075')
spec=fig.add_gridspec(1,4,left=.045,right=.975,bottom=.18,top=.86,wspace=.13,width_ratios=[1,1,1,.95])
panels=[(j['scenarios'][0],'01 現行 ES120 × 2','390 L｜元位置','#3781c0'),(j['scenarios'][2],'02 ES180 同中心90°','606 L｜間隔不足の懸念','#b36435'),(j['scenarios'][5],'03 ES180 再配置90°','606 L｜独立設計試案','#1b8675')]
for k,(s,title,sub,col) in enumerate(panels):
 ax=fig.add_subplot(spec[k]);ax.set_facecolor('#fff');ax.set_aspect('equal');ax.set_xlim(7500,11700);ax.set_ylim(11800,5700)
 ax.set_xticks([7800,8900,10200,11500]); ax.set_xticklabels(['7.8','8.9','10.2','11.5'],fontsize=8,color='#577084')
 ax.set_yticks([6100,7600,9100,10600,11600]);ax.set_yticklabels(['6.1','7.6','9.1','10.6','11.6'],fontsize=8,color='#577084')
 ax.set_title(title,fontsize=14,fontproperties=bold,color='#152d42',loc='left',pad=24);ax.text(0,1.018,sub,transform=ax.transAxes,fontproperties=jp,fontsize=10,color=col)
 for spine in ax.spines.values():spine.set_color('#c8d3de')
 for rid,r in j['sourceRoutes'].items():
  if rid not in ['east-shop','cold-front','rear-shop-cross','front-cross']:continue
  x,y,w,d=r['rect'];ax.add_patch(Rectangle((x,y),w,d,facecolor='#d4e7f7',edgecolor='#5d91ae',lw=.7,alpha=.8))
 for f in others:
  x,y,w,d=box(f)
  ax.add_patch(Rectangle((x,y),w,d,facecolor='#c9cdd1',edgecolor='#828e98',lw=.7))
 for i,r in enumerate(s['candidates']):
  x,y,w,d=r['rotatedRectMm'];ax.add_patch(Rectangle((x,y),w,d,facecolor=col,edgecolor='#183945',lw=1.4,alpha=.9))
  name=r['model'].replace('SAR-','').replace('FU','')
  label=name+'\n'+str(int(w))+'×'+str(int(d))
  ax.text(x+w/2,y+d/2,label,ha='center',va='center',fontsize=9.5,fontproperties=bold,color='white',rotation=90 if d>w else 0)
 # fixed original route labels, actual rects from study source
 ax.text(8350,6800,'東通路\n1100',fontsize=9,fontproperties=jp,color='#376d94',ha='center',va='center')
 ax.text(10850,6800,'冷蔵前\n1300',fontsize=9,fontproperties=jp,color='#376d94',ha='center',va='center')
 r0=s['candidates'][0]['rotatedRectMm'];r1=s['candidates'][1]['rotatedRectMm']; y0=r0[1]+r0[3];y1=r1[1]
 xarr=9585
 ax.annotate('',xy=(xarr,y0),xytext=(xarr,y1),arrowprops=dict(arrowstyle='<->',color=col,lw=1.5))
 gap=int(s['interUnitDepthGapMm'])
 # 130 mm tiny gap label outside the rectangle to avoid hiding evidence.
 if gap<300: ax.annotate(f'{gap} mm',xy=(xarr,(y0+y1)/2),xytext=(10130,(y0+y1)/2-320),ha='center',color='#a04c2c',fontsize=9,arrowprops=dict(arrowstyle='-',color='#a04c2c'))
 else:ax.text(xarr+100,(y0+y1)/2,f'{gap} mm',color=col,fontsize=9,fontproperties=bold,rotation=90,ha='center',va='center',bbox=dict(facecolor='white',edgecolor='none',pad=1))
 ax.text(.02,-.07,'軸：m（原寸座標）',transform=ax.transAxes,fontsize=8,fontproperties=jp,color='#557080')
ax=fig.add_subplot(spec[3]);ax.axis('off');im=Image.open(p/'studio/studio/oblique/oblique-near.png').convert('RGB')
ax.imshow(im);ax.set_title('SAR-ES180FU 既存実モデル',fontproperties=bold,fontsize=13,color='#152d42',loc='left',pad=20)
ax.text(.02,-.08,'過去実 Blender 2026/12/27\n原寸・3LOD raw 合格 / 全体外観 HOLD\n通常アセット未登録',transform=ax.transAxes,fontproperties=jp,fontsize=10,color='#344b59',va='top',linespacing=1.6)
fig.text(.04,.117,'03 は現行他26什器・元12動線・元5壁と公称矩形の正重複0。',fontproperties=bold,fontsize=13,color='#1b685e')
fig.text(.04,.079,'温度帯・通気向き・配線・支持荷重・実営業動線・施工/安全性は未判定。容量はメーカー資料値の加算のみ。',fontproperties=jp,fontsize=11,color='#485a64')
fig.text(.04,.047,'設計原本・数量・見積・通常登録は変更なし。',fontproperties=jp,fontsize=10,color='#647581')
fig.savefig(p/'hibiki-es180-reference-layout.png',dpi=140,facecolor=fig.get_facecolor())
