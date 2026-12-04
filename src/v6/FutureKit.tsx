// A DAY IN 2030: its own animation set (user, 5 Dec 2026). None of the shared v3 diagrams are used here:
// no step boxes, no nodes orbiting a centre, no packet flow. Every scene is an object from an ordinary day in 2030:
//   steps -> day planner with a moving "now" line      flow -> metro line with a travelling train
//   network -> street map with pins and a walking path  counter -> watch dial
//   compare -> before / after slider                    units -> city windows lighting up
//   chart -> skyline (bar) or sun path (line)           icons -> notes pinned to a board
//   timeline -> the sun crossing the sky                globe / route -> boarding pass
//   device -> frosted glass screen with messages
// Each component draws on a 1920x1080 canvas; Story.tsx scales it into the floating card.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, Easing} from 'remotion';
import type {IconItem, Pt} from '../types';
import {Icon} from '../v3/kit';

const INK = '#1D2B36', DIM = '#6A7681', CORAL = '#FF6B57', TEAL = '#1C7C7D', SAND = '#F6F1EA', GOLD = '#F4B740', PAPER = '#FFFDF9';
const SERIF = "'DM Serif Display', 'Playfair Display', serif";
const SANS = "'Space Grotesk', 'Inter', sans-serif";

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const e = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
const eio = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
const cut = (s: any, n: number) => { const t = String(s ?? ''); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
const fmt = (n: number, d = 0) => Number(n).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
// spread the reveals over the first ~60% of the shot so the last item is on screen for a while
const slot = (i: number, n: number, dur: number) => 6 + (i * Math.max(8, (dur * 0.6) / Math.max(1, n)));

const Canvas: React.FC<{children: React.ReactNode; bg?: string}> = ({children, bg = PAPER}) =>
  <AbsoluteFill style={{background: bg, overflow: 'hidden'}}>{children}</AbsoluteFill>;
const Eyebrow: React.FC<{children: React.ReactNode; p?: number; color?: string; style?: React.CSSProperties}> = ({children, p = 1, color = CORAL, style}) =>
  <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 30, letterSpacing: 5, textTransform: 'uppercase', color, opacity: p, ...style}}>{children}</div>;
const Head: React.FC<{children: React.ReactNode; p?: number; size?: number; style?: React.CSSProperties}> = ({children, p = 1, size = 72, style}) =>
  <div style={{fontFamily: SERIF, fontSize: size, lineHeight: 1.05, color: INK, opacity: p, transform: `translateY(${(1 - p) * 20}px)`, ...style}}>{children}</div>;

// ---------------------------------------------------------------- steps: day planner
export const DayPlanner: React.FC<{dur: number; items: IconItem[]}> = ({dur, items}) => {
  const f = useCurrentFrame();
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const day = DAYS[(items || []).reduce((a, x) => a + String(x?.label || '').length, 0) % DAYS.length];
  const list = (items || []).slice(0, 5);
  const times = ['07:30', '09:00', '11:15', '14:00', '17:45'];
  const top = 230, rowH = Math.min(190, Math.floor(770 / Math.max(1, list.length)));
  const nowY = top + interpolate(f, [10, Math.max(20, dur * 0.85)], [-24, list.length * rowH - 22], clamp);
  return <Canvas bg={SAND}>
    <div style={{position: 'absolute', left: 120, top: 90, display: 'flex', alignItems: 'baseline', gap: 26}}>
      <Head size={64} p={e(f, 0, 12)}>{day}</Head>
      <div style={{fontFamily: SANS, fontSize: 34, color: DIM, opacity: e(f, 4, 16)}}>a working day, 2030</div>
    </div>
    {list.map((it, i) => {
      const p = e(f, slot(i, list.length, dur), slot(i, list.length, dur) + 14);
      const passed = nowY > top + i * rowH + 60;
      return <div key={i} style={{position: 'absolute', left: 140, top: top + i * rowH, width: 1660, height: rowH - 22, display: 'flex', alignItems: 'center', gap: 40}}>
        <div style={{width: 150, fontFamily: SANS, fontWeight: 700, fontSize: 34, color: passed ? INK : DIM, fontVariantNumeric: 'tabular-nums', opacity: p}}>{times[i]}</div>
        <div style={{flex: 1, height: '100%', borderRadius: 26, background: '#fff', boxShadow: '0 14px 34px rgba(29,43,54,0.09)', display: 'flex', alignItems: 'center',
          padding: '0 44px', gap: 30, opacity: p, transform: `translateX(${(1 - p) * 120}px)`, borderLeft: `14px solid ${i % 2 ? TEAL : CORAL}`}}>
          <Icon name={it.icon} size={46} color={i % 2 ? TEAL : CORAL} />
          <div style={{fontFamily: SERIF, fontSize: 50, color: INK, flex: 1}}>{cut(it.label, 46)}</div>
          <div style={{width: 46, height: 46, borderRadius: 23, border: `3px solid ${passed ? TEAL : 'rgba(29,43,54,0.2)'}`, background: passed ? TEAL : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{passed ? <Icon name="Check" size={28} color="#fff" stroke={3} /> : null}</div>
        </div>
      </div>;
    })}
    <div style={{position: 'absolute', left: 40, width: 60, top: nowY, height: 0, borderTop: `4px solid ${CORAL}`, opacity: e(f, 8, 16)}}>
      <div style={{position: 'absolute', right: -14, top: -14, width: 24, height: 24, borderRadius: 12, background: CORAL}} />
      <div style={{position: 'absolute', left: 0, top: -36, fontFamily: SANS, fontWeight: 700, fontSize: 20, color: CORAL, letterSpacing: 3}}>NOW</div>
    </div>
  </Canvas>;
};

// ---------------------------------------------------------------- flow: metro line
export const MetroLine: React.FC<{dur: number; nodes: IconItem[]; label?: string}> = ({dur, nodes, label}) => {
  const f = useCurrentFrame();
  const n = Math.max(2, Math.min(5, (nodes || []).length));
  const st = (nodes || []).slice(0, n);
  const x0 = 220, x1 = 1700, yA = 470, yB = 690;
  // the line: left to right, stepping down once in the middle with rounded corners
  const pts = st.map((_, i) => { const x = x0 + (i * (x1 - x0)) / (n - 1); return {x, y: i < n / 2 ? yA : yB}; });
  const draw = eio(f, 0, Math.max(20, dur * 0.25));
  const tr = eio(f, dur * 0.2, Math.max(dur * 0.2 + 10, dur * 0.85));
  const seg = tr * (n - 1); const k = Math.min(n - 2, Math.floor(seg)); const u = seg - k;
  const tx = pts[k].x + (pts[k + 1].x - pts[k].x) * u, ty = pts[k].y + (pts[k + 1].y - pts[k].y) * eio(u, 0.3, 0.7);
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i]; if (a.y === b.y) d += ` L ${b.x} ${b.y}`; else { const mx = (a.x + b.x) / 2; d += ` L ${mx - 60} ${a.y} Q ${mx} ${a.y} ${mx} ${a.y + 60} L ${mx} ${b.y - 60} Q ${mx} ${b.y} ${mx + 60} ${b.y} L ${b.x} ${b.y}`; } }
  return <Canvas>
    <div style={{position: 'absolute', left: 120, top: 100}}>
      <Eyebrow p={e(f, 0, 10)}>Line T · {n} stops</Eyebrow>
      {label ? <Head p={e(f, 4, 16)} size={60} style={{marginTop: 14, maxWidth: 1500}}>{cut(label, 60)}</Head> : null}
    </div>
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      <path d={d} fill="none" stroke="rgba(29,43,54,0.08)" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={TEAL} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
    </svg>
    {pts.map((pt, i) => {
      const reached = tr * (n - 1) >= i - 0.05;
      const p = e(f, 6 + i * 5, 18 + i * 5);
      const above = pt.y === yA;
      return <React.Fragment key={i}>
        <div style={{position: 'absolute', left: pt.x - 30, top: pt.y - 30, width: 60, height: 60, borderRadius: 30, background: '#fff', border: `9px solid ${reached ? CORAL : TEAL}`,
          transform: `scale(${p * (reached ? 1.12 : 1)})`}} />
        <div style={{position: 'absolute', left: pt.x - 170, width: 340, top: above ? pt.y - 190 : pt.y + 70, textAlign: 'center', opacity: p}}>
          <div style={{display: 'flex', justifyContent: 'center', marginBottom: 8}}><Icon name={st[i].icon} size={42} color={reached ? CORAL : DIM} /></div>
          <div style={{fontFamily: SERIF, fontSize: 50, lineHeight: 1.05, color: reached ? INK : DIM}}>{cut(st[i].label, 30)}</div>
        </div>
      </React.Fragment>;
    })}
    <div style={{position: 'absolute', left: tx - 70, top: ty - 30, width: 140, height: 60, borderRadius: 30, background: INK, display: 'flex', alignItems: 'center',
      justifyContent: 'center', gap: 10, opacity: e(f, dur * 0.2, dur * 0.2 + 6), boxShadow: '0 12px 26px rgba(29,43,54,0.3)'}}>
      <div style={{width: 14, height: 14, borderRadius: 7, background: GOLD}} /><div style={{width: 14, height: 14, borderRadius: 7, background: GOLD}} />
      <div style={{width: 14, height: 14, borderRadius: 7, background: GOLD}} />
    </div>
  </Canvas>;
};

