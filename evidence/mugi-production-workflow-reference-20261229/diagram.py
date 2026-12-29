"""Source-backed layout comparison; not runtime/assembly screenshot.
Actual existing model studio thumbnails are labeled separately and no fake stacked CG."""
import pathlib,json,sys,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from matplotlib.font_manager import FontProperties
from PIL import Image
p=pathlib.Path(sys.argv[1]);j=json.load(open(p/'production-layout.json'))
jp=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc');bold=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
prefix='fixture-fictional-bakery-mugi-20261227-'
floors=[v for v in j['inventory'] if v['placementMode']=='floor']
lex={'blast':'急速冷却','fridge':'冷蔵','mixer':'ミキサー','proofer':'ホイロ','sink':'シンク','ingredient-rack':'材料棚','cart-a':'カート','cart-b':'カート','prep-large':'作業台 1800','prep-mid':'作業台 1500','prep-small':'作業台 900'}
fig=plt.figure(figsize=(17.2,11),dpi=125,facecolor='#f5f8fa')
fig.text(.035,.970,'麦ノ庭 BAKERY｜400×300mm 天板ラインの設計比較',fontproperties=bold,fontsize=24,color='#152d42',va='top')
fig.text(.035,.915,'現行30什器の原寸データと元6動線から作成した独立参考図（アプリ画面・実採用ではない）',fontproperties=jp,fontsize=13,color='#506676')
grid=fig.add_gridspec(2,2,left=.055,right=.975,top=.85,bottom=.135,wspace=.12,hspace=.40)
def setup(ax,title,subtitle):
 ax.set_aspect('equal');ax.set_xlim(0,9600);ax.set_ylim(5300,0);ax.set_facecolor('white')
 ax.set_xticks([0,2000,4000,6000,8000,9600]);ax.set_xticklabels(['0','2','4','6','8','9.6'],fontsize=8,color='#546b7d')
 ax.set_yticks([0,1800,3000,5300]);ax.set_yticklabels(['0','1.8','3.0','5.3'],fontsize=8,color='#546b7d')
 ax.set_title(title,fontproperties=bold,fontsize=15,color='#152d42',loc='left',pad=16);ax.text(0,1.006,subtitle,fontproperties=jp,fontsize=9.5,color='#466071',transform=ax.transAxes,va='bottom')
 for sp in ax.spines.values():sp.set_color('#9fb2bd')
 for key in ['kitchen-cross','kitchen-to-sales']:
  x,y,w,d=j['sourceRoutes'][key]['rectMm'];ax.add_patch(Rectangle((x,y),w,d,facecolor='#d8e9f8',edgecolor='#6e9fc0',lw=.6))
 ax.text(4700,2470,'製造横断 1200 mm（元動線）',ha='center',va='center',fontproperties=jp,fontsize=10,color='#31668d')
 ax.add_patch(Rectangle((4950,300),1200,1200,fill=False,linestyle='--',edgecolor='#c69b22',lw=1.5))
 ax.set_xlabel('原寸座標 [m]',fontproperties=jp,fontsize=8,color='#546b7d',labelpad=2)
def present(ax,skip):
 for f in floors:
  name=f['id'].removeprefix(prefix)
  if name not in lex or f['id'] in skip:continue
  x,y,w,d=f['rectMm'];is_old=name in ['proofer','cart-a','cart-b'];col='#e5a86d' if is_old else '#c6d0d8'
  ax.add_patch(Rectangle((x,y),w,d,facecolor=col,edgecolor='#687c88' if not is_old else '#ab713a',lw=.8))
  font=8 if w>650 else 7
  text=lex[name]
  if name=='proofer':text='4E\n450×350'
  elif name in ['cart-a','cart-b']:text='620'
  elif name in ['blast','fridge','mixer']:text=lex[name]
  ax.text(x+w/2,y+d/2,text,ha='center',va='center',fontproperties=jp,fontsize=font,color='#283e4b',rotation=90 if w<600 and d>630 else 0)
