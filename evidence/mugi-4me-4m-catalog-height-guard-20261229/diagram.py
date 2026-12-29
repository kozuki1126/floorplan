"""Original data visualization using own existing actual solo renders only; never a stacked render."""
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from matplotlib.font_manager import FontProperties
from pathlib import Path
import json
from PIL import Image
p=Path('/tmp/mugi-pair-envelope');q=json.loads((p/'receipt.json').read_text())
assert q['terminal']=='PASS_SOURCE_NOMINAL_PAIR_DIMENSION_NEGATIVE_PROXY_TEST_ONLY_MOUNTING_HOLD'
jp=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc');b=FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
fig=plt.figure(figsize=(15.2,9.3),dpi=125,facecolor='#f4f8fa')
fig.text(.035,.965,'麦ノ庭 BAKERY｜焼成機と専用架台の高さ整合',fontproperties=b,fontsize=25,color='#173246',va='top')
fig.text(.035,.912,'MBCO-4ME ＋ MBK-4M　メーカーの組合せ寸法と既存実モデルを独立照合',fontproperties=jp,fontsize=14,color='#4a6676')
fig.text(.035,.868,'01 単体モデル：実制作済み',fontproperties=b,fontsize=17,color='#173246')
fig.text(.377,.868,'02 メーカー寸法だけの断面模式図',fontproperties=b,fontsize=17,color='#173246')
fig.text(.720,.868,'03 単純合成は不整合',fontproperties=b,fontsize=17,color='#173246')
for y,path,title,detail in [
 (.55,'/tmp/mbco4me-reuse/studio-B-v2/front-oblique.png','MBCO-4ME','H580 = 50 アジャスト ＋ 530 本体'),
 (.21,'/tmp/mbk4m-ref/studio-v2/front-oblique.png','MBK-4M','H850 = 150 脚 ＋ 660 本体 ＋ 40 天板')
]:
 ax=fig.add_axes([.04,y,.16,.26]);ax.imshow(Image.open(path));ax.axis('off')
 fig.text(.206,y+.177,title,fontproperties=b,fontsize=13,color='#173246')
 fig.text(.206,y+.130,detail.replace(' ＋ ','\n＋ '),fontproperties=jp,fontsize=11,color='#3c5968',va='top')
 fig.text(.206,y+.045,'単体の実レンダー',fontproperties=jp,fontsize=10,color='#748993')
ax=fig.add_axes([.376,.21,.314,.59]);ax.set_xlim(-200,960);ax.set_ylim(0,1610);ax.set_aspect('equal');ax.axis('off')
ax.add_patch(Rectangle((0,0),700,850,facecolor='#d0dbe2',edgecolor='#58778a',linewidth=1.8));ax.add_patch(Rectangle((0,850),700,530,facecolor='#e4b8a9',edgecolor='#a2533d',linewidth=1.8))
ax.plot([0,700],[850,850],color='#9a4b35',linewidth=3,linestyle='--')
ax.add_patch(Rectangle((550,1380),85,120,fill=False,edgecolor='#a2533d',linestyle='--',lw=1.5))
ax.text(350,398,'専用架台\n850',fontproperties=b,fontsize=18,color='#355971',ha='center',va='center')
ax.text(350,1100,'焼成機本体区分\n530',fontproperties=b,fontsize=17,color='#883b2b',ha='center',va='center')
ax.text(350,882,'接合・固定方法未確認',fontproperties=jp,fontsize=10,color='#8b3927',ha='center')
for y0,y1,x,label,col in [(0,850,-85,'850','#355971'),(850,1380,-85,'530','#a2533d'),(0,1380,805,'1,380','#173246'),(1380,1500,805,'120','#a2533d')]:
 ax.annotate('',xy=(x,y1),xytext=(x,y0),arrowprops=dict(arrowstyle='<->',color=col,lw=1.5))
 ax.text(x+(-17 if x<0 else 22),(y0+y1)/2,label,fontproperties=b,fontsize=12,color=col,va='center',rotation=90)
ax.text(350,1555,'上部排気120（加算参考）',fontproperties=jp,fontsize=11,color='#a2533d',ha='center')
ax.text(350,-28,'水平 W700 × D700：カタログ名目',fontproperties=jp,fontsize=11,color='#355971',ha='center',va='top')
fig.text(.391,.173,'実機の搭載方法・接合構造を描いたものではない。',fontproperties=jp,fontsize=10,color='#a2533d')
fig.text(.722,.797,'脚を保持して重ねた場合',fontproperties=b,fontsize=13,color='#173246')
fig.text(.722,.751,'850 ＋ 580 ＝ 1,430 mm',fontproperties=b,fontsize=18,color='#a2533d')
fig.text(.722,.706,'カタログ 1,380 mm と +50 mm不一致',fontproperties=jp,fontsize=12,color='#a2533d')
fig.text(.722,.650,'高さだけ揃える処理も不可',fontproperties=b,fontsize=13,color='#173246')
fig.text(.722,.613,'4脚位置 × 3LOD＝12独立raw ray',fontproperties=jp,fontsize=11,color='#4a6676')
ax2=fig.add_axes([.729,.316,.235,.266]);ax2.set_xlim(0,10);ax2.set_ylim(847.8,851);ax2.axis('off')
# original abstract layer section diagnostic. Both part proxies only.
ax2.add_patch(Rectangle((.5,848.8),8.8,1.2,facecolor='#d0dbe2',edgecolor='#58778a',lw=1.3))
ax2.add_patch(Rectangle((3.6,847.8),2.4,2.0,facecolor='#dbad9d',edgecolor='#a2533d',alpha=.8))
ax2.add_patch(Rectangle((3.6,848.8),2.4,1.0,facecolor='#c83e31',edgecolor='#8c3028',alpha=.9))
ax2.text(.62,850.17,'架台天板の実raw 848.8–850',fontproperties=jp,fontsize=11,color='#355971')
ax2.text(6.15,849.22,'重複 1.0 mm',fontproperties=b,fontsize=13,color='#a2533d',va='center')
ax2.text(.62,848.12,'単純な高さ調整をした場合の脚形状',fontproperties=jp,fontsize=10,color='#a2533d')
fig.text(.722,.273,'これは不正な合成を除外する検証。',fontproperties=b,fontsize=11,color='#a2533d')
fig.text(.722,.236,'取付金具4点は資料に記載あり。\n形状・固定・耐荷重は未確認。',fontproperties=jp,fontsize=11,color='#4a6676',va='top')
fig.text(.035,.103,'資料：メーカー図06928（2017.2）／04184（2007.2）／公式カタログ p29（組合せ寸法）',fontproperties=jp,fontsize=12,color='#4a6676')
fig.text(.035,.061,'施工・実載置の承認なし。原モデル2点を保持、組合せGLB/CG・登録・数量・見積は変更していない。',fontproperties=b,fontsize=12,color='#a2533d')
fig.savefig(p/'MUGI-4ME-4M-height-guard.png',dpi=125,facecolor=fig.get_facecolor())
