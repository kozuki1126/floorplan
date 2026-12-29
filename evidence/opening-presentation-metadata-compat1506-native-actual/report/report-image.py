from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import hashlib,json
D=P(__file__).resolve().parent;W=P('/tmp/opening-presentation-metadata-compat1506-native-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();a=W/'a0/legacy/plan.svg';b=W/'b/selected/plan.svg';assert a.read_bytes()==b.read_bytes();assert H(a)=='5ad71a549716a3399a713830ee7dc744c50127a450cc63ce5923c82e1619b8da';r=json.loads((D/'independent.json').read_text());assert r['terminal']=='PASS_DIRECT_EAST34_NATIVE_METADATA_A0_B_A1_SCOPE_ONLY'
source=Image.open(D/'actual-east34-plan.png').convert('RGB');assert source.size==(1400,990);im=Image.new('RGB',(1440,1210),'#edf2ee');d=ImageDraw.Draw(im);im.paste(source,(20,115));font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def t(x,y,s,size,fill='#25352f',b=False):d.text((x,y),s,font=ImageFont.truetype(bold if b else font,size),fill=fill)
t(30,20,'外観設定の互換性｜朝灯珈琲・実データ図面',35,b=True);t(31,68,'A0 旧版・B ガラス設定選択版：SVGの全バイト一致（同一実図面を1枚掲載）',23,'#4c6458');t(30,1120,'旧版／未選択／解除 33件一致　　選択時の図面・DXF・CSV・3D部分モデル等 8件一致',23,b=True);t(30,1160,'設定は保存・再読込に保持。表示は既定OFF。部分GLBのみ検証、実機・施工・防火は未検証。',21,'#4c6458');out=D/'actual-native-metadata-report.png';assert not out.exists();im.save(out);print(out,H(out),out.stat().st_size)
