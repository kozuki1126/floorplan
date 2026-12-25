import type { FloorplanDocument } from '../types';
import { fixtureAuthoredMm } from './fixtureAuthoredDimensions';

const NS='http://www.w3.org/2000/svg';
type Box={x:number;y:number;width:number;height:number};
const finite=(b:Box)=>[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>=0&&b.height>=0;
const overlap=(a:Box,b:Box,pad=0)=>a.x<b.x+b.width+pad&&a.x+a.width+pad>b.x&&a.y<b.y+b.height+pad&&a.y+a.height+pad>b.y;
const inside=(a:Box,b:Box,pad=0)=>a.x>=b.x+pad&&a.y>=b.y+pad&&a.x+a.width<=b.x+b.width-pad&&a.y+a.height<=b.y+b.height-pad;
function hold():never{throw new Error('什器照合図: 安全な表示位置・選択設備を確認できません（通常図面は変更しません）');}
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');

/** Same-document ordinal only, not a stable key. Whole-building schedule uses doc.fixtures order. */
export function fixtureLocatorSelection(doc:FloorplanDocument,levelId:string,fixtureId:string){
  const i=doc.fixtures.findIndex(f=>f.id===fixtureId);
  if(!levelId||!fixtureId||doc.levels.filter(l=>l.id===levelId).length!==1||i<0||doc.fixtures.filter(f=>f.id===fixtureId).length!==1) return null;
  const f=doc.fixtures[i]!;
  if(f.levelId!==levelId||![f.x,f.y,f.width,f.depth,f.rotation].every(Number.isFinite)||f.width<=0||f.depth<=0||f.rotation!==0||f.height!==undefined&&(!Number.isFinite(f.height)||f.height<=0))return null;
  return {fixture:f,ordinal:i+1};
}

/** Geometry-only gate, expressed in the existing 1400×990 viewBox (0.3 paper mm/unit). */
export function fixtureLocatorExternalLayout(target:Box,blockers:readonly Box[],noteBlockers:readonly Box[]){
  const page={x:0,y:0,width:1400,height:990};
  if(![target,...blockers,...noteBlockers].every(finite)||!inside(target,page)||target.width<=0||target.height<=0)return null;
  const cx=target.x+target.width/2,cy=target.y+target.height/2;
  const tw=28,th=18,gap=12,tipGap=4;
  // Tag and arrow outside the footprint. The arrow tip stops 4 units short of the target outline.
  const candidates=[
    {side:'above',tag:{x:cx-tw/2,y:target.y-gap-th,width:tw,height:th},start:[cx,target.y-gap],tip:[cx,target.y-tipGap]},
    {side:'below',tag:{x:cx-tw/2,y:target.y+target.height+gap,width:tw,height:th},start:[cx,target.y+target.height+gap],tip:[cx,target.y+target.height+tipGap]},
    {side:'left',tag:{x:target.x-gap-tw,y:cy-th/2,width:tw,height:th},start:[target.x-gap,cy],tip:[target.x-tipGap,cy]},
    {side:'right',tag:{x:target.x+target.width+gap,y:cy-th/2,width:tw,height:th},start:[target.x+target.width+gap,cy],tip:[target.x+target.width+tipGap,cy]},
  ];
  const noteCandidates=[{x:70,y:5,width:530,height:52},{x:70,y:59,width:530,height:52}];
  for(const c of candidates){
    const {tag,start,tip}=c;
    const vertical=start[0]===tip[0],dir=vertical?Math.sign(tip[1]!-start[1]!):Math.sign(tip[0]!-start[0]!);
    const arrow=vertical?[[tip[0]!-2.5,tip[1]!-dir*4],tip,[tip[0]!+2.5,tip[1]!-dir*4]]:[[tip[0]!-dir*4,tip[1]!-2.5],tip,[tip[0]!-dir*4,tip[1]!+2.5]];
    const all=[start,tip,...arrow],xs=all.map(p=>p[0]!),ys=all.map(p=>p[1]!);
    const corridor={x:Math.min(...xs)-.75,y:Math.min(...ys)-.75,width:Math.max(...xs)-Math.min(...xs)+1.5,height:Math.max(...ys)-Math.min(...ys)+1.5};
    const obstacles=[target,...blockers];
    if(!inside(tag,page,3)||!inside(corridor,page,3)||obstacles.some(b=>overlap(tag,b,3)||overlap(corridor,b,3)))continue;
    const note=noteCandidates.find(b=>inside(b,page,3)&&!overlap(b,tag,3)&&!overlap(b,corridor,3)&&!noteBlockers.some(v=>overlap(b,v,3)));
    if(note)return {...c,arrow,corridor,note};
  }
  return null;
}

const graphicSelector='rect,line,path,polygon,polyline,circle,ellipse,text,image,use';
function axisRect(points:string|null):boolean{
  if(!points)return false;
  const values=points.trim().split(/[\s,]+/).map(Number);
  if(values.length!==8||!values.every(Number.isFinite))return false;
  const xs=[...new Set(values.filter((_,i)=>i%2===0))],ys=[...new Set(values.filter((_,i)=>i%2===1))];
  return xs.length===2&&ys.length===2&&new Set([0,2,4,6].map(i=>values[i]+','+values[i+1])).size===4;
}
function isSafeGeneratedSvg(root:Element){
  // Only the application-generated SVG is accepted; no active content or external resources.
  if(root.querySelector('script,foreignObject,style,iframe,object,embed,animate,animateMotion,animateTransform,set,a'))return false;
  for(const el of [root,...Array.from(root.querySelectorAll('*'))]){
    for(const attr of Array.from(el.attributes)){
      if(/^on/i.test(attr.localName))return false;
      if(attr.localName==='href'&&!(attr.value.startsWith('#')||el.localName==='image'&&/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(attr.value)))return false;
      if(/url\s*\(/i.test(attr.value)&&!/^(?:url\(#[A-Za-z0-9_-]+\))$/.test(attr.value))return false;
    }
  }
  return true;
}

/** Reference-only output. The old source string is not serialized again or mutated.
 * Measure generated artwork in an inert offscreen shadow tree; no viewport fit or geometry changes.
 * A missing/ambiguous visible footprint, unsafe content, font measurement failure or collision is HOLD. Separate exterior leader contract; the earlier internal mark candidate is not used. */
export async function buildFixtureLocatorSvg(source:string,doc:FloorplanDocument,levelId:string,fixtureId:string):Promise<string>{
  const selection=fixtureLocatorSelection(doc,levelId,fixtureId);if(!selection)return hold();
  const {fixture:f,ordinal}=selection;
  const parsed=new DOMParser().parseFromString(source,'image/svg+xml');
  const src=parsed.documentElement;
  if(parsed.querySelector('parsererror')||src.namespaceURI!==NS||src.localName!=='svg'||src.getAttribute('viewBox')!=='0 0 1400 990'||src.getAttribute('width')!=='420mm'||src.getAttribute('height')!=='297mm'||src.getAttribute('data-project-id')!==doc.project.id||src.getAttribute('data-level-id')!==levelId||src.getAttribute('data-document-revision')!==doc.updatedAt||src.getAttribute('data-scale-mode')!=='jis'||!isSafeGeneratedSvg(src)||!source.endsWith('</svg>'))return hold();
  const host=document.createElement('div');host.style.cssText='position:fixed;left:-20000px;top:0;width:1400px;height:990px;opacity:0;pointer-events:none;overflow:hidden';host.setAttribute('aria-hidden','true');host.inert=true;
  const shadow=host.attachShadow({mode:'closed'});
  const root=document.importNode(src,true) as unknown as SVGSVGElement;
  root.setAttribute('width','1400');root.setAttribute('height','990');
  shadow.append(root);document.body.append(host);
  try{
    await document.fonts.ready;
    const frame=root.getBoundingClientRect();
    if(frame.width!==1400||frame.height!==990)return hold();
    const leaves=Array.from(root.querySelectorAll<SVGGraphicsElement>(graphicSelector)).filter(e=>!e.closest('defs,clipPath,marker,pattern,mask'));
    const targetMatches=leaves.filter(e=>e.localName==='polygon'&&e.getAttribute('data-fixture-id')===fixtureId);
    if(targetMatches.length!==1)return hold();
    const target=targetMatches[0]!;
    if(target.parentElement?.getAttribute('id')!=='fixtures'||target.getAttribute('data-fixture-placement')!=='floor'||!axisRect(target.getAttribute('points'))||target.hasAttribute('transform')||target.getAttribute('data-registered-width-mm')!==String(fixtureAuthoredMm(f.width))||target.getAttribute('data-registered-depth-mm')!==String(fixtureAuthoredMm(f.depth)))return hold();
    if(getComputedStyle(target).visibility!=='visible'||getComputedStyle(target).display==='none')return hold();
    const box=(el:SVGGraphicsElement):Box=>{const b=el.getBoundingClientRect();const r={x:b.x-frame.x,y:b.y-frame.y,width:b.width,height:b.height};if(!finite(r))return hold();return r;};
    const targetBox=box(target);
    const scale=Number(src.getAttribute('data-scale-svg-units-per-meter'));
    if(!Number.isFinite(scale)||scale<=0||Math.abs(targetBox.width-f.width*scale)>.03||Math.abs(targetBox.height-f.depth*scale)>.03)return hold();
    const background=leaves.find(e=>e.localName==='rect'&&e.parentNode===root&&e.getAttribute('width')==='1400'&&e.getAttribute('height')==='990'&&e.getAttribute('fill')==='#fcfbf7');
    if(!background)return hold();
    // Only explicitly generated nonstructural backgrounds are exempt for the separate external mark contract.
    // Zone fill is background, but ALL of its edges remain collision barriers. Unrecognized geometry is a blocker.
    const isBackgroundGrid=(el:SVGGraphicsElement)=>{
      const g=el.parentNode;
      if(!(g instanceof SVGElement)||g.localName!=='g'||g.parentNode!==root||g.getAttribute('stroke')!=='#d8d5c9'||g.getAttribute('stroke-width')!=='0.7'||g.getAttribute('clip-path')!=='url(#plan-shell-clip)'||g.attributes.length!==3)return false;
      return Array.from(g.children).every(c=>c.localName==='line'&&c.attributes.length===4&&['x1','x2','y1','y2'].every(k=>c.hasAttribute(k)&&Number.isFinite(Number(c.getAttribute(k))))&&(c.getAttribute('x1')===c.getAttribute('x2')||c.getAttribute('y1')===c.getAttribute('y2')));
    };
    const isFloorFill=(el:SVGGraphicsElement)=>el.parentNode===root&&el.localName==='path'&&el.getAttribute('data-role')==='footprint-floor'&&el.getAttribute('fill')==='#f6f3ea'&&el.getAttribute('fill-rule')==='evenodd'&&el.getAttribute('stroke')==='none'&&!el.hasAttribute('transform');
    const zoneEdges=(el:SVGGraphicsElement):Box[]|null=>{
      if(el.parentNode!==root||el.localName!=='polygon'||!el.hasAttribute('data-print-zone-kind')||el.hasAttribute('transform')||!axisRect(el.getAttribute('points'))||el.getAttribute('stroke')!=='#4c5a52'||el.getAttribute('stroke-width')!=='1.6'||el.getAttribute('fill-opacity')!=='0.55')return null;
      const b=box(el),s=.8;
      return [{x:b.x-s,y:b.y-s,width:b.width+2*s,height:2*s},{x:b.x-s,y:b.y+b.height-s,width:b.width+2*s,height:2*s},{x:b.x-s,y:b.y-s,width:2*s,height:b.height+2*s},{x:b.x+b.width-s,y:b.y-s,width:2*s,height:b.height+2*s}];
    };
    const blockers:Box[]=[];
    for(const el of leaves){
      if(el===target||el===background||isBackgroundGrid(el)||isFloorFill(el))continue;
      const edges=zoneEdges(el);
      if(edges){blockers.push(...edges);continue;}
      // Bounding rectangles of all other fixture/semantic geometry, padded for its painted stroke.
      const b=box(el),width=Number.parseFloat(getComputedStyle(el).strokeWidth||'0');
      if(!Number.isFinite(width)||width<0)return hold();
      const stroke=getComputedStyle(el).stroke==='none'?0:width/2;
      blockers.push({x:b.x-stroke,y:b.y-stroke,width:b.width+2*stroke,height:b.height+2*stroke});
    }
    const noteBlockers=leaves.filter(e=>e!==background).map(box);
    const layout=fixtureLocatorExternalLayout(targetBox,blockers,noteBlockers);
    if(!layout)return hold();
    const {tag,note,start,tip,arrow}=layout;
    const phase=f.phase==='existing'?'既存':f.phase==='demolish'?'撤去':'新設';
    const mm=(value:number|undefined)=>value===undefined?'未設定':String(fixtureAuthoredMm(value));
    const lines=[
      '什器照合図（参考） / 設備表 No.'+ordinal+' / 登録区分:'+phase+' / 施工・規格適合未認証',
      'ID: '+f.id,
      '登録型番: '+(f.model||'未設定')+' / X'+mm(f.x)+' Y'+mm(f.y)+' / W'+mm(f.width)+' D'+mm(f.depth)+' H'+mm(f.height)+' mm',
    ];
    if(lines.some(s=>s.length>160)||ordinal>9999)return hold();
    const group=document.createElementNS(NS,'g');group.setAttribute('data-role','fixture-locator-reference');group.setAttribute('data-fixture-id',fixtureId);group.setAttribute('data-schedule-ordinal',String(ordinal));group.setAttribute('data-source-revision',doc.updatedAt);group.setAttribute('data-source-level-id',levelId);group.setAttribute('data-locator-contract','external-leader-v1');group.setAttribute('data-locator-side',layout.side);
    group.innerHTML='<line data-role="fixture-locator-leader" x1="'+start[0]+'" y1="'+start[1]+'" x2="'+tip[0]+'" y2="'+tip[1]+'" stroke="#1d433d" stroke-width="1.2"/><polyline data-role="fixture-locator-arrow" points="'+arrow.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#1d433d" stroke-width="1.2" stroke-linejoin="round"/><rect data-role="fixture-locator-tag" x="'+tag.x+'" y="'+tag.y+'" width="'+tag.width+'" height="'+tag.height+'" rx="2" fill="#fff" stroke="#1d433d" stroke-width="1"/><text data-role="fixture-locator-number" x="'+(tag.x+tag.width/2)+'" y="'+(tag.y+12.5)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="#1d433d">'+ordinal+'</text><rect data-role="fixture-locator-note" x="'+note.x+'" y="'+note.y+'" width="'+note.width+'" height="'+note.height+'" rx="3" fill="#fffef9" stroke="#1d433d" stroke-width="1"/>'+lines.map((s,i)=>'<text x="'+(note.x+6)+'" y="'+(note.y+14+i*15)+'" font-size="11" fill="#1d433d"'+(i===0?' font-weight="bold"':'')+'>'+esc(s)+'</text>').join('');
    root.append(group);
    // Exact rendered glyph bounds after actual font/layout resolution. A too-long name/ID is rejected, not truncated.
    for(const el of Array.from(group.querySelectorAll<SVGGraphicsElement>('text'))){
      const b=box(el);if(!inside(b,el.getAttribute('data-role')==='fixture-locator-number'?tag:note,1))return hold();
    }
    const overlay=new XMLSerializer().serializeToString(group);
    // The old SVG bytes, including original drawing profile and revision, remain the embedded base.
    return source.slice(0,-6)+overlay+'</svg>';
  }finally{host.remove();}
}