def candidate(ax,scenario):
 present(ax,scenario['hypotheticalRemovedSourceIds'])
 for i,s in enumerate(scenario['stations']):
  x,y,w,d=s['closedStaticReferenceRectMm'];ax.add_patch(Rectangle((x,y),w,d,facecolor='#34967f',edgecolor='#174f44',lw=1.0))
  name=s['name'];lab='5ME' if name.startswith('MBKH') else '4ME\n＋架台' if '+ MBK-4M' in name else '4ME\n＋5ME' if name.startswith('MBCO') else 'MT18'
  ax.text(x+w/2,y+d/2,lab,ha='center',va='center',fontproperties=bold,fontsize=8,color='white')
  if s['doorEndpointBoundingStripMm']:
   x2,y2,w2,d2=s['doorEndpointBoundingStripMm'];ax.add_patch(Rectangle((x2,y2),w2,d2,facecolor='#f7c8c1',edgecolor='#b44a3a',lw=.8,hatch='///',alpha=.75))
   margin=int(s['marginFromEndpointToKitchenCrossMm'])
   ax.annotate(f'{margin}',xy=(x2+w2/2,y2+d2),xytext=(x2+w2/2,1770),fontproperties=bold,fontsize=8,color='#8b382f',ha='center',va='bottom',arrowprops=dict(arrowstyle='-',color='#8b382f',lw=.8))
 # preserve opening source note, not asserted swept area.
 ax.text(7400,1280,'扉前端帯：図面値の\n矩形参考（実掃引ではない）',fontproperties=jp,fontsize=8,color='#8b382f',ha='center')
ax=fig.add_subplot(grid[0,0]);setup(ax,'01 現行：焼成機が未配置','ホイロ450×350／カート600×400：天板の互換性未確認')
present(ax,[]);ax.text(5550,930,'焼成機\n未配置',ha='center',va='center',fontproperties=bold,fontsize=9,color='#a27b17');ax.text(1200,4600,'620 ×2',fontproperties=jp,fontsize=9,color='#a26732',ha='center')
ax=fig.add_subplot(grid[0,1]);setup(ax,'02 A案：400×300 統一・独立作業点','4ME＋専用架台／5ME／MT18 ×2　（作業場所を分ける比較案）');candidate(ax,j['scenarios'][0])
ax=fig.add_subplot(grid[1,0]);setup(ax,'03 B案：400×300 統一・省スペース構成','メーカー組合せ 4ME＋5ME W700×D800×H1410　（取付・支持未確認）');candidate(ax,j['scenarios'][1])
ax=fig.add_subplot(grid[1,1]);ax.axis('off');ax.set_title('04 実際に制作済みの単体モデル',fontproperties=bold,fontsize=15,color='#152d42',loc='left',pad=16)
imgs=[('/tmp/mbco4me-reuse/studio-B-v2/front-oblique.png','MBCO-4ME\n12/29修正実レンダー'),(str(p/'mbkh5me-studio/visual/front.png'),'MBKH-5ME\n12/28実レンダー'),('/tmp/mbrc-mt18-ref/studio/front-oblique.png','MBRC-MT18\n12/29新規実レンダー')]
for i,(path,lab) in enumerate(imgs):
 aa=ax.inset_axes([i*.335,.27,.315,.63]);aa.axis('off');aa.imshow(Image.open(path));aa.text(.5,-.035,lab,fontproperties=jp,fontsize=9,ha='center',va='top',transform=aa.transAxes,color='#344b59')
ax.text(.02,.015,'すべて単体モデル・原寸raw検証あり／通常未登録・外観HOLD。\n組合せCGや実際の載置・営業運転を表す画像ではない。',fontproperties=jp,fontsize=10,color='#4c606b',va='bottom',transform=ax.transAxes)
fig.text(.045,.087,'A/Bとも元他14床什器・6動線・5壁の閉静止/扉前端参考矩形に正重複0。',fontproperties=bold,fontsize=13,color='#1b685e')
fig.text(.045,.049,'熱・排気・給排水・電気・架台荷重/接合・開閉掃引・実作業動線・処理能力は未判定。台帳/数量/見積/元正本は変更なし。',fontproperties=jp,fontsize=11,color='#546573')
fig.savefig(p/'mugi-production-workflow-reference.png',dpi=125,facecolor=fig.get_facecolor())
