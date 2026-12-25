import { describe, expect, it } from 'vitest';
import round14FixtureJson from '../../evidence/round14/fixtures/round14-34-zone.floorplan.json?raw';
import { buildPlanSvg } from './planSvg';
import { parseDocument } from './storage';
import { collectImageHrefs, decodeEntities, multiply, parseSvg, parseTransform, renderSvgToContext, type Matrix } from './svgCanvasRenderer';

class RecordingPath {
  readonly ops: string[] = [];
  constructor(readonly d?: string) {}
  moveTo(x: number, y: number) { this.ops.push(`M${x},${y}`); }
  lineTo(x: number, y: number) { this.ops.push(`L${x},${y}`); }
  rect(x: number, y: number, w: number, h: number) { this.ops.push(`R${x},${y},${w},${h}`); }
  arc() { this.ops.push('arc'); }
  ellipse() { this.ops.push('ellipse'); }
  closePath() { this.ops.push('Z'); }
  addPath(path: RecordingPath) { this.ops.push(...path.ops); }
}

interface Call { op: string; args: unknown[]; transform: number[]; alpha: number; fill: unknown; stroke: unknown; font: string; dash: number[] }

function recordingContext() {
  const calls: Call[] = [];
  let transform = [1, 0, 0, 1, 0, 0];
  let dash: number[] = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '' as unknown,
    strokeStyle: '' as unknown,
    font: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 4,
    lineDashOffset: 0,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    setTransform(...matrix: number[]) { transform = matrix; },
    setLineDash(value: number[]) { dash = value; },
    save() { calls.push(record('save', [])); },
    restore() { calls.push(record('restore', [])); },
    clip(...args: unknown[]) { calls.push(record('clip', args)); },
    fill(...args: unknown[]) { calls.push(record('fill', args)); },
    stroke(...args: unknown[]) { calls.push(record('stroke', args)); },
    fillRect(...args: unknown[]) { calls.push(record('fillRect', args)); },
    fillText(...args: unknown[]) { calls.push(record('fillText', args)); },
    strokeText(...args: unknown[]) { calls.push(record('strokeText', args)); },
    drawImage(...args: unknown[]) { calls.push(record('drawImage', args)); },
    measureText(text: string) { return { width: text.length * 10 }; },
    createPattern() { return { setTransform() {} }; },
  };
  function record(op: string, args: unknown[]): Call {
    return { op, args, transform: [...transform], alpha: ctx.globalAlpha, fill: ctx.fillStyle, stroke: ctx.strokeStyle, font: ctx.font, dash: [...dash] };
  }
  return { ctx, calls };
}

function render(svg: string, width = 200, height = 100) {
  const { ctx, calls } = recordingContext();
  renderSvgToContext(ctx as never, parseSvg(svg), {
    width,
    height,
    createPath: (d?: string) => new RecordingPath(d) as never,
    createCanvas: () => ({ getContext: () => recordingContext().ctx }),
  });
  return calls;
}

describe('svgCanvasRenderer parser', () => {
  it('parses attributes, entities, self-closing tags and mixed text', () => {
    const root = parseSvg('<?xml version="1.0"?><svg viewBox="0 0 10 10"><!-- c --><g id="a"><text x="1">A &amp; B<tspan>&#x41;</tspan></text><rect width=\'2\' height="3"/></g></svg>');
    expect(root.name).toBe('svg');
    const group = root.children[0]!;
    expect(group.attributes.id).toBe('a');
    expect(group.children.map((child) => child.name)).toEqual(['text', 'rect']);
    expect(group.children[0]!.children[0]!.text).toBe('A & B');
    expect(group.children[0]!.children[1]!.children[0]!.text).toBe('A');
    expect(decodeEntities('&lt;&gt;&quot;&apos;&#65;')).toBe('<>"\'A');
  });

  it('keeps ">" inside quoted attribute values', () => {
    const root = parseSvg('<svg><title data-x="a>b">t</title><rect width="1" height="1"/></svg>');
    expect(root.children.map((child) => child.name)).toEqual(['title', 'rect']);
  });

  it('composes transform lists in SVG order', () => {
    const rotated = parseTransform('rotate(90 10 10)');
    const apply = (m: Matrix, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]].map((v) => Math.round(v * 1e6) / 1e6);
    expect(apply(rotated, 20, 10)).toEqual([10, 20]);
    expect(apply(parseTransform('translate(5 0) scale(2)'), 1, 1)).toEqual([7, 2]);
    expect(multiply([1, 0, 0, 1, 0, 0], [2, 0, 0, 2, 3, 4])).toEqual([2, 0, 0, 2, 3, 4]);
  });
});

