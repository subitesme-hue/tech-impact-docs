// STORY engine (Block 2, Dec 2026). The user asked for a full change of style every three episodes, and inside each block
// every episode must still look clearly different (colours, background, voice, storytelling approach).
// Block 2 = three versions of one engine. What they share: a cold open straight into the story, no agenda slide, no fixed
// chapter list, and a persistent "world" the shots live in. What differs is everything you see:
//   look 13  CASE FILE        dark investigation board, paper cards pinned with red string, typewriter type, camera pans between clues
//   look 14  A DAY IN 2030    bright off white, drifting colour light, floating rounded cards, serif headlines, a year badge that rolls back to today
//   look 15  THE NUMBERS GAME black and electric green grid, giant numerals that roll, hard cuts with a green bar wipe
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/special-elite/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/dm-serif-display/400-italic.css';
import type {DocProps, Shot, TimelineItem} from '../types';
import {Look, MONO, SANS, rand} from '../theme';
import {MediaLayer} from '../components/Layers';
import {UiExample} from '../scenes/Examples';
import {Logo} from '../scenes/Brand';
import {Route} from '../v3/maps';
import {Chart, Compare, Counter, Flow, Icons, Network, Steps, Timeline, Units} from '../v3/diagrams';
import {PaperMap, WireGlobe} from '../v3/families';
import {Duotone, LookCtx, ease, easeIO} from '../v3/kit';
import {FutureDiagram} from './FutureKit';

const TYPE = "'Special Elite', 'Courier New', monospace";
const GROTESK = "'Space Grotesk', 'Inter', sans-serif";
const BLACK = "'Archivo Black', 'Inter', sans-serif";
const DSERIF = "'DM Serif Display', 'Playfair Display', serif";

const base = {transitions: [] as string[], wash: undefined, grade: 'none'};
// Look objects handed to the shared diagram components, so maps and charts are drawn in each version's own language.
const CASE_LOOK: Look = {...base, name: 'story-case', family: 'editorial', mode: 'light', stage: 'paper', node: 'solid', bg: '#EFE6D2', panel: '#F7F0E0',
  ink: '#1B2333', dim: '#6B6252', fg: '27,35,51', accent: '#B3261E', accent2: '#B57A12', onAccent: '#ffffff', grade: 'sepia(0.25) contrast(1.05) saturate(0.85)',
  grain: 0.1, headlineFont: TYPE, labelFont: TYPE, upper: false};
const FUTURE_LOOK: Look = {...base, name: 'story-future', family: 'editorial', mode: 'light', stage: 'night', node: 'solid', bg: '#FFFFFF', panel: '#FFF8F2',
  ink: '#1D2B36', dim: '#6A7681', fg: '29,43,54', accent: '#FF6B57', accent2: '#1C7C7D', onAccent: '#ffffff', grade: 'contrast(1.02) saturate(1.08) brightness(1.04)',
  grain: 0.04, headlineFont: DSERIF, labelFont: GROTESK, upper: false};
const NUM_LOOK: Look = {...base, name: 'story-numbers', family: 'blueprint', mode: 'dark', stage: 'blueprint', node: 'box', bg: '#070707', panel: '#0E1A11',
  ink: '#F2F2F2', dim: '#8A9A8E', fg: '170,255,200', accent: '#39FF88', accent2: '#B6FF3B', onAccent: '#041008', grade: 'grayscale(0.6) contrast(1.15) brightness(0.85)',
  grain: 0.1, headlineFont: BLACK, labelFont: MONO, upper: true};

export const STORY_LOOKS = [CASE_LOOK, FUTURE_LOOK, NUM_LOOK];
type V = 'case' | 'future' | 'numbers';
const VARIANTS: V[] = ['case', 'future', 'numbers'];