// ---------------------------------------------------------------- network: street map
export const StreetMap: React.FC<{dur: number; center: IconItem; nodes: IconItem[]}> = ({dur, center, nodes}) => {
  const f = useCurrentFrame();
  const list = (nodes || []).slice(0, 5);
  const spots = [[430, 430], [900, 300], [1330, 520], [1080, 820], [560, 800]];
  const path = list.map((_, i) => spots[i]);
  const walk = eio(f, 12, Math.max(30, dur * 0.8));
  let d = path.length ? `M ${path[0][0]} ${path[0][1]}` : '';
  for (let i = 1; i < path.length; i++) d += ` L ${path[i - 1][0]} ${path[i][1]} L ${path[i][0]} ${path[i][1]}`;
  return <Canvas bg="#EEF3F1">
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      {[...Array(9)].map((_, i) => <rect key={`v${i}`} x={140 + i * 190} y={0} width={34} height={1080} fill="#fff" opacity={0.9} />)}
      {[...Array(6)].map((_, i) => <rect key={`h${i}`} x={0} y={120 + i * 180} width={1920} height={34} fill="#fff" opacity={0.9} />)}
      <rect x={1560} y={160} width={300} height={500} rx={40} fill="#CFE7DF" />
      <path d="M 0 1000 C 400 940 800 1060 1200 980 S 1800 940 1920 990 L 1920 1080 L 0 1080 Z" fill="#BFE0EE" />
      {d ? <path d={d} fill="none" stroke={CORAL} strokeWidth={9} strokeDasharray="4 22" strokeLinecap="round" pathLength={1000}
        style={{strokeDashoffset: 0}} opacity={0.95} clipPath="url(#walk)" /> : null}
      <defs><clipPath id="walk"><rect x={0} y={0} width={200 + walk * 1500} height={1080} /></clipPath></defs>
    </svg>
    <div style={{position: 'absolute', left: 1600, top: 200, width: 240}}>
      <Eyebrow p={e(f, 0, 10)} color={TEAL} style={{fontSize: 24}}>Around</Eyebrow>
      <Head p={e(f, 3, 14)} size={52} style={{marginTop: 10}}>{cut(center?.label, 40)}</Head>
    </div>
    {list.map((it, i) => {
      const [x, y] = spots[i];
      const p = e(f, slot(i, list.length, dur), slot(i, list.length, dur) + 12);
      const drop = (1 - p) * -60;
      return <div key={i} style={{position: 'absolute', left: x - 30, top: y - 96 + drop, opacity: p}}>
        <div style={{width: 60, height: 60, borderRadius: '30px 30px 30px 0', transform: 'rotate(-45deg)', background: i === 0 ? CORAL : INK, display: 'flex',
          alignItems: 'center', justifyContent: 'center'}}><div style={{transform: 'rotate(45deg)'}}><Icon name={it.icon} size={28} color="#fff" /></div></div>
        <div style={{position: 'absolute', left: 74, top: 4, whiteSpace: 'nowrap', background: '#fff', borderRadius: 18, padding: '10px 22px',
          boxShadow: '0 10px 24px rgba(29,43,54,0.12)', fontFamily: SANS, fontWeight: 600, fontSize: 32, color: INK}}>{cut(it.label, 30)}</div>
      </div>;
    })}
  </Canvas>;
};

