/** Separate, deterministic drawing of a non-stock custom plate. Not a normal export. */
import {CHECKOUT_CUSTOM_PLATE_INTENTS,validateCheckoutCustomPlate,type CheckoutCustomPlateContext,type CheckoutCustomPlateDraftV1,type CheckoutCustomPlateSession,type CheckoutCustomPlateRecipeV1,type CheckoutPlateFailure} from './checkoutCustomPlateReferenceV1';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const mm=(n:number)=>String(n/10);
const sign=(n:number|null)=>n===null?'未確認':n===0?'0':n<0?'−'+mm(-n):'+'+mm(n);
const pos=(n:number)=>String(Number(n.toFixed(6))); // page coordinates only; source geometry exact integer tenths
const rect=(role:string,x:number,y:number,w:number,h:number,attrs='')=>'<rect data-role="'+role+'" x="'+pos(x)+'" y="'+pos(y)+'" width="'+pos(w)+'" height="'+pos(h)+'" '+attrs+'/>';
const line=(role:string,x:number,y:number,x2:number,y2:number,attrs='')=>'<line data-role="'+role+'" x1="'+pos(x)+'" y1="'+pos(y)+'" x2="'+pos(x2)+'" y2="'+pos(y2)+'" '+attrs+'/>';
const text=(x:number,y:number,s:string,attrs='')=>'<text x="'+pos(x)+'" y="'+pos(y)+'" '+attrs+'>'+esc(s)+'</text>';
function svgOf(r:CheckoutCustomPlateRecipeV1,recipeJson:string):string{
 const {source,designer,reference}=r;
 const [fx,fy,fw,fd]=source.sourceFrame10;
 const planScale=20,planX=25,planY=55;
 const px=(v:number)=>planX+(v-fx)/10/planScale;
 const py=(v:number)=>planY+(v-fy)/10/planScale;
 const len=(v:number)=>v/10/planScale;
 const [x,y,w,d]=reference.plateRect10;
 const [W,D,T]=reference.localDimensions10,H=reference.topFl10,B=reference.bottomFl10;
 const elevationScale=H<=20000?20:50;
 const elen=(v:number)=>v/10/elevationScale;
 const baseY=258,baseX=28,plateY=baseY-elen(H),plateWidth=elen(W),plateHeight=elen(T);
 const sB=source.stock.find(s=>s.key==='B')!,sA=source.stock.find(s=>s.key==='A')!;
 const nominalStyle='fill="#f0f1f2" stroke="#536471" stroke-width=".35" stroke-dasharray="1.5 1"';
 const plateStyle='fill="#c8dbe4" stroke="#315a70" stroke-width=".45"';
 const nominalOutlines=reference.nominalBodyOutlines.map(b=>{
  const [bx,by,bw,bd]=b.rect10;return rect('custom-plate-stock-nominal-outline',px(bx),py(by),len(bw),len(bd),nominalStyle+' data-key="'+b.key+'"')+
   text(px(bx)+len(bw)/2,py(by)+len(bd)/2,b.key,'text-anchor="middle" font-size="5"');
 }).join('');
 const planData=rect('custom-plate-source-frame',planX,planY,len(fw),len(fd),'fill="none" stroke="#39454f" stroke-width=".4"')+
  nominalOutlines+
  rect('custom-plate-plan',px(x),py(y),len(w),len(d),plateStyle)+
  line('custom-plate-width-dimension',px(x),py(y)-5,px(x+w),py(y)-5,'stroke="#315a70" stroke-width=".3"')+
  line('custom-plate-width-witness-left',px(x),py(y)-6,px(x),py(y),'stroke="#315a70" stroke-width=".25"')+
  line('custom-plate-width-witness-right',px(x+w),py(y)-6,px(x+w),py(y),'stroke="#315a70" stroke-width=".25"')+
  text(px(x+w),py(y)-7,'W '+mm(W),'font-size="3.5" text-anchor="end"')+
  line('custom-plate-depth-dimension',px(x+w)+5,py(y),px(x+w)+5,py(y+d),'stroke="#315a70" stroke-width=".3"')+
  text(px(x+w)+7,py(y)+len(d)/2,'D '+mm(D),'font-size="3.5"')+
  text(planX,planY+len(fd)+8,'元枠 W '+mm(fw)+' × D '+mm(fd)+' ／ X '+mm(fx)+' Y '+mm(fy),'font-size="4"')+
  text(planX,planY+len(fd)+15,'A+B+C は寸法の加算例、配置・連結ではありません。','font-size="4"');
 const floor=line('custom-plate-fl-zero',baseX-4,baseY,baseX+48,baseY,'stroke="#536471" stroke-width=".3" stroke-dasharray="1.5 1"')+text(baseX+50,baseY+1,'FL 0','font-size="4"');
 const elevation=floor+
  rect('custom-plate-elevation',baseX,plateY,plateWidth,plateHeight,plateStyle)+
  line('custom-plate-fl-witness',baseX-6,plateY,baseX-6,baseY,'stroke="#315a70" stroke-width=".3"')+
  line('custom-plate-fl-witness-top',baseX-7,plateY,baseX,plateY,'stroke="#315a70" stroke-width=".25"')+
  line('custom-plate-fl-witness-bottom',baseX-7,baseY,baseX,baseY,'stroke="#315a70" stroke-width=".25"')+
  text(baseX+plateWidth+8,plateY-3,'上端 FL '+mm(H),'font-size="4"')+
  text(baseX+plateWidth+8,plateY+plateHeight+5,'下端 FL '+mm(B)+' ／ T '+mm(T),'font-size="4"')+
  text(baseX+plateWidth+8,plateY+plateHeight+12,'支持部材は図示しません。','font-size="4"');
 // Scope and source facts remain separate from the illustrative geometry.
 const right=[
  '元の継ぎ目仮定 '+mm(source.sourceJointEach10)+' mm／元残幅 '+mm(source.sourceResidual10)+' mm',
  (designer.seamScenario==='source-assumption'?'既存の仮定を明示選択':'別設計仮定')+'：継ぎ目 '+mm(designer.jointEach10)+' mm／箇所',
  '今回の残幅 '+mm(reference.maximumResidual10)+' mm ／ 特寸 W '+mm(W),
  '奥行 '+mm(D)+' ／ 残 '+mm(reference.depthResidual10)+' mm',
  '設計端余白 左 '+mm(designer.leftMargin10)+'／右 '+mm(designer.rightMargin10)+' mm',
  '特寸参考座標 X '+mm(x)+'／Y '+mm(y)+' mm',
  '天板上端 FL '+mm(H)+'／厚さ '+mm(T)+' mm',
  'A 小天板含む公称全高 '+mm(sA.nominal10[2])+' mm',
  'B 作業天板 FL '+(sB.staffFl10===null?'未確認':mm(sB.staffFl10))+' ／ 登録外形H '+(sB.modelEnvelopeTop10===null?'未確認':mm(sB.modelEnvelopeTop10)),
  'B 作業天板資料差 '+sign(reference.staffPlaneDifferences10.find(q=>q.key==='B')!.difference10)+' ／ 登録外形差 '+sign(reference.bEnvelopeTopDifference10)+' mm',
  '既製品高さを変更・加工する指示ではありません。',
  '設計目的：'+CHECKOUT_CUSTOM_PLATE_INTENTS[designer.designIntent],
  '特寸価格未確認・見積外'
 ];
 const details=right.map((v,i)=>text(240,56+i*9,v,'font-size="3.8"')).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" data-role="custom-plate-reference-drawing" data-conformity="not-certified" data-normal-export="false" data-plan-scale-denominator="'+planScale+'" data-elevation-scale-denominator="'+elevationScale+'" font-family="sans-serif">'+
  '<title>特寸天板・設計参考（非商品・通常図面外）</title><metadata>'+esc(recipeJson)+'</metadata>'+
  '<rect width="420" height="297" fill="#fff"/>'+rect('custom-plate-page-border',10,10,400,277,'fill="none" stroke="#39454f" stroke-width=".35"')+
  text(20,23,'特寸天板・設計参考（非商品・通常図面外）','font-size="7" font-weight="bold"')+
  text(20,33,'支持・接続・施工・実適合未確認 ／ 在庫・通常配置・見積・需要充足に反映しません。','font-size="4.5" fill="#854b13"')+
  text(25,43,'平面参考 1:'+planScale+' ／ mm','font-size="5" font-weight="bold"')+planData+
  text(240,44,'既製品資料と設計入力の差','font-size="5" font-weight="bold"')+details+
  text(25,146,'単体板のFL断面参考 1:'+elevationScale+' ／ mm　（独立板のみ）','font-size="5" font-weight="bold"')+elevation+
  text(240,179,'出典：ストア・エキスプレス／製品別資料','font-size="4" font-weight="bold"')+
  source.stock.map((st,i)=>'<a href="'+esc(st.sourceUrl)+'" target="_blank" rel="noreferrer">'+text(240,187+i*8,st.key+' '+st.sku+'　'+st.modelState+' ／ '+st.visualState,'font-size="3.5" fill="#205374"')+'</a>').join('')+
  text(240,221,'図は設計算術・独自参考形状。実固定／材料仕様／荷重／連続天板未確認。','font-size="3.5"')+
  text(240,229,'元の登録寸法・数量・価格・未配置要求は変更していません。','font-size="3.5"')+
  text(20,279,'元資料 '+source.sampleId+' ／ '+source.gapKey+' ／ '+source.sourceVersion,'font-size="3.2"')+
  text(20,284,'A3参考図・規格適合未認証 ／ 部材の製作・施工図ではありません。','font-size="3.2"')+
  '</svg>';
}
export type CheckoutCustomPlateArtifacts=CheckoutPlateFailure|{readonly state:'ready-reference-only';readonly recipe:CheckoutCustomPlateRecipeV1;readonly recipeJson:string;readonly svg:string};
export function buildCheckoutCustomPlateReferenceArtifacts(c:CheckoutCustomPlateContext,s:CheckoutCustomPlateSession,d:CheckoutCustomPlateDraftV1):CheckoutCustomPlateArtifacts{
 // Always revalidate against live context before deriving artifacts, never accept a previously ready result.
 const checked=validateCheckoutCustomPlate(c,s,d);if(checked.state!=='ready-reference-only')return checked;
 const recipeJson=JSON.stringify(checked.recipe)+'\n';
 return Object.freeze({state:'ready-reference-only',recipe:checked.recipe,recipeJson,svg:svgOf(checked.recipe,recipeJson)});
}
