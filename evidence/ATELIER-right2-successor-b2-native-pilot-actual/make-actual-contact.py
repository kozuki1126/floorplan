from PIL import Image,ImageDraw,ImageFont
import pathlib,hashlib,json,io
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();p=P('/tmp/atelier-right2-successor-b2-v1-pilot-actual');v=P('/tmp/atelier-right2-successor-b2-v1-pilot-video-actual')
b=(p/'receipt.json').read_bytes();r=json.loads(b);assert H(b)=='13dab10e54da876cc5cd7082375235410ca646a4847019f983c4e2b4bb80a507'and len(r['frames'])==10 and r['terminal']=='CAPTURED_ALL_10_B2_NATIVE_PILOT_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW'
e=(v/'receipt.json').read_bytes();er=json.loads(e);assert H(e)=='ec3aacfcc5111876902b546051a28a1eef9c27d7357b85fcddf93cd07d4ce42e'and er['mp4SHA']=='b70cd3ce4f0650304bfcd418f481d728b6826ce9276a0ecc7564551a031efcea'and er['nativeFrames']==10 and er['decodedFrames']==10 and er['noAudio']and er['interpolatedFrames']==0
im=Image.new('RGB',(1480,776),(19,28,39));d=ImageDraw.Draw(im);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,t,size=24,color=(235,240,245),b=False):d.text((x,y),t,font=ImageFont.truetype(bold if b else font,size,index=0),fill=color)
tx(42,26,'ATELIER 8.4 | 商品閲覧の実ウォークスルー',36,b=True);tx(42,83,'実際の10画像を連続再生・2.5秒 / 4fps / 320×180・無音 / 補間なし',22,(155,170,182))
for j,i in enumerate([0,4,9]):
 f=r['frames'][i];raw=(p/f['file']).read_bytes();assert H(raw)==f['sha256'];x=42+j*474;tx(x,143,f"実フレーム {i} / t={i/4:.2f} s",25,b=True);im.paste(Image.open(io.BytesIO(raw)).convert('RGB').resize((448,252),Image.Resampling.NEAREST),(x,190));tx(x,454,f"商品1 {f['denseCounts']['left1Cloth']:,} / 商品2 {f['denseCounts']['left2Cloth']:,} px",20);tx(x,490,'可視領域・カメラ・画像ソース照合 PASS',19,(155,221,206))
d.rounded_rectangle((42,550,1438,742),radius=18,fill=(31,44,58))
tx(65,568,'動画とデータの整合性：PASS',27,(155,221,206),True)
tx(65,612,'全10枚を実レンダリングし、順序・無音・画素検査を確認。',23)
tx(65,659,f"輸送誤差 MAE最大 {er['maxMAE']:.3f} DN / PSNR最小 {er['minPSNR']:.3f} dB",21)
tx(797,568,'ビジュアル品質：HOLD',27,(255,177,102),True)
tx(797,612,'ノイズ・商品密度・照明・空間演出が未完成。',22)
tx(797,659,'実験動画。24fpsの滑らかさ、外部動線は未検証。',21)
f=P('/tmp/atelier-b2-native-pilot-contact.png');assert not f.exists();im.save(f);print(f,H(f.read_bytes()),f.stat().st_size)