// ---------------------------------------------------------------- counter: watch dial
export const WatchDial: React.FC<{dur: number; value: number; from?: number; prefix?: string; suffix?: string; decimals?: number; label: string; source?: string}> = (
  {dur, value, from = 0, prefix = '', suffix = '', decimals = 0, label, source}) => {
  const f = useCurrentFrame();
  const t = eio(f, 4, Math.max(20, dur * 0.55));
  const v = from + (value - from) * t;
  const pct = suffix.trim() === '%' ? Math.max(0.04, Math.min(1, value / 100)) : 0.82;
  const R = 300, C = 2 * Math.PI * R;
  return <Canvas bg={SAND}>
    <div style={{position: 'absolute', left: 200, top: 140, width: 760, height: 760}}>
      <svg width={760} height={760} viewBox="-380 -380 760 760" style={{position: 'absolute', inset: 0}}>
        <circle r={350} fill="#fff" />
        {[...Array(60)].map((_, i) => { const a = (i / 60) * Math.PI * 2; const big = i % 5 === 0;
          return <line key={i} x1={Math.sin(a) * (big ? 318 : 330)} y1={-Math.cos(a) * (big ? 318 : 330)} x2={Math.sin(a) * 342} y2={-Math.cos(a) * 342}
            stroke={big ? INK : 'rgba(29,43,54,0.25)'} strokeWidth={big ? 5 : 2} />; })}
        <circle r={R} fill="none" stroke="rgba(29,43,54,0.07)" strokeWidth={26} />
        <circle r={R} fill="none" stroke={CORAL} strokeWidth={26} strokeLinecap="round" strokeDasharray={`${C * pct * t} ${C}`} transform="rotate(-90)" />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: SERIF, fontSize: Math.max(110, 190 - Math.max(0, `${prefix}${fmt(value, decimals)}${suffix}`.length - 5) * 14), color: INK,
          fontVariantNumeric: 'tabular-nums'}}>{prefix}{fmt(v, decimals)}{suffix}</div>
      </div>
    </div>
    <div style={{position: 'absolute', left: 1060, top: 330, width: 720}}>
      <Eyebrow p={e(f, 8, 18)}>By the numbers</Eyebrow>
      <Head p={e(f, 12, 26)} size={70} style={{marginTop: 20}}>{cut(label, 90)}</Head>
      {source ? <div style={{fontFamily: SANS, fontSize: 28, color: DIM, marginTop: 30, opacity: e(f, 20, 30)}}>Source: {cut(source, 60)}</div> : null}
    </div>
  </Canvas>;
};

