from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,hashlib
P=Path;D=P('/tmp/atelier-b2-agx-distribution-v1-actual');r=json.load(open(D/'independent.json'));assert r['terminal']=='B2_AGX_OBSERVED_DISTRIBUTION_MAPPING_DECOMPOSITION_PASS_ONLY' and all(r['gates'].values());O=P('/workspace/scratch/ccdb7c42ce26/b2-agx-distribution-actual-card.png');assert not O.exists()
canvas=Image.new('RGB',(1328,820),'#14222d');g=ImageDraw.Draw(canvas);font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';F=lambda n,b=False:ImageFont.truetype(bold if b else font,n);deftext=lambda x,y,t,n=18,c='#eaf2f4',b=False:g.text((x,y),t,fill=c,font=F(n,b))
deftext(25,20,'B2 | Actual AgX display-distribution replay',31,b=True);deftext(25,62,'Same existing EXR data • fixed camera • no new render • local diagnostic PASS, original quality HOLD',18,'#a5bdc7')
for i,(f,label) in enumerate([('A0-replay.png','32 spp • actual EXR replay'),('B96-replay.png','96 spp • actual EXR replay')]):
 x=25+650*i;im=Image.open(D/f).convert('RGB');assert im.size==(640,360);canvas.paste(im.resize((640,360)),(x,102));g.rectangle((x+300,102+230,x+340,102+270),outline='#5fedcf',width=2);deftext(x+4,468,label,20,'#dceff2',True)
for i,(f,label,val) in enumerate([('A0-replay.png','32 • observed ROI',129.419794875),('B96-replay.png','96 • observed ROI',141.6468475),('A0-floor-mean-patch.png','32 • diagnostic mean patch',145.4074),('B96-floor-mean-patch.png','96 • diagnostic mean patch',145.4074)]):
 x=25+325*i;im=Image.open(D/f).convert('RGB').crop((300,230,340,270)).resize((155,155),Image.Resampling.NEAREST);canvas.paste(im,(x+73,510));deftext(x,673,label,15,'#c2d7df');deftext(x,699,f'{val:.2f} DN',22,'#70d2c9',True)
deftext(25,754,'Observed delta +12.23 DN • mean-RGB patches equal • distribution gap accounts for replay delta',17,'#f0b675',True);deftext(25,783,'Diagnostic patches are not production renders. This does not prove radiometric convergence or whole-scene quality.',15,'#a5bdc7')
canvas.save(O);print(str(O),hashlib.sha256(O.read_bytes()).hexdigest())