const eio = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
const short = (s: any): string => String(s.label || s.title || s.text || s.app || s.center?.label || (s.items && s.items[0]?.label) || s.query || '').slice(0, 42);
const numTxt = (s: any) => `${s.prefix || ''}${Number(s.value).toLocaleString('en-US', {maximumFractionDigits: s.decimals ?? 0})}${s.suffix || ''}`;
// "54%: The water nobody pays for" -> ["54%", "The water nobody pays for"]
const splitTitle = (t: string): [string, string] => { const m = String(t || '').match(/^\s*([^:]{1,14}):\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ['', String(t || '')]; };
const fitSize = (text: string, big: number, perChar: number, min: number) => Math.max(min, Math.min(big, Math.round(big - Math.max(0, text.length - 18) * perChar)));

// ---------- shared diagram body (drawn inside each version's own frame) ----------
const Diagram: React.FC<{s: Shot; look: Look; dur: number; seed: number; p: DocProps; v: V}> = ({s, look, dur, seed, p, v}) => {
  const x: any = s;
  if (v === 'future') { const own = <FutureDiagram s={x} dur={dur} region={p.region} p={p} />; if (x.kind !== 'kinetic' && x.kind !== 'footage') return own; }
  switch (s.kind) {
    case 'globe': return v === 'numbers' ? <WireGlobe look={look} dur={dur} focus={x.focus} region={x.region || p.region} points={x.points} label={x.label} />
      : <PaperMap look={look} dur={dur} focus={x.focus} region={x.region || p.region} points={x.points} label={x.label} />;
    case 'route': return <Route look={look} dur={dur} points={x.points} mover={x.mover} compare={x.compare} label={x.label} />;
    case 'flow': return <Flow look={look} dur={dur} nodes={x.nodes} mover={x.mover} label={x.label} />;
    case 'counter': return <Counter look={look} dur={dur} {...x} />;
    case 'compare': return <Compare look={look} dur={dur} title={x.title} left={x.left} right={x.right} />;
    case 'units': return <Units look={look} dur={dur} total={x.total} highlight={x.highlight} icon={x.icon} label={x.label} />;
    case 'chart': return <Chart look={look} dur={dur} chart={x.chart} title={x.title} unit={x.unit} prefix={x.prefix} points={x.points} source={x.source} />;
    case 'steps': return <Steps look={look} dur={dur} items={x.items} />;
    case 'network': return <Network look={look} dur={dur} center={x.center} nodes={x.nodes} />;
    case 'icons': return <Icons look={look} dur={dur} title={x.title} items={x.items} />;
    case 'timeline': return <Timeline look={look} dur={dur} items={x.items} />;
    case 'device': return <UiExample look={look} seed={seed} dur={dur} v={{type: 'ui', variant: x.device === 'phone' ? 'notify' : 'list', app: x.app, lines: x.lines}} />;
    default: return <AbsoluteFill style={{background: look.bg}} />;
  }
};

// A full 1920x1080 diagram scaled into a frame of the given width.
const Scaled: React.FC<{w: number; children: React.ReactNode}> = ({w, children}) => (
  <div style={{width: w, height: w * 9 / 16, overflow: 'hidden', position: 'relative'}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${w / 1920})`, transformOrigin: '0 0'}}>{children}</div>
  </div>
);

const Footage: React.FC<{s: any; look: Look; dur: number; seed: number; back?: string}> = ({s, look, dur, seed, back}) =>
  s.media ? <MediaLayer media={s.media} look={look} seed={seed} dur={dur} push={0.06} />
    : back ? <AbsoluteFill><Duotone src={back} look={look} dur={dur} /></AbsoluteFill>
      : <AbsoluteFill style={{background: look.panel}} />;

// =====================================================================================================================
// CASE FILE
// =====================================================================================================================
const SPOTS = [[0, 0], [1500, -260], [2950, 120], [1700, 820], [180, 900], [-1250, 420], [-1150, -560], [400, -1050], [2000, -1150], [3300, 980], [-200, 1900], [1400, 1850]];
const CARD_W = 1360;

const CaseWorld: React.FC<{p: DocProps; items: TimelineItem[]; F: number; shotOf: (it: TimelineItem) => Shot; sections: string[]}> = ({p, items, F, shotOf, sections}) => {
  // each shot is a card pinned at a spot of its segment's board; the camera pans from card to card
  const pos = useMemo(() => {
    const out: {x: number; y: number; r: number; seg: number}[] = [];
    let seg = -1, k = 0;
    items.forEach((it, i) => {
      if (it.kind !== 'shot') { out.push({x: 0, y: 0, r: 0, seg: -1}); return; }
      if (it.seg !== seg) { seg = it.seg!; k = 0; }
      const [x, y] = SPOTS[k % SPOTS.length]; k++;
      out.push({x: x + (rand(i * 7) - 0.5) * 120, y: y + (rand(i * 11) - 0.5) * 90, r: (rand(i * 13) - 0.5) * 3.2, seg});
    });
    return out;
  }, [p]);
  const ci = Math.max(0, items.findIndex((it) => F >= it.start && F < it.start + it.dur));
  const cur = items[ci];
  if (cur.kind !== 'shot') return null;
  const prev = ci > 0 && items[ci - 1].kind === 'shot' && pos[ci - 1].seg === pos[ci].seg ? pos[ci - 1] : null;
  const t = prev ? eio(F - cur.start, 0, 16) : 1;
  const cx = prev ? prev.x + (pos[ci].x - prev.x) * t : pos[ci].x;
  const cy = prev ? prev.y + (pos[ci].y - prev.y) * t : pos[ci].y;
  const z = 1 - 0.1 * Math.sin(Math.PI * t) + 0.015 * easeIO(F - cur.start, 0, cur.dur);
  const lamp = `radial-gradient(ellipse 900px 620px at ${960 + Math.sin(F / 90) * 60}px ${500 + Math.cos(F / 110) * 40}px, rgba(255,214,150,0.16) 0%, rgba(0,0,0,0) 70%)`;
  const earlier = items.map((it, i) => ({it, i})).filter(({it, i}) => it.kind === 'shot' && pos[i].seg === pos[ci].seg && i < ci);
  return (
    <AbsoluteFill style={{background: '#0E1726', overflow: 'hidden'}}>
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)', backgroundSize: '7px 7px',
        backgroundPosition: `${-cx * 0.3}px ${-cy * 0.3}px`}} />
      <AbsoluteFill style={{background: lamp}} />
      <div style={{position: 'absolute', left: 960, top: 540, transform: `scale(${z}) translate(${-cx}px, ${-cy}px)`}}>
        {/* red string between the pins of this chapter */}
        <svg style={{position: 'absolute', left: -4000, top: -4000, overflow: 'visible'}} width={8000} height={8000}>
          {earlier.concat([{it: cur, i: ci}]).map(({i}, n, arr) => n === 0 ? null : (
            <line key={i} x1={4000 + pos[arr[n - 1].i].x} y1={4000 + pos[arr[n - 1].i].y - 360} x2={4000 + pos[i].x} y2={4000 + pos[i].y - 360}
              stroke="#C8302A" strokeWidth={4} strokeDasharray={i === ci ? `${2400 * t} 4000` : undefined} opacity={0.9} />))}
        </svg>
        {/* earlier clues stay pinned as index cards */}
        {earlier.map(({it, i}) => (
          <div key={i} style={{position: 'absolute', left: pos[i].x - 340, top: pos[i].y - 360, width: 680, padding: '46px 40px', background: '#E9DFC8',
            transform: `rotate(${pos[i].r * 1.6}deg)`, boxShadow: '0 18px 40px rgba(0,0,0,0.5)', filter: 'brightness(0.78)'}}>
            <Pin />
            <div style={{fontFamily: TYPE, fontSize: 30, color: '#7a6f5c', letterSpacing: 3}}>EXHIBIT {String(i).padStart(2, '0')}</div>
            <div style={{fontFamily: TYPE, fontSize: 46, color: '#1B2333', marginTop: 14, lineHeight: 1.15}}>{short(shotOf(it))}</div>
          </div>
        ))}
      </div>
      {/* chapter label, top left */}
      {cur.seg !== undefined ? <div style={{position: 'absolute', left: 64, top: 52, display: 'flex', gap: 18, alignItems: 'center'}}>
        <div style={{fontFamily: TYPE, fontSize: 26, color: '#F2A541', letterSpacing: 5}}>CASE FILE</div>
        <div style={{width: 40, height: 2, background: '#F2A541'}} />
        <div style={{fontFamily: TYPE, fontSize: 26, color: '#E9DFC8', letterSpacing: 2}}>{p.segments[cur.seg].kind === 'chapter' ? p.segments[cur.seg].title : p.region}</div>
      </div> : null}
      <div style={{position: 'absolute', right: 64, top: 52, fontFamily: TYPE, fontSize: 24, color: 'rgba(233,223,200,0.6)', letterSpacing: 3}}>
        {sections.length ? `CLUE ${Math.max(1, sections.indexOf(cur.seg !== undefined ? p.segments[cur.seg].title : '') + 1)} OF ${sections.length}` : ''}</div>
    </AbsoluteFill>
  );
};

const Pin: React.FC = () => <div style={{position: 'absolute', left: '50%', top: -14, width: 30, height: 30, marginLeft: -15, borderRadius: 15,
  background: 'radial-gradient(circle at 35% 35%, #ff6b5e 0%, #b3261e 60%, #6d130e 100%)', boxShadow: '0 6px 10px rgba(0,0,0,0.5)'}} />;

// the live card: the clue the narrator is talking about right now (always centred, the board moves behind it)
const CaseCard: React.FC<{s: Shot; dur: number; seed: number; p: DocProps; back?: string; idx: number}> = ({s, dur, seed, p, back, idx}) => {
  const f = useCurrentFrame();
  const r = (rand(seed) - 0.5) * 2.4;
  const inP = ease(f, 6, 18);
  const x: any = s;
  if (s.kind === 'kinetic') {
    const words = String(x.text).split(/\s+/);
    const per = Math.max(1, Math.min(3, (dur * 0.4) / Math.max(1, String(x.text).length)));
    const shown = Math.floor(Math.max(0, f - 4) / per);
    let n = 0;
    return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{background: '#F4EEDC', padding: '60px 80px', maxWidth: 1500, transform: `rotate(${r}deg) translateY(${(1 - inP) * 60}px)`, opacity: ease(f, 2, 10),
        boxShadow: '0 30px 60px rgba(0,0,0,0.55)', clipPath: 'polygon(0 3%, 6% 0, 18% 4%, 33% 0, 51% 3%, 69% 0, 84% 4%, 100% 1%, 99% 97%, 88% 100%, 70% 96%, 52% 100%, 33% 97%, 15% 100%, 0 96%)'}}>
        <div style={{fontFamily: TYPE, fontSize: fitSize(x.text, 104, 1.6, 64), lineHeight: 1.2, color: '#1B2333'}}>
          {words.map((w, i) => { const vis = w.split('').map((c) => (n++ < shown ? c : '')).join(''); n++;
            const hot = x.emphasis && w.toLowerCase().replace(/[^a-z0-9%$.]/g, '').includes(String(x.emphasis).toLowerCase().replace(/[^a-z0-9%$.]/g, ''));
            return <span key={i} style={{background: hot && vis ? 'linear-gradient(transparent 55%, rgba(242,165,65,0.75) 55%)' : 'none'}}>{vis}{' '}</span>; })}
          <span style={{opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: '#B3261E'}}>|</span>
        </div>
      </div>
    </AbsoluteFill>;
  }
  if (s.kind === 'footage') {
    return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{background: '#FBFAF6', padding: '28px 28px 96px', transform: `rotate(${r}deg) scale(${0.94 + 0.06 * inP})`, opacity: ease(f, 0, 8), boxShadow: '0 34px 70px rgba(0,0,0,0.6)', position: 'relative'}}>
        <Pin />
        <div style={{width: 1180, height: 664, position: 'relative', overflow: 'hidden'}}><Footage s={x} look={CASE_LOOK} dur={dur} seed={seed} back={back} /></div>
        <div style={{position: 'absolute', left: 40, bottom: 26, fontFamily: TYPE, fontSize: 40, color: '#1B2333'}}>{x.label || p.region}</div>
      </div>
    </AbsoluteFill>;
  }
  return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'relative', background: '#EFE6D2', padding: 22, transform: `rotate(${r * 0.6}deg) translateY(${(1 - ease(f, 0, 12)) * 40}px)`, opacity: ease(f, 0, 8),
      boxShadow: '0 34px 70px rgba(0,0,0,0.6)'}}>
      <Pin />
      <div style={{position: 'absolute', right: 34, top: 30, zIndex: 3, fontFamily: TYPE, fontSize: 24, color: '#B3261E', letterSpacing: 4, border: '3px solid #B3261E',
        padding: '4px 12px', transform: `rotate(-6deg) scale(${1.4 - 0.4 * ease(f, 10, 16)})`, opacity: ease(f, 10, 14)}}>EXHIBIT {String(idx).padStart(2, '0')}</div>
      <Scaled w={CARD_W}><Diagram s={s} look={CASE_LOOK} dur={dur} seed={seed} p={p} v="case" /></Scaled>
    </div>
  </AbsoluteFill>;
};

const CaseChapter: React.FC<{title: string; n: number}> = ({title, n}) => {
  const f = useCurrentFrame();
  const a = ease(f, 0, 6) * (1 - ease(f, 46, 56));
  const typed = title.slice(0, Math.max(0, Math.floor((f - 12) * 1.6)));
  return <AbsoluteFill style={{background: `rgba(10,16,28,${0.97 * a})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: a}}>
    <div style={{fontFamily: TYPE, fontSize: 56, color: '#B3261E', border: '6px solid #B3261E', padding: '10px 34px', letterSpacing: 8,
      transform: `rotate(-4deg) scale(${2 - ease(f, 2, 10)})`, opacity: ease(f, 2, 8), background: 'rgba(239,230,210,0.06)'}}>CLUE {String(n).padStart(2, '0')}</div>
    <div style={{fontFamily: TYPE, fontSize: fitSize(title, 92, 1.4, 58), color: '#EFE6D2', marginTop: 50, maxWidth: 1500, textAlign: 'center', minHeight: 110}}>{typed}</div>
  </AbsoluteFill>;
};