// ---------------------------------------------------------------- compare: before / after slider
export const Slider: React.FC<{dur: number; title?: string; left: IconItem & {value: string}; right: IconItem & {value: string}}> = ({dur, title, left, right}) => {
  const f = useCurrentFrame();
  const s = 1920 * (1 - eio(f, dur * 0.3, Math.max(dur * 0.3 + 10, dur * 0.62)) * 0.5); // handle: right edge -> middle
  const side = (it: any, bg: string, fg: string, tag: string) => <AbsoluteFill style={{background: bg, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 110px'}}>
    <Eyebrow color={fg === '#fff' ? 'rgba(255,255,255,0.8)' : CORAL}>{tag}</Eyebrow>
    <div style={{fontFamily: SERIF, fontSize: String(it?.value || '').length > 7 ? 130 : 180, color: fg, lineHeight: 1, marginTop: 20, maxWidth: 720, overflowWrap: 'anywhere'}}>{cut(it?.value, 12)}</div>
    <div style={{fontFamily: SANS, fontSize: 44, color: fg, opacity: 0.85, marginTop: 24, maxWidth: 700}}>{cut(it?.label, 60)}</div>
  </AbsoluteFill>;
  return <Canvas>
    <AbsoluteFill style={{opacity: e(f, 0, 10)}}>{side(left, SAND, INK, 'Before')}</AbsoluteFill>
    <AbsoluteFill style={{clipPath: `inset(0 0 0 ${s}px)`}}>
      <AbsoluteFill style={{left: 960}}>{side(right, TEAL, '#fff', 'After')}</AbsoluteFill>
    </AbsoluteFill>
    <div style={{position: 'absolute', left: s - 3, top: 0, width: 6, height: 1080, background: '#fff', opacity: s < 1915 ? 1 : 0}}>
      <div style={{position: 'absolute', left: -38, top: 502, width: 82, height: 82, borderRadius: 41, background: '#fff', boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name="ChevronsLeftRight" size={40} color={INK} /></div>
    </div>
    {title ? <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: e(f, 2, 12)}}>
      <div style={{background: '#fff', borderRadius: 40, padding: '14px 36px', boxShadow: '0 10px 30px rgba(0,0,0,0.12)', fontFamily: SANS, fontWeight: 700, fontSize: 32,
        color: INK, letterSpacing: 3}}>{cut(title, 60).toUpperCase()}</div></div> : null}
  </Canvas>;
};

// ---------------------------------------------------------------- units: city windows
export const CityWindows: React.FC<{dur: number; total: number; highlight: number; label: string}> = ({dur, total, highlight, label}) => {
  const f = useCurrentFrame();
  const T = Math.max(4, Math.min(100, Math.round(total || 10))), H = Math.max(0, Math.min(T, Math.round(highlight || 0)));
  const towers = [{x: 180, w: 300, h: 620}, {x: 520, w: 380, h: 780}, {x: 940, w: 260, h: 540}, {x: 1240, w: 340, h: 700}];
  // spread T windows across the towers
  const cols = (w: number) => Math.max(2, Math.floor((w - 40) / 64));
  const cells: {x: number; y: number}[] = [];
  towers.forEach((t) => { const c = cols(t.w); for (let r = 0; r < 12; r++) for (let k = 0; k < c; k++) cells.push({x: t.x + 30 + k * 64, y: 1020 - t.h + 40 + r * 64}); });
  const order = cells.map((c, i) => ({c, k: Math.sin(i * 12.9898) * 43758.5453 % 1})).sort((a, b) => a.k - b.k).map((x) => x.c);
  const picked = order.slice(0, T);
  const lit = Math.floor(H * eio(f, 10, Math.max(20, dur * 0.65)));
  return <Canvas bg="#22324A">
    <AbsoluteFill style={{background: 'linear-gradient(#22324A, #3D4E6B 70%, #6F6A86)'}} />
    {towers.map((t, i) => <div key={i} style={{position: 'absolute', left: t.x, top: 1020 - t.h, width: t.w, height: t.h, background: '#18243A', borderRadius: '10px 10px 0 0'}} />)}
    {cells.map((c, i) => <div key={`d${i}`} style={{position: 'absolute', left: c.x, top: c.y, width: 40, height: 46, borderRadius: 5, background: 'rgba(255,255,255,0.06)'}} />)}
    {picked.slice(0, lit).map((c, i) => <div key={i} style={{position: 'absolute', left: c.x, top: c.y, width: 40, height: 46, borderRadius: 5,
      background: GOLD, boxShadow: `0 0 26px ${GOLD}99`}} />)}
    <div style={{position: 'absolute', left: 0, right: 0, top: 1020, height: 60, background: '#111A2B'}} />
    <div style={{position: 'absolute', left: 1640, top: 260, width: 240}}>
      <div style={{fontFamily: SERIF, fontSize: 150, color: GOLD, lineHeight: 1}}>{lit}<span style={{fontSize: 70, color: 'rgba(255,255,255,0.5)'}}>/{T}</span></div>
    </div>
    <div style={{position: 'absolute', left: 1640, top: 450, width: 250, fontFamily: SANS, fontSize: 38, lineHeight: 1.2, color: '#fff', opacity: e(f, 8, 18)}}>{cut(label, 70)}</div>
  </Canvas>;
};

// ---------------------------------------------------------------- chart: skyline (bar) / sun path (line)
export const Skyline: React.FC<{dur: number; chart: 'line' | 'bar'; title: string; unit?: string; prefix?: string; points: {label: string; value: number}[]; source?: string}> = (
  {dur, chart, title, unit = '', prefix = '', points, source}) => {
  const f = useCurrentFrame();
  const pts = (points || []).slice(0, 7);
  const max = Math.max(1, ...pts.map((p) => p.value));
  const L = 200, R = 1720, B = 900, Hh = 560;
  const head = <div style={{position: 'absolute', left: 140, top: 90}}>
    <Head p={e(f, 0, 12)} size={60}>{cut(title, 60)}</Head>
    {source ? <div style={{fontFamily: SANS, fontSize: 26, color: DIM, marginTop: 12, opacity: e(f, 6, 16)}}>Source: {cut(source, 60)}</div> : null}
  </div>;
  if (chart === 'line') {
    const xy = pts.map((p, i) => [L + (i * (R - L)) / Math.max(1, pts.length - 1), B - (p.value / max) * Hh] as [number, number]);
    const draw = eio(f, 6, Math.max(20, dur * 0.7));
    const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
    const k = Math.min(xy.length - 1, Math.floor(draw * (xy.length - 1)));
    const u = draw * (xy.length - 1) - k;
    const sun = xy.length > 1 ? [xy[k][0] + ((xy[Math.min(k + 1, xy.length - 1)][0] - xy[k][0]) * u), xy[k][1] + ((xy[Math.min(k + 1, xy.length - 1)][1] - xy[k][1]) * u)] : xy[0];
    return <Canvas bg="#FFF4EA">
      <AbsoluteFill style={{background: 'linear-gradient(#FFE6D3, #FFF8F1 60%)'}} />
      {head}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <line x1={140} x2={1780} y1={B} y2={B} stroke="rgba(29,43,54,0.25)" strokeWidth={3} />
        <path d={d} fill="none" stroke={CORAL} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
      </svg>
      {sun ? <div style={{position: 'absolute', left: sun[0] - 40, top: sun[1] - 40, width: 80, height: 80, borderRadius: 40, background: GOLD, boxShadow: `0 0 70px ${GOLD}`}} /> : null}
      {xy.map(([x, y], i) => { const p = draw * (xy.length - 1) >= i - 0.02 ? e(f, 0, 1) : 0;
        return <div key={i} style={{position: 'absolute', left: x - 110, width: 220, top: y - 96, textAlign: 'center', opacity: p}}>
          <div style={{fontFamily: SERIF, fontSize: 42, color: INK}}>{prefix}{fmt(pts[i].value, pts[i].value % 1 ? 1 : 0)}{unit}</div>
        </div>; })}
      {xy.map(([x], i) => <div key={`l${i}`} style={{position: 'absolute', left: x - 110, width: 220, top: B + 22, textAlign: 'center', fontFamily: SANS, fontSize: 28, color: DIM}}>{cut(pts[i].label, 14)}</div>)}
    </Canvas>;
  }
  const w = Math.min(220, ((R - L) / Math.max(1, pts.length)) * 0.7);
  return <Canvas bg="#EAF3F4">
    <AbsoluteFill style={{background: 'linear-gradient(#DDEFF2, #F7FBFB 70%)'}} />
    {head}
    <div style={{position: 'absolute', left: 0, right: 0, top: B, height: 180, background: '#CFE2E4'}} />
    {pts.map((pt, i) => {
      const x = L + (i + 0.5) * ((R - L) / pts.length) - w / 2;
      const g = e(f, slot(i, pts.length, dur), slot(i, pts.length, dur) + 18);
      const h = (pt.value / max) * Hh * g;
      const hot = pt.value === max;
      return <React.Fragment key={i}>
        <div style={{position: 'absolute', left: x, top: B - h, width: w, height: h, background: hot ? CORAL : INK, borderRadius: '8px 8px 0 0', overflow: 'hidden',
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,${hot ? 0.45 : 0.25}) 6px, transparent 7px)`, backgroundSize: '34px 40px', backgroundPosition: '6px 14px'}} />
        <div style={{position: 'absolute', left: x - 40, width: w + 80, top: B - h - 70, textAlign: 'center', fontFamily: SERIF, fontSize: 44, color: hot ? CORAL : INK, opacity: g}}>
          {prefix}{fmt(pt.value, pt.value % 1 ? 1 : 0)}{unit}</div>
        <div style={{position: 'absolute', left: x - 40, width: w + 80, top: B + 26, textAlign: 'center', fontFamily: SANS, fontSize: 28, color: INK, opacity: g}}>{cut(pt.label, 14)}</div>
      </React.Fragment>;
    })}
  </Canvas>;
};

// ---------------------------------------------------------------- icons: notes pinned to a board
export const PinBoard: React.FC<{dur: number; title?: string; items: IconItem[]}> = ({dur, title, items}) => {
  const f = useCurrentFrame();
  const list = (items || []).slice(0, 6);
  const cols = list.length > 4 ? 3 : 2;
  const colors = ['#FFE29A', '#FFD0C7', '#CDEBE6', '#E3DBFF', '#FFE29A', '#CDEBE6'];
  return <Canvas bg="#EDE6DA">
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(29,43,54,0.07) 2px, transparent 2px)', backgroundSize: '28px 28px'}} />
    {title ? <Head p={e(f, 0, 12)} size={60} style={{position: 'absolute', left: 140, top: 80}}>{cut(title, 60)}</Head> : null}
    {list.map((it, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const W = list.length <= 2 ? 760 : cols === 3 ? 470 : 640;
      const x = (1920 - Math.min(cols, list.length) * W - (Math.min(cols, list.length) - 1) * 70) / 2 + c * (W + 70), y = (list.length <= 2 ? 360 : title ? 260 : 200) + r * 360;
      const p = e(f, slot(i, list.length, dur), slot(i, list.length, dur) + 10);
      const rot = [-3, 2.5, -1.5, 3, -2.5, 1.5][i];
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: W, height: 290, background: colors[i], borderRadius: 6,
        boxShadow: `0 ${18 * p}px ${36 * p}px rgba(29,43,54,0.18)`, transform: `rotate(${rot}deg) scale(${1.25 - 0.25 * p})`, opacity: p, padding: 40, boxSizing: 'border-box'}}>
        <div style={{position: 'absolute', left: W / 2 - 16, top: -14, width: 32, height: 32, borderRadius: 16, background: i % 2 ? TEAL : CORAL, boxShadow: '0 4px 8px rgba(0,0,0,0.25)'}} />
        <Icon name={it.icon} size={60} color={INK} />
        <div style={{fontFamily: SERIF, fontSize: 46, lineHeight: 1.1, color: INK, marginTop: 22}}>{cut(it.label, 44)}</div>
      </div>;
    })}
  </Canvas>;
};

// ---------------------------------------------------------------- timeline: the sun crossing the sky
export const SunArc: React.FC<{dur: number; items: {year: string; text: string}[]}> = ({dur, items}) => {
  const f = useCurrentFrame();
  const list = (items || []).slice(0, 5);
  const cx = 960, cy = 930, rx = 760, ry = 640;
  const t = eio(f, 6, Math.max(20, dur * 0.85));
  const at = (u: number) => [cx - Math.cos(u * Math.PI) * rx, cy - Math.sin(u * Math.PI) * ry];
  const [sx, sy] = at(0.08 + t * 0.84);
  const sky = interpolate(t, [0, 0.5, 1], [0, 1, 0.35]);
  return <Canvas bg="#FFE2CC">
    <AbsoluteFill style={{background: `linear-gradient(rgba(140,200,230,${sky}), rgba(255,226,204,1))`}} />
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      <path d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`} fill="none" stroke="rgba(29,43,54,0.18)" strokeWidth={3} strokeDasharray="10 14" />
    </svg>
    <div style={{position: 'absolute', left: sx - 60, top: sy - 60, width: 120, height: 120, borderRadius: 60, background: GOLD, boxShadow: `0 0 110px ${GOLD}`}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: cy, height: 150, background: '#2E4A55'}} />
    {list.map((it, i) => {
      const u = 0.08 + (i / Math.max(1, list.length - 1)) * 0.84;
      const [x, y] = at(u);
      const on = t * 0.84 + 0.08 >= u - 0.01;
      const p = on ? e(f, 0, 1) : 0.25;
      const edge = i === 0 || i === list.length - 1;
      const ty = edge ? y - 150 : Math.min(y + 34, cy - 170);
      return <React.Fragment key={i}>
        <div style={{position: 'absolute', left: x - 11, top: y - 11, width: 22, height: 22, borderRadius: 11, background: on ? CORAL : INK, opacity: Math.max(0.4, p)}} />
        <div style={{position: 'absolute', left: x - 160, width: 320, top: ty, textAlign: 'center', opacity: p}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, color: on ? CORAL : INK}}>{cut(it.year, 10)}</div>
        <div style={{fontFamily: SERIF, fontSize: 34, lineHeight: 1.1, color: INK, marginTop: 6}}>{cut(it.text, 46)}</div>
      </div></React.Fragment>;
    })}
  </Canvas>;
};

// ---------------------------------------------------------------- globe / route: boarding pass
export const BoardingPass: React.FC<{dur: number; region?: string; points?: Pt[]; compare?: {label: string; value: string}[]; label?: string}> = (
  {dur, region, points, compare, label}) => {
  const f = useCurrentFrame();
  const pts = (points || []).filter((x) => x && x.name);
  const a = pts[0]?.name || region || 'Here', b = pts[pts.length - 1]?.name || region || 'There';
  const code = (s: string) => s.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'T&I';
  const p = e(f, 0, 14);
  const fly = eio(f, 12, Math.max(24, dur * 0.7));
  const fields = (compare && compare.length ? compare : [{label: 'Region', value: region || ''}, {label: 'Year', value: '2030'}]).slice(0, 3);
  return <Canvas bg={SAND}>
    <div style={{position: 'absolute', left: 170, top: 170, width: 1580, height: 740, background: '#fff', borderRadius: 40, boxShadow: '0 30px 70px rgba(29,43,54,0.16)',
      transform: `translateY(${(1 - p) * 60}px) rotate(${(1 - p) * -2}deg)`, opacity: p, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: 120, background: CORAL, display: 'flex', alignItems: 'center', padding: '0 60px', justifyContent: 'space-between'}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 36, color: '#fff', letterSpacing: 6}}>BOARDING PASS</div>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 30, color: 'rgba(255,255,255,0.85)', letterSpacing: 4}}>T&I · 2030</div>
      </div>
      <div style={{position: 'absolute', left: 60, top: 180}}>
        <div style={{fontFamily: SERIF, fontSize: 170, color: INK, lineHeight: 1}}>{code(a)}</div>
        <div style={{fontFamily: SANS, fontSize: 32, color: DIM, marginTop: 6}}>{cut(a, 22)}</div>
      </div>
      <div style={{position: 'absolute', right: 440, top: 180, textAlign: 'right'}}>
        <div style={{fontFamily: SERIF, fontSize: 170, color: INK, lineHeight: 1}}>{code(b)}</div>
        <div style={{fontFamily: SANS, fontSize: 32, color: DIM, marginTop: 6}}>{cut(b, 22)}</div>
      </div>
      <svg width={1580} height={740} style={{position: 'absolute', inset: 0}}>
        <path d="M 400 300 Q 620 160 840 300" fill="none" stroke="rgba(29,43,54,0.3)" strokeWidth={4} strokeDasharray="10 12" />
      </svg>
      <div style={{position: 'absolute', left: 400 + fly * 440 - 26, top: 300 - Math.sin(fly * Math.PI) * 70 - 26}}>
        <div style={{transform: `rotate(${interpolate(fly, [0, 1], [-25, 25])}deg)`}}><Icon name="Plane" size={52} color={CORAL} /></div>
      </div>
      <div style={{position: 'absolute', left: 60, right: 440, top: 470, display: 'flex', gap: 60}}>
        {fields.map((x, i) => <div key={i} style={{opacity: e(f, 14 + i * 6, 24 + i * 6)}}>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 24, color: DIM, letterSpacing: 3, textTransform: 'uppercase'}}>{cut(x.label, 18)}</div>
          <div style={{fontFamily: SERIF, fontSize: 54, color: INK, marginTop: 6}}>{cut(x.value, 14)}</div>
        </div>)}
      </div>
      {label ? <div style={{position: 'absolute', left: 60, right: 440, bottom: 50, fontFamily: SANS, fontSize: 34, color: INK, opacity: e(f, 20, 30)}}>{cut(label, 60)}</div> : null}
      <div style={{position: 'absolute', right: 380, top: 120, bottom: 0, borderLeft: '4px dashed rgba(29,43,54,0.15)'}} />
      <div style={{position: 'absolute', right: 70, top: 200, width: 240}}>
        {[...Array(22)].map((_, i) => <div key={i} style={{height: 12, marginBottom: 7, background: INK, width: `${40 + ((i * 37) % 60)}%`, opacity: 0.85}} />)}
      </div>
    </div>
  </Canvas>;
};