describe('svgCanvasRenderer drawing', () => {
  it('maps the viewBox to the raster and paints background-free shapes with inherited style', () => {
    const calls = render('<svg viewBox="0 0 100 50"><g fill="#123456" fill-opacity="0.5" stroke="#000" stroke-width="2" stroke-dasharray="4 2" opacity="0.5"><rect x="1" y="2" width="3" height="4"/></g></svg>');
    const fill = calls.find((call) => call.op === 'fill')!;
    const stroke = calls.find((call) => call.op === 'stroke')!;
    expect(fill.transform).toEqual([2, 0, 0, 2, 0, 0]);
    expect(fill.fill).toBe('#123456');
    expect(fill.alpha).toBeCloseTo(0.25);
    expect((fill.args[0] as RecordingPath).ops).toEqual(['R1,2,3,4']);
    expect(stroke.alpha).toBeCloseTo(0.5);
    expect(stroke.dash).toEqual([4, 2]);
  });

  it('honours paint-order stroke-first text halos and text-anchor chunks', () => {
    const calls = render('<svg viewBox="0 0 200 100"><text x="100" y="50" text-anchor="middle" font-size="12" font-weight="bold" stroke="#fff" stroke-width="3" paint-order="stroke fill" fill="#111">ABCD</text></svg>');
    const textOps = calls.filter((call) => call.op === 'strokeText' || call.op === 'fillText');
    expect(textOps.map((call) => call.op)).toEqual(['strokeText', 'fillText']);
    expect(textOps[1]!.args).toEqual(['ABCD', 80, 50]);
    expect(textOps[1]!.font).toBe('bold 12px sans-serif');
  });

  it('flows tspans as one anchored chunk', () => {
    const calls = render('<svg viewBox="0 0 200 100"><text x="200" y="10" text-anchor="end"><tspan>AB</tspan><tspan> · </tspan><tspan>C</tspan></text></svg>');
    const fills = calls.filter((call) => call.op === 'fillText').map((call) => call.args);
    expect(fills).toEqual([['AB', 140, 10], [' · ', 160, 10], ['C', 190, 10]]);
  });

  it('draws markers at both line ends, reversing the start marker', () => {
    const calls = render('<svg viewBox="0 0 200 100"><defs><marker id="m" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M 7 0 L 0 3.5 L 7 7 z" fill="#5c746b"/></marker></defs><line x1="10" y1="10" x2="110" y2="10" stroke="#000" marker-start="url(#m)" marker-end="url(#m)"/></svg>');
    const markers = calls.filter((call) => call.op === 'fill' && call.fill === '#5c746b');
    expect(markers).toHaveLength(2);
    // start marker is rotated 180°, end marker is unrotated; both sit on the endpoints (1:1 viewBox).
    expect(markers[0]!.transform[0]).toBeCloseTo(-1);
    expect(markers[0]!.transform[4]).toBeCloseTo(10 + 3.5);
    expect(markers[1]!.transform[0]).toBeCloseTo(1);
    expect(markers[1]!.transform[4]).toBeCloseTo(110 - 3.5);
  });

  it('clips grouped content and resolves pattern paints', () => {
    const calls = render('<svg viewBox="0 0 200 100"><defs><clipPath id="c"><path d="M0 0H10V10Z"/></clipPath><pattern id="p" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#f00"/></pattern></defs><g clip-path="url(#c)"><rect width="5" height="5" fill="url(#p)"/></g></svg>');
    const ops = calls.map((call) => call.op);
    expect(ops.slice(0, 4)).toEqual(['save', 'clip', 'fill', 'restore']);
    expect(typeof calls[2]!.fill).toBe('object');
  });

  it('skips defs content, hidden and display:none nodes', () => {
    const calls = render('<svg viewBox="0 0 10 10"><defs><rect width="1" height="1"/></defs><rect width="1" height="1" display="none"/><rect width="1" height="1" visibility="hidden"/><rect width="1" height="1" style="fill:none"/></svg>');
    expect(calls.filter((call) => call.op === 'fill')).toHaveLength(0);
  });

  it('renders the 34-zone A3 drawing: every schedule label and zone reaches the canvas', () => {
    const document = parseDocument(round14FixtureJson)!;
    const svg = buildPlanSvg(document, { levelId: 'level_ground', drawingScaleMode: 'jis' });
    const root = parseSvg(svg);
    expect(collectImageHrefs(root)).toEqual([]);
    const calls = render(svg, 3360, 2376);
    const texts = calls.filter((call) => call.op === 'fillText').map((call) => String(call.args[0]));
    for (let zone = 1; zone <= 33; zone += 1) {
      const label = `区画${String(zone).padStart(2, '0')}`;
      expect(texts.some((text) => text.includes(label)), label).toBe(true);
    }
    expect(texts.some((text) => text.includes('メインエントランス'))).toBe(true);
    expect(calls.filter((call) => call.op === 'fill').length).toBeGreaterThan(150);
    expect(calls.every((call) => call.transform.every(Number.isFinite))).toBe(true);
  });
});

describe('equipment opt-in text working resolution',()=>{
 it('scales font shaping, coordinates and stroke without moving device baseline or non-text geometry',()=>{
  const svg='<svg viewBox="0 0 420 297"><rect x="10" y="10" width="20" height="30"/><text x="210" y="61" font-size="3.5" text-anchor="middle">公称本体</text><text x="20" y="254" font-size="3.2" transform="rotate(90 20 254)" stroke="#123" stroke-width=".2" stroke-dasharray=".5 1">参考</text></svg>';
  function run(scale?:number){
   const {ctx,calls}=recordingContext();
   ctx.measureText=(value:string)=>({width:value.length*Number(ctx.font.match(/([0-9.]+)px/)?.[1]??0)});
   renderSvgToContext(ctx as never,parseSvg(svg),{width:4200,height:2970,createPath:(d?:string)=>new RecordingPath(d) as never,textRasterWorkingScale:scale});
   return calls;
  }
  const a=run(),b=run(10),fills=(calls:Call[])=>calls.filter(x=>x.op==='fillText'||x.op==='strokeText');
  const device=(c:Call)=>{const [,x,y]=c.args as [string,number,number],m=c.transform;return [m[0]!*x+m[2]!*y+m[4]!,m[1]!*x+m[3]!*y+m[5]!].map(v=>Math.round(v*1e6)/1e6);};
  expect(fills(a).map(device)).toEqual(fills(b).map(device));
  expect(fills(a)[0]?.font).toContain('3.5px');expect(fills(b)[0]?.font).toContain('35px');expect(fills(b)[2]?.dash).toEqual([5,10]);
  expect(a.filter(x=>x.op==='fill')).toEqual(b.filter(x=>x.op==='fill'));
  expect(run(100)).toEqual(a);
 });
});