const CaseThumb: React.FC<{p: DocProps}> = ({p}) => {
  const h = p.thumb.headline || p.title; const hi = (p.thumb.highlight || '').toLowerCase();
  return <AbsoluteFill style={{background: '#0E1726'}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 1000px 700px at 35% 45%, rgba(255,214,150,0.18) 0%, rgba(0,0,0,0) 70%)'}} />
    {p.thumb.media ? <div style={{position: 'absolute', right: 110, top: 170, background: '#FBFAF6', padding: '20px 20px 70px', transform: 'rotate(4deg)', boxShadow: '0 30px 60px rgba(0,0,0,0.6)'}}>
      <Pin /><div style={{width: 620, height: 520, overflow: 'hidden', position: 'relative'}}><MediaLayer media={p.thumb.media} look={CASE_LOOK} seed={3} dur={1} push={0} /></div></div> : null}
    <div style={{position: 'absolute', left: 100, top: 150, width: p.thumb.media ? 1050 : 1600, background: '#EFE6D2', padding: '54px 60px 60px', transform: 'rotate(-1.5deg)',
      boxShadow: '0 30px 60px rgba(0,0,0,0.6)'}}>
      <Pin />
      <div style={{fontFamily: TYPE, fontSize: 30, color: '#6B6252', letterSpacing: 4}}>CASE FILE · {String(p.thumb.kicker || p.region).toUpperCase()}</div>
      <div style={{fontFamily: TYPE, fontSize: (h.length > 46 ? 76 : 90) * (p.thumb.media ? 1 : 1.35), lineHeight: 1.12, color: '#1B2333', marginTop: 24}}>
        {h.split(/\s+/).map((w, i) => <span key={i} style={{background: hi && hi.includes(w.toLowerCase().replace(/[^a-z0-9$%.,]/g, '')) && w.replace(/[^a-z0-9]/gi, '') ? 'linear-gradient(transparent 55%, rgba(242,165,65,0.85) 55%)' : 'none'}}>{w} </span>)}
      </div>
      <div style={{position: 'absolute', right: 40, bottom: -36, fontFamily: TYPE, fontSize: 40, color: '#B3261E', border: '5px solid #B3261E', padding: '6px 22px',
        transform: 'rotate(-7deg)', background: '#EFE6D2', letterSpacing: 5}}>UNDER INVESTIGATION</div>
    </div>
    <div style={{position: 'absolute', left: 100, bottom: 70}}><Logo look={{...CASE_LOOK, mode: 'dark', ink: '#EFE6D2', accent: '#F2A541'}} hasLogo={p.has_logo} /></div>
  </AbsoluteFill>;
};