// ---------------------------------------------------------------- device: frosted glass screen
export const GlassScreen: React.FC<{dur: number; app: string; lines: string[]}> = ({dur, app, lines}) => {
  const f = useCurrentFrame();
  const list = (lines || []).slice(0, 4);
  return <Canvas bg={SAND}>
    <AbsoluteFill style={{background: 'radial-gradient(circle at 25% 30%, #FFB4A6 0, transparent 45%), radial-gradient(circle at 80% 75%, #9ED9D3 0, transparent 45%)'}} />
    <div style={{position: 'absolute', left: 360, top: 120, width: 1200, height: 840, borderRadius: 56, background: 'rgba(255,255,255,0.55)', backdropFilter: 'blur(30px)',
      border: '2px solid rgba(255,255,255,0.9)', boxShadow: '0 40px 90px rgba(29,43,54,0.18)', opacity: e(f, 0, 12), transform: `translateY(${(1 - e(f, 0, 12)) * 40}px)`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '44px 60px'}}>
        <div style={{width: 60, height: 60, borderRadius: 18, background: CORAL, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name="Sparkles" size={32} color="#fff" /></div>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, color: INK}}>{cut(app, 30)}</div>
      </div>
      <div style={{padding: '0 60px', display: 'flex', flexDirection: 'column', gap: 26}}>
        {list.map((ln, i) => {
          const st = slot(i, list.length, dur);
          const p = e(f, st, st + 10);
          const mine = i % 2 === 1;
          const typed = Math.round(String(ln).length * e(f, st, st + 18));
          return <div key={i} style={{alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: 820, background: mine ? INK : '#fff', color: mine ? '#fff' : INK,
            borderRadius: mine ? '30px 30px 8px 30px' : '30px 30px 30px 8px', padding: '24px 34px', fontFamily: SANS, fontSize: 36, lineHeight: 1.25,
            opacity: p, transform: `translateY(${(1 - p) * 24}px)`, boxShadow: '0 10px 24px rgba(29,43,54,0.08)'}}>{cut(String(ln).slice(0, typed), 90)}</div>;
        })}
      </div>
    </div>
  </Canvas>;
};


