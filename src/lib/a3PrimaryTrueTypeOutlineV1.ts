/** Strict simple-glyf TrueType outline reader for the locally pinned OFL
 * font pack. A quadratic Bézier converted to cubic control points is exact.
 * Composite glyphs, hinting programs, malformed tables and unsupported cmap
 * formats are rejected rather than rendered with a guessed outline. */
export type GlyphPointV1={x:number;y:number;on:boolean};
export type GlyphOutlineV1={advance:number;contours:readonly (readonly GlyphPointV1[])[]};
export type GlyphPathV1={op:'m'|'l'|'c'|'h';c:number[]};
const limit:(ok:unknown,why:string)=>asserts ok=(ok,why)=>{if(!ok)throw Error('ttf-'+why);};
function decodeBase64(b64:string){limit(/^[A-Za-z0-9+/]+={0,2}$/.test(b64),'base64');const s=atob(b64);limit(s.length>1000&&s.length<500000,'size');return Uint8Array.from(s,c=>c.charCodeAt(0));}
export function openPrimarySimpleTrueTypeV1(base64:string){
 const raw=decodeBase64(base64),d=new DataView(raw.buffer),L=raw.length;
 const bounds=(p:number,n:number)=>limit(Number.isInteger(p)&&Number.isInteger(n)&&p>=0&&n>=0&&p+n<=L,'bounds');
 const u8=(p:number)=>{bounds(p,1);return d.getUint8(p);},u16=(p:number)=>{bounds(p,2);return d.getUint16(p);},i16=(p:number)=>{bounds(p,2);return d.getInt16(p);},u32=(p:number)=>{bounds(p,4);return d.getUint32(p);};
 limit(u32(0)===0x00010000,'sfnt');const tableCount=u16(4);limit(tableCount>=8&&tableCount<=24,'table-count');
 const entries=new Map<string,{start:number;len:number}>();
 for(let i=0;i<tableCount;i++){const p=12+16*i;bounds(p,16);const tag=String.fromCharCode(...raw.slice(p,p+4)),start=u32(p+8),len=u32(p+12);bounds(start,len);limit(!entries.has(tag),'table-duplicate');entries.set(tag,{start,len});}
 const table=(k:string,min:number)=>{const q=entries.get(k);limit(q&&q.len>=min,'table-'+k);return q;};
 const head=table('head',54),hhea=table('hhea',36),maxp=table('maxp',6),hmtx=table('hmtx',4),loca=table('loca',2),glyf=table('glyf',10),cmap=table('cmap',4),os2=table('OS/2',78);
 const unitsPerEm=u16(head.start+18),locaFormat=i16(head.start+50),glyphCount=u16(maxp.start+4),hMetrics=u16(hhea.start+34),ascender=i16(hhea.start+4),descender=i16(hhea.start+6);
 limit(unitsPerEm===1000&&glyphCount===333&&hMetrics>=1&&hMetrics<=glyphCount&&[0,1].includes(locaFormat)&&ascender===1160&&descender===-288&&i16(os2.start+68)===880&&i16(os2.start+70)===-120,'font-metrics');
 limit(loca.len>=(glyphCount+1)*(locaFormat===0?2:4)&&hmtx.len>=4*hMetrics+2*(glyphCount-hMetrics),'metrics-size');
 const loc=(id:number)=>locaFormat===0?u16(loca.start+2*id)*2:u32(loca.start+4*id);
 for(let i=0;i<glyphCount;i++)limit(loc(i)<=loc(i+1)&&loc(i+1)<=glyf.len,'loca-order');
 const cmapCount=u16(cmap.start+2);limit(cmapCount>=1&&cmapCount<=16&&4+8*cmapCount<=cmap.len,'cmap-count');
 const candidates:{p:number;format:number}[]=[];
 for(let i=0;i<cmapCount;i++){const q=cmap.start+4+i*8,p=cmap.start+u32(q+4);limit(p>=cmap.start&&p+2<=cmap.start+cmap.len,'cmap-offset');const format=u16(p);if(u16(q)===3&&((u16(q+2)===1&&format===4)||(u16(q+2)===10&&format===12)))candidates.push({p,format});}
 limit(candidates.length>0,'cmap-unicode');
 const byCodepoint=(cp:number)=>{
  limit(Number.isInteger(cp)&&cp>=0&&cp<=0xffff,'codepoint-range');
  const mapped=candidates.map(({p,format})=>{
   if(format===4){const len=u16(p+2),count=u16(p+6)/2;limit(p+len<=cmap.start+cmap.len&&count>=1&&Number.isInteger(count)&&16+8*count<=len,'cmap4');
    const hi=p+14,lo=hi+2*count+2,delta=lo+2*count,range=delta+2*count;
    for(let j=0;j<count;j++)if(cp<=u16(hi+2*j)&&cp>=u16(lo+2*j)){
     const ro=u16(range+2*j);if(!ro)return(cp+i16(delta+2*j))&0xffff;
     const off=range+2*j+ro+2*(cp-u16(lo+2*j));limit(off+2<=p+len,'cmap4-range');const g=u16(off);return g?(g+i16(delta+2*j))&0xffff:0;
    }return 0;
   }
   const len=u32(p+4),groups=u32(p+12);limit(p+len<=cmap.start+cmap.len&&16+12*groups<=len,'cmap12');
   for(let j=0;j<groups;j++){const q=p+16+12*j;if(cp>=u32(q)&&cp<=u32(q+4))return u32(q+8)+cp-u32(q);}return 0;
  });limit(mapped.every(v=>v===mapped[0])&&mapped[0]!>0&&mapped[0]!<glyphCount,'glyph-map');return mapped[0]!;
 };
 const cache=new Map<number,GlyphOutlineV1>();
 function outline(id:number):GlyphOutlineV1{
  limit(Number.isInteger(id)&&id>0&&id<glyphCount,'glyph-id');const prior=cache.get(id);if(prior)return prior;
  const advance=u16(hmtx.start+4*Math.min(id,hMetrics-1)),a=glyf.start+loc(id),end=glyf.start+loc(id+1);limit(advance>0,'advance');
  if(end===a){const q={advance,contours:[]};cache.set(id,q);return q;}
  limit(end-a>=10,'glyph-header');const count=i16(a);limit(count>=0&&count<=100,'composite-or-contour');
  if(count===0){const q={advance,contours:[]};cache.set(id,q);return q;}
  let p=a+10;const ends:number[]=[];for(let i=0;i<count;i++){limit(p+2<=end,'endpoint');const x=u16(p);p+=2;limit(i===0||x>ends[i-1]!,'endpoint-order');ends.push(x);}
  const total=ends[count-1]!+1;limit(total<=5000&&p+2<=end,'point-count');const instructions=u16(p);p+=2;limit(instructions===0,'hinting-program');
  const flags:number[]=[];while(flags.length<total){limit(p<end,'flag');const f=u8(p++);limit((f&0x80)===0,'flag-reserved');flags.push(f);if(f&8){limit(p<end,'flag-repeat');const repeat=u8(p++);limit(flags.length+repeat<=total,'flag-run');for(let i=0;i<repeat;i++)flags.push(f);}}
  const axis=(shortMask:number,sameMask:number)=>{let x=0;const points:number[]=[];for(const f of flags){let delta=0;
   if(f&shortMask){limit(p<end,'short-coordinate');delta=u8(p++);if(!(f&sameMask))delta=-delta;}
   else if(!(f&sameMask)){limit(p+2<=end,'long-coordinate');delta=i16(p);p+=2;}
   x+=delta;limit(Math.abs(x)<=10000,'coordinate');points.push(x);
  }return points;};
  const x=axis(2,16),y=axis(4,32);limit(p<=end&&end-p<=3,'glyph-tail');for(;p<end;p++)limit(u8(p)===0,'glyph-padding');
  const contours:GlyphPointV1[][]=[];let from=0;for(const last of ends){const q:GlyphPointV1[]=[];for(let j=from;j<=last;j++)q.push({x:x[j]!,y:y[j]!,on:!!(flags[j]!&1)});contours.push(q);from=last+1;}
  const q={advance,contours};cache.set(id,q);return q;
 }
 return {unitsPerEm,glyphCount,ascender,descender,typoAscender:880,typoDescender:-120,byCodepoint,outline};
}
const mid=(a:GlyphPointV1,b:GlyphPointV1):GlyphPointV1=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,on:true});
/** Expand implied midpoint and exact quadratic->cubic. Coordinates are still
 * original font units; the sink scales and transforms them once. */
export function primaryGlyphContourPathV1(points:readonly GlyphPointV1[]):GlyphPathV1[]{
 if(!points.length)throw Error('ttf-empty-contour');
 const a=points[0]!,z=points[points.length-1]!,start=a.on?a:z.on?z:mid(z,a),seq=a.on?points.slice(1):z.on?points.slice(0,-1):points.slice(),out:GlyphPathV1[]=[{op:'m',c:[start.x,start.y]}];
 let prev=start;
 for(let i=0;i<seq.length;i++){const p=seq[i]!;
  if(p.on){out.push({op:'l',c:[p.x,p.y]});prev=p;continue;}
  const next=seq[i+1]??start,to=next.on?next:mid(p,next);
  out.push({op:'c',c:[prev.x+2*(p.x-prev.x)/3,prev.y+2*(p.y-prev.y)/3,to.x+2*(p.x-to.x)/3,to.y+2*(p.y-to.y)/3,to.x,to.y]});prev=to;
  if(next.on&&i+1<seq.length)i++;
 }
 out.push({op:'h',c:[]});return out;
}