const CaseOutro: React.FC<{p: DocProps}> = ({p}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: '#0E1726', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
    <div style={{fontFamily: TYPE, fontSize: 84, color: '#B3261E', border: '8px solid #B3261E', padding: '12px 44px', letterSpacing: 10,
      transform: `rotate(-5deg) scale(${2.2 - 1.2 * ease(f, 4, 12)})`, opacity: ease(f, 4, 9)}}>CASE CLOSED</div>
    {p.outro.line ? <div style={{fontFamily: TYPE, fontSize: 50, color: '#EFE6D2', marginTop: 60, maxWidth: 1400, textAlign: 'center', opacity: ease(f, 14, 26)}}>{p.outro.line}</div> : null}
    <div style={{display: 'flex', alignItems: 'center', gap: 30, marginTop: 56, opacity: ease(f, 24, 36)}}>
      <Logo look={{...CASE_LOOK, mode: 'dark', ink: '#EFE6D2', accent: '#F2A541'}} hasLogo={p.has_logo} />
      <div style={{fontFamily: TYPE, fontSize: 40, color: '#F2A541', letterSpacing: 3}}>Subscribe · tai.news</div>
    </div>
  </AbsoluteFill>;
};

// =====================================================================================================================
// A DAY IN 2030
// =====================================================================================================================
const FutureWorld: React.FC<{F: number}> = ({F}) => {
  const blob = (x: number, y: number, r: number, c: string, sp: number, ph: number) =>
    <div style={{position: 'absolute', left: x + Math.sin(F / sp + ph) * 140, top: y + Math.cos(F / (sp * 1.3) + ph) * 100, width: r, height: r, borderRadius: r / 2,
      background: c, filter: 'blur(120px)', opacity: 0.55}} />;
  return <AbsoluteFill style={{background: '#F6F1EA', overflow: 'hidden'}}>
    {blob(-200, -150, 900, '#FFB4A6', 140, 0)}{blob(1250, 520, 1000, '#9ED9D3', 170, 2)}{blob(700, 700, 700, '#FFD9A8', 120, 4)}
    <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(29,43,54,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(29,43,54,0.04) 1px, transparent 1px)', backgroundSize: '120px 120px'}} />
  </AbsoluteFill>;
};