// ---------------------------------------------------------------- counter (alt): a receipt printing the number
export const Receipt: React.FC<{dur: number; value: number; from?: number; prefix?: string; suffix?: string; decimals?: number; label: string; source?: string}> = (
  {dur, value, from = 0, prefix = '', suffix = '', decimals = 0, label, source}) => {
  const f = useCurrentFrame();
  const up = e(f, 0, 18);
  const v = from + (value - from) * eio(f, 14, Math.max(30, dur * 0.6));
  const txt = `${prefix}${fmt(value, decimals)}${suffix}`;
  const MONOF = "'IBM Plex Mono', 'JetBrains Mono', monospace";
  return <Canvas bg="#E9E2D6">
    <AbsoluteFill style={{backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.35) 25%, transparent 25%)', backgroundSize: '80px 80px', opacity: 0.4}} />
    <div style={{position: 'absolute', left: 1180, top: 300, width: 620}}>
      <Eyebrow p={e(f, 6, 16)}>On record</Eyebrow>
      <Head p={e(f, 10, 22)} size={66} style={{marginTop: 18}}>{cut(label, 80)}</Head>
    </div>
    <div style={{position: 'absolute', left: 260, top: 80 + (1 - up) * 900, width: 760, background: '#fff', padding: '60px 60px 90px', boxSizing: 'border-box',
      boxShadow: '0 30px 60px rgba(29,43,54,0.18)', transform: 'rotate(-2deg)', fontFamily: MONOF, color: INK,
      clipPath: 'polygon(0 0,100% 0,100% 97%,95% 100%,90% 97%,85% 100%,80% 97%,75% 100%,70% 97%,65% 100%,60% 97%,55% 100%,50% 97%,45% 100%,40% 97%,35% 100%,30% 97%,25% 100%,20% 97%,15% 100%,10% 97%,5% 100%,0 97%)'}}>
      <div style={{textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: 6}}>T&I NEWS</div>
      <div style={{textAlign: 'center', fontSize: 24, color: DIM, marginTop: 8}}>STORIES BEHIND THE TECHNOLOGY</div>
      <div style={{borderTop: '3px dashed rgba(29,43,54,0.3)', margin: '34px 0'}} />
      {[0, 1, 2].map((i) => <div key={i} style={{height: 18, background: 'rgba(29,43,54,0.12)', borderRadius: 9, width: `${[82, 64, 74][i]}%`, marginBottom: 22, opacity: e(f, 10 + i * 4, 18 + i * 4)}} />)}
      <div style={{borderTop: '3px dashed rgba(29,43,54,0.3)', margin: '30px 0'}} />
      <div style={{fontSize: 30, letterSpacing: 4, color: DIM}}>FIGURE</div>
      <div style={{fontFamily: SERIF, fontSize: Math.max(96, 170 - Math.max(0, txt.length - 6) * 12), lineHeight: 1.05, color: CORAL, fontVariantNumeric: 'tabular-nums'}}>{prefix}{fmt(v, decimals)}{suffix}</div>
      {source ? <div style={{fontSize: 22, color: DIM, marginTop: 26}}>SRC: {cut(source, 40).toUpperCase()}</div> : null}
    </div>
  </Canvas>;
};

