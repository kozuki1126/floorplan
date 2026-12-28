"""Evidence sheet from exact current actual A0/B pixels only; no synthesis/render."""
import argparse,hashlib,json,pathlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
R=P('/tmp/w5-bread32-presentation-replay-lowres-actual');OLD=P('/tmp/mugi-rimg-sales-bread1-V2-actual')
def need(v,k):
 if not v:raise ValueError(k)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('out',type=P);ap.add_argument('receipt_sha');a=ap.parse_args()
 rb=(R/'receipt.json').read_bytes();need(H(rb)==a.receipt_sha,'receipt-pin');r=json.loads(rb);frames={q['role']:q for q in r['frames']}
 need('A0'in frames and 'B'in frames and r['historicCompanionBDecodedExact'] and r['historicCompanionMasksDecodedExact'] and all(r['sourceMasks']['gates'].values())and all(r['optical']['gates'].values()),'verified-A0-B-required')
 need(r['presentationBinding']['presentationJobFingerprintSha256']=='0559a1207e465ada2c8da1b146b721f0594db71e9dfa3a59c624e0e1d49c3f89'and r['rawSHA']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','presentation-binding')
 need(r['presentationBinding']['job']['profile']['width']==640 and r['presentationBinding']['job']['profile']['height']==360 and r['presentationBinding']['job']['profile']['samples']==32,'lowres-only')
 ims={}
 for role in ('A0','B'):
  p=R/(role+'.png');b=p.read_bytes();im=Image.open(p);need(im.mode=='RGB'and im.size==(640,360)and H(b)==frames[role]['pngSHA']and H(im.tobytes())==frames[role]['decodedRGBSHA'],'actual-pixels:'+role);ims[role]=im.copy()
 need(ims['A0'].tobytes()==Image.open('/tmp/mugi-rimg-fixed-sales-render-A0-v1/actual.png').tobytes()and ims['B'].tobytes()==Image.open(OLD/'B.png').tobytes(),'historical-replay-exact')
 need(sum(r['sourceMasks']['counts'])==972 and sum(n>=4 for n in r['sourceMasks']['counts'])==28,'historical-props-readback')
 a1='A1'in frames and r.get('A0A1DecodedExact')is True
 if a1:need(Image.open(R/'A1.png').tobytes()==ims['A0'].tobytes(),'actual-rollback')
 im=Image.new('RGB',(1380,665),'#f1f4f7');dr=ImageDraw.Draw(im)
 font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
 def tx(x,y,t,size=17,col='#172c3d',strong=False):dr.text((x,y),t,font=ImageFont.truetype(bold if strong else font,size,index=0),fill=col)
 tx(28,18,'麦ノ庭 BAKERY｜既存CGパン32点の実接続診断',27,strong=True)
 tx(28,57,'別の640×360／32spp 実描画です。先行720p／96spp原画像とは混同しません。',17,col='#506678')
 tx(28,94,'A0｜元W5 GLBのみ（空棚）',19,strong=True)
 tx(712,94,'B｜同じGLB + 既存CG演出32点',19,strong=True)
 Y=127;im.paste(ims['A0'],(28,Y));im.paste(ims['B'],(712,Y))
 tx(28,493,'固定24mm・seed17・15灯・CPU1。設計/設備/価格/通常GLBは変更なし。',16)
 tx(712,493,'28点が可視、972pxで直接確認（画面の0.42%）。',16)
 tx(28,537,'A0/Bの旧実画像との復元一致・支持ray 288本・原source/owner mask一致を確認。',17,strong=True)
 tx(28,575,'復元A1 '+('実一致済み、最終独立監査は別。' if a1 else '進行中、最終判定は未確定。')+' 総合美観はHOLD（商品は小さい、ノイズ・素材・店舗らしさ不足）。',16)
 tx(28,614,'出自：W5 GLB c8c44ef8… / presentation job 0559a120… / 架空CGのみ・実在SKU、在庫、販売計画ではない。',14,col='#506678')
 need(not a.out.exists(),'fresh-sheet');im.save(a.out,compress_level=6)
 out=Image.open(a.out);need(out.crop((28,Y,668,Y+360)).tobytes()==ims['A0'].tobytes()and out.crop((712,Y,1352,Y+360)).tobytes()==ims['B'].tobytes(),'sheet-original-pixels')
 print(json.dumps({'terminal':'PASS_CURRENT_LOWRES_ACTUAL_AB_EVIDENCE_SHEET_ONLY','sheetSHA':H(a.out.read_bytes()),'receiptSHA':a.receipt_sha,'A0':frames['A0'],'B':frames['B'],'originalPixelsUnmodified':True,'A1RollbackExactAtSheetTime':a1,'presentationJobFingerprintSha256':r['presentationBinding']['presentationJobFingerprintSha256'],'directPropPixels':972,'visibleProps':28,'highresIncluded':False,'wholeQualityAdmission':False,'videoAdmission':False},sort_keys=True,indent=2))
if __name__=='__main__':main()