// the year badge: a future year in the opening, rolls back to today when the story rewinds (chapter titles start with "2030:" or "Today:")
const yearOf = (title: string, now: number, fallback: number) => {
  const m = String(title).match(/^\s*(\d{4})\b/); if (m) return Number(m[1]);
  if (/^\s*(today|now|rewind)/i.test(title)) return now;
  return fallback;
};
const YearBadge: React.FC<{year: number; from: number; t: number}> = ({year, from, t}) => {
  const shown = Math.round(from + (year - from) * eio(t, 0, 30));
  return <div style={{position: 'absolute', left: 70, top: 56, display: 'flex', alignItems: 'center', gap: 18}}>
    <div style={{width: 16, height: 16, borderRadius: 8, background: '#FF6B57'}} />
    <div style={{fontFamily: GROTESK, fontWeight: 700, fontSize: 40, color: '#1D2B36', letterSpacing: 2, fontVariantNumeric: 'tabular-nums'}}>{shown}</div>
  </div>;
};

const FutureCard: React.FC<{s: Shot; dur: number; seed: number; p: DocProps; back?: string}> = ({s, dur, seed, p, back}) => {
  const f = useCurrentFrame();
  const a = ease(f, 0, 14);
  const out = dur > 30 ? ease(f, dur - 7, dur) : 0;
  const x: any = s;
  const motion: React.CSSProperties = {opacity: a * (1 - out), transform: `translateY(${(1 - a) * 46 - out * 30}px) scale(${0.95 + 0.05 * a})`, filter: `blur(${(1 - a) * 10}px)`};
  if (s.kind === 'kinetic') {
    const words = String(x.text).split(/\s+/);
    return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 180px'}}>
      <div style={{fontFamily: DSERIF, fontSize: fitSize(x.text, 150, 2.4, 92), lineHeight: 1.08, color: '#1D2B36', textAlign: 'center', opacity: 1 - out}}>
        {words.map((w, i) => { const q = ease(f, 3 + i * 4, 15 + i * 4);
          const hot = x.emphasis && w.toLowerCase().replace(/[^a-z0-9%$.]/g, '').includes(String(x.emphasis).toLowerCase().replace(/[^a-z0-9%$.]/g, ''));
          return <span key={i} style={{display: 'inline-block', opacity: q, transform: `translateY(${(1 - q) * 30}px)`, color: hot ? '#FF6B57' : '#1D2B36', fontStyle: hot ? 'italic' : 'normal', marginRight: '0.24em'}}>{w}</span>; })}
      </div>
    </AbsoluteFill>;
  }
  if (s.kind === 'footage') {
    return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{width: 1560, height: 878, borderRadius: 44, overflow: 'hidden', position: 'relative', boxShadow: '0 40px 90px rgba(29,43,54,0.25)', ...motion}}>
        <Footage s={x} look={FUTURE_LOOK} dur={dur} seed={seed} back={back} />
        {x.label ? <div style={{position: 'absolute', left: 36, bottom: 36, background: 'rgba(255,255,255,0.88)', borderRadius: 40, padding: '14px 30px',
          fontFamily: GROTESK, fontWeight: 700, fontSize: 32, color: '#1D2B36'}}>{x.label}</div> : null}
      </div>
    </AbsoluteFill>;
  }
  return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{borderRadius: 44, overflow: 'hidden', background: '#fff', boxShadow: '0 40px 90px rgba(29,43,54,0.22)', border: '1px solid rgba(29,43,54,0.06)', ...motion}}>
      <Scaled w={1600}><Diagram s={s} look={FUTURE_LOOK} dur={dur} seed={seed} p={p} v="future" /></Scaled>
    </div>
  </AbsoluteFill>;
};

const FutureChapter: React.FC<{title: string}> = ({title}) => {
  const f = useCurrentFrame();
  const r = eio(f, 0, 16) * (1 - eio(f, 40, 56));
  const [lead, rest] = splitTitle(title);
  return <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill style={{background: '#FF6B57', clipPath: `circle(${r * 75}% at 50% 50%)`}} />
    <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: ease(f, 8, 16) * (1 - ease(f, 38, 48))}}>
      {lead ? <div style={{fontFamily: GROTESK, fontWeight: 700, fontSize: 64, color: 'rgba(255,255,255,0.85)', letterSpacing: 6}}>{lead.toUpperCase()}</div> : null}
      <div style={{fontFamily: DSERIF, fontSize: fitSize(rest, 120, 2, 76), color: '#fff', marginTop: 10, maxWidth: 1500, textAlign: 'center', lineHeight: 1.05}}>{rest}</div>
    </AbsoluteFill>
  </AbsoluteFill>;
};