// ---------------------------------------------------------------- compare (alt): two tickets, then and next
export const Tickets: React.FC<{dur: number; title?: string; left: IconItem & {value: string}; right: IconItem & {value: string}}> = ({dur, title, left, right}) => {
  const f = useCurrentFrame();
  const t = (it: any, i: number) => {
    const p = e(f, 4 + i * Math.max(10, dur * 0.25), 18 + i * Math.max(10, dur * 0.25));
    const val = cut(it?.value, 12);
    return <div style={{width: 700, height: 560, borderRadius: 34, background: i ? CORAL : '#fff', color: i ? '#fff' : INK, position: 'relative', padding: 56, boxSizing: 'border-box',
      boxShadow: '0 30px 60px rgba(29,43,54,0.16)', opacity: p, transform: `translateY(${(1 - p) * 80}px) rotate(${i ? 2 : -2}deg)`,
      WebkitMaskImage: 'radial-gradient(circle at 0 62%, transparent 34px, #000 35px), radial-gradient(circle at 100% 62%, transparent 34px, #000 35px)',
      WebkitMaskComposite: 'source-in' as any}}>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: 5, opacity: 0.75}}>{i ? 'NEXT' : 'NOW'}</div>
      <div style={{fontFamily: SERIF, fontSize: val.length > 8 ? 120 : 160, lineHeight: 1, marginTop: 40}}>{val}</div>
      <div style={{position: 'absolute', left: 56, right: 56, top: 380, borderTop: `4px dashed ${i ? 'rgba(255,255,255,0.5)' : 'rgba(29,43,54,0.18)'}`}} />
      <div style={{position: 'absolute', left: 56, right: 56, top: 420, fontFamily: SANS, fontSize: 38, lineHeight: 1.15}}>{cut(it?.label, 48)}</div>
    </div>;
  };
  return <Canvas bg={SAND}>
    {title ? <Head p={e(f, 0, 12)} size={60} style={{position: 'absolute', left: 0, right: 0, top: 90, textAlign: 'center'}}>{cut(title, 60)}</Head> : null}
    <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', gap: 120}}>{t(left, 0)}{t(right, 1)}</div>
  </Canvas>;
};