const FutureThumb: React.FC<{p: DocProps; year: number}> = ({p, year}) => {
  const h = p.thumb.headline || p.title; const hi = (p.thumb.highlight || '').toLowerCase();
  return <AbsoluteFill>
    <FutureWorld F={0} />
    {p.thumb.media ? <div style={{position: 'absolute', right: 90, top: 150, width: 760, height: 780, borderRadius: 48, overflow: 'hidden', boxShadow: '0 40px 90px rgba(29,43,54,0.25)'}}>
      <MediaLayer media={p.thumb.media} look={FUTURE_LOOK} seed={3} dur={1} push={0} /></div> : null}
    <div style={{position: 'absolute', left: 100, top: 110, display: 'flex', alignItems: 'center', gap: 16}}>
      <div style={{background: '#FF6B57', color: '#fff', fontFamily: GROTESK, fontWeight: 700, fontSize: 40, borderRadius: 40, padding: '8px 28px'}}>{year}</div>
      <div style={{fontFamily: GROTESK, fontWeight: 500, fontSize: 30, color: '#1D2B36', letterSpacing: 3}}>{String(p.thumb.kicker || p.region).toUpperCase()}</div>
    </div>
    <div style={{position: 'absolute', left: 100, top: 250, width: p.thumb.media ? 950 : 1600, fontFamily: DSERIF, fontSize: (h.length > 46 ? 104 : 124) * (p.thumb.media ? 1 : 1.25), lineHeight: 1.02, color: '#1D2B36'}}>
      {h.split(/\s+/).map((w, i) => <span key={i} style={{color: hi && hi.includes(w.toLowerCase().replace(/[^a-z0-9$%.,]/g, '')) && w.replace(/[^a-z0-9]/gi, '') ? '#FF6B57' : '#1D2B36',
        fontStyle: hi && hi.includes(w.toLowerCase().replace(/[^a-z0-9$%.,]/g, '')) && w.replace(/[^a-z0-9]/gi, '') ? 'italic' : 'normal'}}>{w} </span>)}
    </div>
    <div style={{position: 'absolute', left: 100, bottom: 80}}><Logo look={FUTURE_LOOK} hasLogo={p.has_logo} /></div>
  </AbsoluteFill>;
};

const FutureOutro: React.FC<{p: DocProps}> = ({p}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
    <div style={{fontFamily: DSERIF, fontSize: 104, color: '#1D2B36', maxWidth: 1500, textAlign: 'center', lineHeight: 1.05, opacity: ease(f, 4, 18),
      transform: `translateY(${(1 - ease(f, 4, 18)) * 30}px)`}}>{p.outro.line || 'The future is being built today.'}</div>
    <div style={{display: 'flex', gap: 24, alignItems: 'center', marginTop: 60, opacity: ease(f, 18, 30)}}>
      <Logo look={FUTURE_LOOK} hasLogo={p.has_logo} />
      <div style={{background: '#FF6B57', color: '#fff', borderRadius: 50, padding: '14px 36px', fontFamily: GROTESK, fontWeight: 700, fontSize: 36}}>Subscribe · tai.news</div>
    </div>
  </AbsoluteFill>;
};

// =====================================================================================================================
// THE NUMBERS GAME
// =====================================================================================================================
const NumWorld: React.FC<{F: number}> = ({F}) => <AbsoluteFill style={{background: '#070707'}}>
  <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(57,255,136,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(57,255,136,0.07) 1px, transparent 1px)', backgroundSize: '96px 96px'}} />
  <div style={{position: 'absolute', left: 0, width: 1920, top: (F * 6) % 1300 - 100, height: 2, background: 'rgba(57,255,136,0.25)', boxShadow: '0 0 24px rgba(57,255,136,0.4)'}} />
</AbsoluteFill>;

// rolling digits: every digit spins up to its value
const Roll: React.FC<{text: string; f: number; size: number; color: string; delay?: number}> = ({text, f, size, color, delay = 0}) => (
  <div style={{display: 'flex', fontFamily: BLACK, fontSize: size, lineHeight: 1, color, height: size * 1.02, overflow: 'hidden'}}>
    {text.split('').map((c, i) => {
      if (!/\d/.test(c)) return <span key={i} style={{opacity: ease(f, delay + 2, delay + 8)}}>{c}</span>;
      const target = Number(c); const t = eio(f, delay + i * 2, delay + 18 + i * 3);
      const pos = (1 - t) * (10 + (i % 3) * 10) + target;
      return <span key={i} style={{display: 'inline-block', height: size * 1.02, overflow: 'hidden'}}>
        <span style={{display: 'flex', flexDirection: 'column', transform: `translateY(${-(pos % 10) * size * 1.02}px)`}}>
          {Array.from({length: 11}, (_, d) => <span key={d} style={{height: size * 1.02}}>{d % 10}</span>)}</span></span>;
    })}
  </div>
);

const NumShot: React.FC<{s: Shot; dur: number; seed: number; p: DocProps; back?: string}> = ({s, dur, seed, p, back}) => {
  const f = useCurrentFrame();
  const x: any = s;
  if (s.kind === 'counter') {
    const t = numTxt(x);
    return <AbsoluteFill style={{padding: '0 140px', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      <Roll text={t} f={f} size={fitSize(t, 360, 18, 200)} color="#39FF88" />
      <div style={{fontFamily: BLACK, fontSize: fitSize(x.label || '', 70, 0.8, 44), color: '#F2F2F2', textTransform: 'uppercase', marginTop: 30, maxWidth: 1500, lineHeight: 1.05,
        opacity: ease(f, 12, 22)}}>{x.label}</div>
      {x.source ? <div style={{fontFamily: MONO, fontSize: 24, color: '#8A9A8E', marginTop: 26, letterSpacing: 3, opacity: ease(f, 20, 30)}}>SOURCE · {String(x.source).toUpperCase()}</div> : null}
    </AbsoluteFill>;
  }
  if (s.kind === 'kinetic') {
    const words = String(x.text).toUpperCase().split(/\s+/);
    const per = Math.max(4, Math.min(9, (dur * 0.5) / Math.max(1, words.length)));
    return <AbsoluteFill style={{padding: '0 140px', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      <div style={{fontFamily: BLACK, fontSize: fitSize(x.text, 170, 3, 100), lineHeight: 1.0, color: '#F2F2F2'}}>
        {words.map((w, i) => { const on = f >= 2 + i * per;
          const hot = x.emphasis && w.toLowerCase().replace(/[^a-z0-9%$.]/g, '').includes(String(x.emphasis).toLowerCase().replace(/[^a-z0-9%$.]/g, ''));
          return <span key={i} style={{display: 'inline-block', opacity: on ? 1 : 0, color: hot ? '#070707' : '#F2F2F2', background: hot ? '#39FF88' : 'none', padding: hot ? '0 12px' : 0, marginRight: '0.22em'}}>{w}</span>; })}
      </div>
    </AbsoluteFill>;
  }
  if (s.kind === 'footage') {
    return <AbsoluteFill>
      <Footage s={x} look={NUM_LOOK} dur={dur} seed={seed} back={back} />
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(7,7,7,0.85) 0%, rgba(7,7,7,0) 45%)'}} />
      <AbsoluteFill style={{background: '#39FF88', mixBlendMode: 'multiply', opacity: 0.18}} />
      {x.label ? <div style={{position: 'absolute', left: 140, bottom: 110, fontFamily: BLACK, fontSize: 54, color: '#F2F2F2', textTransform: 'uppercase'}}>{x.label}</div> : null}
    </AbsoluteFill>;
  }
  return <AbsoluteFill><Diagram s={s} look={NUM_LOOK} dur={dur} seed={seed} p={p} v="numbers" /></AbsoluteFill>;
};

const NumChapter: React.FC<{title: string; n: number; total: number}> = ({title, n, total}) => {
  const f = useCurrentFrame();
  const [lead, rest] = splitTitle(title);
  const a = 1 - ease(f, 50, 58);
  return <AbsoluteFill style={{background: '#070707', opacity: a, padding: '0 140px', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{fontFamily: MONO, fontSize: 30, color: '#39FF88', letterSpacing: 6}}>NUMBER {n} OF {total}</div>
    {lead ? <Roll text={lead} f={f} size={fitSize(lead, 380, 20, 220)} color="#39FF88" delay={2} /> : null}
    <div style={{fontFamily: BLACK, fontSize: fitSize(rest, 96, 1.2, 60), color: '#F2F2F2', textTransform: 'uppercase', marginTop: 20, maxWidth: 1600, lineHeight: 1.02,
      opacity: ease(f, 14, 22)}}>{rest}</div>
  </AbsoluteFill>;
};

const NumThumb: React.FC<{p: DocProps}> = ({p}) => {
  const h = p.thumb.headline || p.title;
  const big = (h.match(/[$€£]?\d[\d.,]*\s?(%|[BMK]\b|bn|billion|million)?/i) || [''])[0].trim();
  const rest = h;
  return <AbsoluteFill style={{background: '#070707'}}>
    {p.thumb.media ? <AbsoluteFill style={{left: 760}}><MediaLayer media={p.thumb.media} look={NUM_LOOK} seed={3} dur={1} push={0} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, #070707 0%, rgba(7,7,7,0.4) 50%, rgba(7,7,7,0.2) 100%)'}} /></AbsoluteFill> : null}
    <NumWorld F={0} />
    <div style={{position: 'absolute', left: 100, top: 110, fontFamily: MONO, fontSize: 30, color: '#39FF88', letterSpacing: 6}}>THE NUMBERS GAME · {String(p.thumb.kicker || p.region).toUpperCase()}</div>
    {big ? <div style={{position: 'absolute', left: 90, top: 200, fontFamily: BLACK, fontSize: fitSize(big, 330, 22, 200), color: '#39FF88', lineHeight: 1}}>{big}</div> : null}
    <div style={{position: 'absolute', left: 100, top: big ? 560 : 260, width: 1500, fontFamily: BLACK, fontSize: rest.length > 46 ? 80 : 96, lineHeight: 1.02, color: '#F2F2F2', textTransform: 'uppercase'}}>{rest}</div>
    <div style={{position: 'absolute', left: 100, bottom: 70}}><Logo look={NUM_LOOK} hasLogo={p.has_logo} /></div>
  </AbsoluteFill>;
};

const NumOutro: React.FC<{p: DocProps}> = ({p}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{padding: '0 140px', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{fontFamily: MONO, fontSize: 30, color: '#39FF88', letterSpacing: 6, opacity: ease(f, 0, 8)}}>THE NUMBER TO WATCH</div>
    <div style={{fontFamily: BLACK, fontSize: 104, color: '#F2F2F2', textTransform: 'uppercase', marginTop: 24, maxWidth: 1600, lineHeight: 1.02, opacity: ease(f, 6, 16)}}>{p.outro.line || 'Follow the numbers.'}</div>
    <div style={{display: 'flex', gap: 28, alignItems: 'center', marginTop: 60, opacity: ease(f, 18, 30)}}>
      <Logo look={NUM_LOOK} hasLogo={p.has_logo} />
      <div style={{background: '#39FF88', color: '#070707', fontFamily: BLACK, fontSize: 40, padding: '10px 28px'}}>SUBSCRIBE · TAI.NEWS</div>
    </div>
  </AbsoluteFill>;
};

// =====================================================================================================================
export const StoryDoc: React.FC<DocProps & {variant: number}> = (p) => {
  const F = useCurrentFrame();
  const v: V = VARIANTS[((p.variant % 3) + 3) % 3];
  const look = STORY_LOOKS[VARIANTS.indexOf(v)];
  const tl = p.timeline;
  if (!tl) return <AbsoluteFill style={{background: look.bg}} />;
  const items = tl.items;
  const shotOf = (it: TimelineItem) => p.segments[it.seg!].beats[it.beat!].shots[it.shot!];
  const sections = p.segments.filter((s) => s.kind === 'chapter').map((s) => s.title);
  const bs = (p.backdrops || []).map((b) => b.src);
  const nowYear = Number(String(p.date).slice(0, 4)) || 2026;
  const futureYear = (() => { for (const g of p.segments) { const m = String(g.title).match(/^\s*(20[3-9]\d)\b/); if (m) return Number(m[1]); } return 2030; })();
  const ci = Math.max(0, items.findIndex((it) => F >= it.start && F < it.start + it.dur));
  const cur = items[ci];
  // year for the 2030 version: the opening and any chapter titled with a year live in that year; "Today:" rolls back
  const yearAt = (i: number): number => { const it = items[i]; if (!it || it.seg === undefined) return futureYear;
    const g = p.segments[it.seg]; return g.kind === 'summary' ? futureYear : yearOf(g.title, nowYear, i > 0 ? yearAt(i - 1) : futureYear); };
  const yNow = v === 'future' ? yearAt(ci) : 0;
  let yFrom = yNow, yT = 99;
  if (v === 'future') { for (let j = ci; j > 0; j--) { const a = yearAt(j - 1); if (a !== yearAt(j)) { yFrom = a; yT = F - items[j].start; break; } } }
  let shotNo = 0;

  return <LookCtx.Provider value={look}><AbsoluteFill style={{overflow: 'hidden', background: look.bg}}>
    {v === 'case' ? <CaseWorld p={p} items={items} F={F} shotOf={shotOf} sections={sections} /> : v === 'future' ? <FutureWorld F={F} /> : <NumWorld F={F} />}
    {items.map((it, i) => {
      let body: React.ReactNode = null;
      if (it.kind === 'thumb') body = v === 'case' ? <CaseThumb p={p} /> : v === 'future' ? <FutureThumb p={p} year={futureYear} /> : <NumThumb p={p} />;
      else if (it.kind === 'outro') body = v === 'case' ? <CaseOutro p={p} /> : v === 'future' ? <FutureOutro p={p} /> : <NumOutro p={p} />;
      else {
        const s = shotOf(it); shotNo++;
        const back = bs.length ? bs[it.seg! % bs.length] : undefined;
        body = v === 'case' ? <CaseCard s={s} dur={it.dur} seed={i * 17 + 3} p={p} back={back} idx={shotNo} />
          : v === 'future' ? <FutureCard s={s} dur={it.dur} seed={i * 17 + 3} p={p} back={back} />
            : <NumShot s={s} dur={it.dur} seed={i * 17 + 3} p={p} back={back} />;
      }
      const sec = it.sectionStart && it.seg !== undefined ? sections.indexOf(p.segments[it.seg].title) : -1;
      return <React.Fragment key={i}>
        <Sequence from={it.start} durationInFrames={it.dur} name={`${it.kind}-${i}`}>{body}</Sequence>
        {/* numbers: a green bar wipes across on every cut */}
        {v === 'numbers' && it.kind === 'shot' && i > 1 && sec < 0 ? <Sequence from={Math.max(0, it.start - 3)} durationInFrames={8} name={`bar-${i}`}><BarWipe /></Sequence> : null}
        {sec >= 0 ? <Sequence from={Math.max(0, it.start - 4)} durationInFrames={60} name={`chapter-${i}`}>
          {v === 'case' ? <CaseChapter title={sections[sec]} n={sec + 1} /> : v === 'future' ? <FutureChapter title={sections[sec]} /> : <NumChapter title={sections[sec]} n={sec + 1} total={sections.length} />}
        </Sequence> : null}
      </React.Fragment>;
    })}
    {v === 'future' && cur.kind === 'shot' ? <YearBadge year={yNow} from={yFrom} t={yT} /> : null}
    {v === 'numbers' && cur.kind === 'shot' ? <NumRail n={Math.max(0, sections.indexOf(cur.seg !== undefined ? p.segments[cur.seg].title : ''))} total={sections.length}
      on={p.segments[cur.seg!]?.kind === 'chapter'} /> : null}
    <AbsoluteFill style={{pointerEvents: 'none', backgroundImage: `url(${staticFile('grain.png')})`, mixBlendMode: look.mode === 'dark' ? 'overlay' : 'multiply',
      opacity: look.grain * 0.6, backgroundPosition: `${(F * 37) % 512}px ${(F * 91) % 512}px`}} />
  </AbsoluteFill></LookCtx.Provider>;
};

const BarWipe: React.FC = () => {
  const f = useCurrentFrame();
  const q = eio(f, 0, 7);
  return <AbsoluteFill style={{pointerEvents: 'none'}}><div style={{position: 'absolute', top: 0, bottom: 0, left: -500 + q * 2900, width: 420, background: '#39FF88'}} /></AbsoluteFill>;
};

const NumRail: React.FC<{n: number; total: number; on: boolean}> = ({n, total, on}) => (
  <div style={{position: 'absolute', right: 60, top: 56, display: 'flex', gap: 10, alignItems: 'center'}}>
    <div style={{fontFamily: MONO, fontSize: 22, color: '#8A9A8E', letterSpacing: 4, marginRight: 10}}>THE NUMBERS GAME</div>
    {Array.from({length: total}, (_, i) => <div key={i} style={{width: 44, height: 8, background: on && i <= n ? '#39FF88' : 'rgba(242,242,242,0.18)'}} />)}
  </div>
);

export const _unused = {Img, SANS};