// ---------------------------------------------------------------- globe / route (alt): a postcard from the region
export const Postcard: React.FC<{dur: number; region?: string; label?: string; place?: string}> = ({dur, region, label, place}) => {
  const f = useCurrentFrame();
  const p = e(f, 0, 16);
  const stamp = e(f, 18, 26);
  return <Canvas bg="#E7EFEC">
    <div style={{position: 'absolute', left: 260, top: 150, width: 1400, height: 780, background: '#FFFDF6', borderRadius: 12, boxShadow: '0 40px 80px rgba(29,43,54,0.18)',
      transform: `rotate(${-3 + p * 1.5}deg) translateY(${(1 - p) * 80}px)`, opacity: p}}>
      <div style={{position: 'absolute', left: 80, top: 90, width: 640}}>
        <Eyebrow color={TEAL}>Greetings from</Eyebrow>
        <div style={{fontFamily: SERIF, fontSize: (place || region || '').length > 12 ? 120 : 160, lineHeight: 0.95, color: INK, marginTop: 20}}>{cut(place || region, 22)}</div>
        {label ? <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 46, lineHeight: 1.2, color: DIM, marginTop: 40, opacity: e(f, 12, 24)}}>{cut(label, 80)}</div> : null}
      </div>
      <div style={{position: 'absolute', left: 800, top: 80, bottom: 80, borderLeft: '3px solid rgba(29,43,54,0.12)'}} />
      <div style={{position: 'absolute', right: 80, top: 80, width: 200, height: 240, border: '6px dotted rgba(29,43,54,0.3)', background: CORAL, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: SERIF, fontSize: 90, color: '#fff'}}>30</div></div>
      <div style={{position: 'absolute', right: 200, top: 230, width: 260, height: 260, borderRadius: 130, border: `6px solid ${INK}`, opacity: 0.55 * stamp,
        transform: `rotate(-14deg) scale(${1.4 - 0.4 * stamp})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 30, color: INK,
        letterSpacing: 3, textAlign: 'center'}}>{cut(region, 14).toUpperCase()}<br />2030</div>
      {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 880, right: 80, top: 560 + i * 70, borderTop: '3px solid rgba(29,43,54,0.15)'}} />)}
    </div>
  </Canvas>;
};


// ---------------------------------------------------------------- list (alt): a street signpost, one arrow per item
export const Signpost: React.FC<{dur: number; title?: string; items: IconItem[]}> = ({dur, title, items}) => {
  const f = useCurrentFrame();
  const list = (items || []).slice(0, 4);
  const sway = Math.sin(f / 18) * 0.6;
  return <Canvas bg="#DCEBEA">
    <AbsoluteFill style={{background: 'linear-gradient(#CFE6E8, #F4EFE6 75%)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 900, height: 180, background: '#E4DACB'}} />
    {title ? <Head p={e(f, 0, 12)} size={60} style={{position: 'absolute', left: 140, top: 90, maxWidth: 700}}>{cut(title, 50)}</Head> : null}
    <div style={{position: 'absolute', left: 1130, top: 170, width: 34, height: 760, background: INK, borderRadius: 8}} />
    {list.map((it, i) => {
      const right = i % 2 === 0;
      const p = e(f, slot(i, list.length, dur), slot(i, list.length, dur) + 12);
      const y = 210 + i * 170;
      const W = 640;
      return <div key={i} style={{position: 'absolute', top: y, left: right ? 1147 : 1147 - W, width: W, height: 120, transformOrigin: right ? '0 50%' : '100% 50%',
        transform: `rotate(${(right ? -1 : 1) * (2 + sway)}deg) scaleX(${0.2 + 0.8 * p})`, opacity: p}}>
        <div style={{position: 'absolute', inset: 0, background: i % 2 ? TEAL : CORAL, borderRadius: 10,
          clipPath: right ? 'polygon(0 0, 88% 0, 100% 50%, 88% 100%, 0 100%)' : 'polygon(12% 0, 100% 0, 100% 100%, 12% 100%, 0 50%)'}} />
        <div style={{position: 'absolute', top: 0, bottom: 0, left: right ? 40 : 110, right: right ? 110 : 40, display: 'flex', alignItems: 'center', gap: 22,
          justifyContent: right ? 'flex-start' : 'flex-end'}}>
          <Icon name={it.icon} size={44} color="#fff" />
          <div style={{fontFamily: SERIF, fontSize: 44, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{cut(it.label, 24)}</div>
        </div>
      </div>;
    })}
  </Canvas>;
};

// the dispatcher Story.tsx calls for the A DAY IN 2030 version.
// Variety rule (user, 5 Dec 2026: the same animation must not keep coming back): shots that carry the same kind of data
// share a pool of designs, and each new shot takes the design used least so far in this episode (ties: the next in order).
const POOLS: Record<string, string[]> = {list: ['planner', 'metro', 'map', 'board', 'sign'], number: ['dial', 'receipt', 'windows'], compare: ['slider', 'tickets'],
  place: ['pass', 'postcard'], chart: ['chart'], timeline: ['sun'], device: ['glass']};
const POOL_OF: Record<string, string> = {steps: 'list', flow: 'list', network: 'list', icons: 'list', counter: 'number', units: 'number', compare: 'compare',
  globe: 'place', route: 'place', chart: 'chart', timeline: 'timeline', device: 'device'};
const fits = (d: string, s: any) => {
  const items = s.items || s.nodes || [];
  if (d === 'planner' || d === 'metro' || d === 'map') return items.length >= 3;
  if (d === 'windows') return s.kind === 'units' ? true : String(s.suffix || '').trim() === '%' && s.value >= 1 && s.value <= 100;
  if (d === 'pass') { const pts = (s.points || []).map((x: any) => x?.name).filter(Boolean); return pts.length >= 2 && pts[0] !== pts[pts.length - 1]; }
  return true;
};
const plan = new WeakMap<object, Map<object, string>>();
const designFor = (p: any, s: any): string => {
  let m = plan.get(p);
  if (!m) {
    m = new Map(); const used: Record<string, number> = {};
    (p?.segments || []).forEach((g: any) => (g.beats || []).forEach((b: any) => (b.shots || []).forEach((x: any) => {
      const pool = POOLS[POOL_OF[x.kind]]; if (!pool) return;
      const ok = pool.filter((d) => fits(d, x)); const cands = ok.length ? ok : [pool[pool.length - 1]];
      const pick = cands.slice().sort((a, b) => (used[a] || 0) - (used[b] || 0))[0];
      used[pick] = (used[pick] || 0) + 1; m!.set(x, pick);
    })));
    plan.set(p, m);
  }
  return m.get(s) || '';
};

export const FutureDiagram: React.FC<{s: any; dur: number; region: string; p?: any}> = ({s, dur, region, p}) => {
  const d = designFor(p, s) || ({steps: 'planner', flow: 'metro', network: 'map', icons: 'board', counter: 'dial', units: 'windows', compare: 'slider', globe: 'postcard', route: 'pass'} as any)[s.kind];
  const items = s.items || s.nodes || [];
  const num = s.kind === 'units' ? {value: s.highlight, suffix: ` of ${s.total}`, label: s.label} : s;
  const name = s.kind === 'network' ? s.center?.label : s.title || s.label;
  switch (d) {
    case 'planner': return <DayPlanner dur={dur} items={items} />;
    case 'metro': return <MetroLine dur={dur} nodes={items} label={name} />;
    case 'map': return <StreetMap dur={dur} center={s.center || {icon: 'MapPin', label: name || region}} nodes={items} />;
    case 'sign': return <Signpost dur={dur} title={name} items={s.center ? [s.center, ...items] : items} />;
    case 'board': return <PinBoard dur={dur} title={name} items={s.center ? [s.center, ...items] : items} />;
    case 'dial': return <WatchDial dur={dur} {...num} />;
    case 'receipt': return <Receipt dur={dur} {...num} />;
    case 'windows': return s.kind === 'units' ? <CityWindows dur={dur} total={s.total} highlight={s.highlight} label={s.label} />
      : <CityWindows dur={dur} total={20} highlight={Math.round(s.value / 5)} label={`${fmt(s.value, s.decimals || 0)}% ${s.label}`} />;
    case 'slider': return <Slider dur={dur} title={s.title} left={s.left} right={s.right} />;
    case 'tickets': return <Tickets dur={dur} title={s.title} left={s.left} right={s.right} />;
    case 'pass': return <BoardingPass dur={dur} region={s.region || region} points={s.points} compare={s.compare} label={s.label} />;
    case 'postcard': return <Postcard dur={dur} region={s.region || region} label={s.label} place={(s.points || []).find((x: any) => x?.name)?.name} />;
    case 'chart': return <Skyline dur={dur} chart={s.chart} title={s.title} unit={s.unit} prefix={s.prefix} points={s.points} source={s.source} />;
    case 'sun': return <SunArc dur={dur} items={s.items} />;
    case 'glass': return <GlassScreen dur={dur} app={s.app} lines={s.lines} />;
    default: return null;
  }
};
