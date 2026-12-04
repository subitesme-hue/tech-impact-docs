// V2 research + script writer (runs on GitHub Actions; n8n Cloud runs are capped at 5 minutes).
// Usage: node scripts/write.mjs topic.json props.json
// Env: OPENROUTER_API_KEY, GH_TOKEN + GITHUB_REPOSITORY (past film titles are read from releases).
//
// Episode shape (2:30-3:30): podcast-style intro (what this episode covers) + 6 sections in a fixed order:
// tech in focus -> problem it solves -> challenges -> business opportunities -> how it's used today -> future impact.
import fs from 'node:fs';
import {execSync} from 'node:child_process';

const t = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3] || 'props.json';
const KEY = process.env.OPENROUTER_API_KEY;
if (!KEY) throw new Error('Add the OPENROUTER_API_KEY secret in GitHub (Settings -> Secrets and variables -> Actions).');
const cfg = {
  research_model: t.research_model || 'anthropic/claude-sonnet-5.5',
  script_model: t.script_model || 'anthropic/claude-sonnet-5.5',
  accounts: t.accounts || {facebook: 7748, linkedin: 9116, youtube: 7751, x: 7747},
};
try {
  t.recent_titles = JSON.parse(execSync(`gh api "repos/${process.env.GITHUB_REPOSITORY}/releases?per_page=100"`, {encoding: 'utf8'}))
    .map((r) => r.name).filter((n) => n && !n.startsWith('DIAG'));
} catch (e) { t.recent_titles = t.recent_titles || []; }
console.log(`topic: ${t.region} (sector hint ${t.sector}) | avoid ${t.recent_titles.length} past titles`);

const SECTIONS = ['The tech in focus', 'The problem it solves', 'The challenges', 'The business opportunity', 'How it is used today', 'What it means for the future'];

const chat = async (body) => {
  for (let a = 0; a < 3; a++) {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {method: 'POST',
      headers: {Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'X-Title': 'T&I Tech Impact Docs'}, body: JSON.stringify(body)});
    const txt = await r.text();
    if (r.ok) return JSON.parse(txt);
    console.log('OpenRouter', r.status, txt.slice(0, 300));
    await new Promise((x) => setTimeout(x, 15000));
  }
  throw new Error('OpenRouter failed 3 times');
};
const parseJson = (raw) => { try { raw = String(raw || ''); return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch (e) { return {}; } };
const reply = (d, label) => {
  const ch = d.choices?.[0] || {};
  const raw = String(ch.message?.content || '');
  console.log(`${label}: finish=${ch.finish_reason} chars=${raw.length} reasoning=${d.usage?.completion_tokens_details?.reasoning_tokens} cost=${d.usage?.cost}`);
  if (!raw && ch.finish_reason === 'length') throw new Error(`${label}: model spent the whole output budget on reasoning and wrote nothing.`);
  fs.mkdirSync('out/logs', {recursive: true}); fs.writeFileSync(`out/logs/${label.replace(/\W+/g, '-')}.txt`, raw);
  return {ch, raw, json: parseJson(raw)};
};

// ---------------------------------------------------------------- research
let res = null;
for (let run = 0; run < 3 && !res; run++) {
  const hint = run > 0 && t.alternates?.[run - 1] ? t.alternates[run - 1] : t.sector;
  const system = `You are the research desk of T&I News (tai.news): a tech journalist and analyst preparing a short documentary episode.
Find ONE technology that is TRENDING RIGHT NOW (major news, launches, funding, policy or deployments in the last 6 months) and is being applied in "${t.region}". It must have positive social impact and a clear business angle. Sector hint (use it only if a trending story fits): "${hint}".
Good examples of the kind of topic: AI agents in government services, humanoid or warehouse robots, satellite direct-to-phone internet, sovereign AI data centres, solid-state or sodium batteries, AI drug discovery, digital public infrastructure and instant payments, precision fermentation, drone delivery of medicine, quantum-safe security, smart grids, desalination tech, autonomous taxis. Do NOT default to these; find what is genuinely trending for ${t.region}.
Do not repeat any of these past episodes: ${JSON.stringify(t.recent_titles.slice(-60))}.
Rules: use the web results; prefer 2025-2026 sources (official data, company announcements, reputable tech/business media, research bodies). NEVER invent facts, numbers, names, dates or quotes. Copy numbers exactly. Politics/military/conflict are out of scope.
Return ONLY JSON:
{"found": boolean,
 "tech": string (the technology, plain words),
 "angle": string (the compelling question this episode answers, max 140 chars),
 "why_trending_now": string (what happened recently, with dates),
 "tech_in_focus": string (what it is and how it works, plain language),
 "problem_it_solves": string (who has the problem, how big),
 "challenges": [string] (2-4: cost, regulation, skills, trust, infrastructure...),
 "business_opportunities": [string] (2-4, concrete: who can earn, market sizes if sourced),
 "used_today": [{"who": string, "where": string, "what": string}] (2-4 real deployments, at least one in ${t.region}),
 "future_impact": string (credible outlook for society; label forecasts as forecasts),
 "places": [{"name": string, "lat": number, "lon": number}] (1-4 real coordinates),
 "facts": [{"text": string, "number": number|null, "unit": string|null, "source_name": string, "source_url": string, "year": string}] (10-16 items, at least 6 with numbers),
 "sources": [{"title": string, "url": string}] (4-8)}
English only.`;
  const d = await chat({model: cfg.research_model, plugins: [{id: 'web', max_results: 12}], response_format: {type: 'json_object'}, temperature: 0.3,
    max_tokens: 12000, reasoning: {effort: 'low'},
    messages: [{role: 'system', content: system}, {role: 'user', content: `Region: ${t.region}\nSector hint: ${hint}\nToday: ${t.date}`}]});
  const {ch, json: r} = reply(d, `research-${run + 1}`);
  const cited = (ch.message?.annotations || []).filter((a) => a.type === 'url_citation').map((a) => ({title: a.url_citation.title || a.url_citation.url, url: a.url_citation.url}));
  const facts = Array.isArray(r.facts) ? r.facts.filter((f) => f && f.text && f.source_url) : [];
  const seen = new Set();
  const uniq = [...(Array.isArray(r.sources) ? r.sources : []), ...cited].filter((s) => s && /^https?:\/\//.test(s.url || ''))
    .filter((s) => { const k = s.url.replace(/[#?].*$/, ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  const problems = [], soft = []; // soft = small issues the edit can absorb (voice.py spreads a missed cue evenly)
  if (!r.found) problems.push('no story found');
  if (facts.length < 8) problems.push(`only ${facts.length} sourced facts`);
  if (facts.filter((f) => typeof f.number === 'number').length < 4) problems.push('fewer than 4 facts with numbers');
  if (uniq.length < 3) problems.push('fewer than 3 sources');
  if (!(r.used_today || []).length || !(r.business_opportunities || []).length || !(r.challenges || []).length) problems.push('missing used_today / business / challenges');
  r.facts = facts; r.sources = uniq;
  console.log(`research [${hint}]:`, problems.length ? problems.join('; ') : `OK "${r.tech}" — ${r.angle}`);
  if (!problems.length) res = {research: r, sector: hint};
}
if (!res) throw new Error('No well-sourced trending story found after 3 tries.');
fs.writeFileSync('research.json', JSON.stringify(res, null, 2));

// ---------------------------------------------------------------- script (V3: animated documentary, cut on spoken words)
import {createRequire} from 'node:module';
// Every name the renderer can resolve: lucide-react exports icons AND their aliases (e.g. Building2) at the top level.
const LUCIDE = createRequire(import.meta.url)('lucide-react');
const iconOk = (n) => typeof n === 'string' && /^[A-Z]/.test(n) && !!LUCIDE[n] && n !== 'Icon' && n !== 'createLucideIcon';
const tok = (x) => String(x || '').toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9]/g, '')).filter(Boolean); // same as voice.py norm()
const words = (x) => String(x || '').split(/\s+/).filter(Boolean).length;
const cut = (x, n) => String(x || '').trim().slice(0, n);
// X hook: no links/emoji, max 35 characters, cut at a word boundary
const xHook = (x) => {
  const t = String(x || '').replace(/https?:\/\/\S+/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
  if (t.length <= 35) return t;
  return t.slice(0, 36).replace(/\s+\S*$/, '').replace(/[,;:\-–]+$/, '');
};
const KINDS = ['globe', 'route', 'flow', 'counter', 'compare', 'units', 'chart', 'steps', 'network', 'icons', 'timeline', 'kinetic', 'device', 'footage', 'agenda'];
const EXAMPLE = {kind: 'summary', title: 'In this episode', beats: [
  {narration: 'Ninety minutes by road. Six minutes by air. In one of the biggest crowds on Earth, Saudi Arabia has just licensed drones to carry medicine.',
    shots: [{kind: 'kinetic', text: 'Ninety minutes by road', emphasis: 'ninety'}, {kind: 'kinetic', text: 'Six minutes by air', emphasis: 'six', at: 'Six'},
      {kind: 'globe', focus: {lat: 21.4, lon: 39.9}, region: 'GCC', points: [{name: 'Mina', lat: 21.41, lon: 39.89}], label: 'Makkah, Saudi Arabia', at: 'In one'},
      {kind: 'footage', query: 'delivery drone flying over city', at: 'licensed'}]},
  {narration: 'Today: how medical drones work, the problem they solve, what holds them back, where the money is, who flies them now, and what comes next.', shots: [{kind: 'agenda'}]}]};
// Storytelling device for this episode (n8n rotates it daily) — same six sections, a different way of telling them.
const FORMATS = {
  explainer: 'THE EXPLAINER: a clear, curious guide walks the viewer through the idea step by step, like a great science explainer.',
  'one-story': 'ONE STORY: carry ONE real deployment, organisation or community from the research through all six sections (name it only as the research names it; never invent a person, quote or detail). Return to it at the start of every section so it becomes the thread of the film.',
  'follow-the-money': 'FOLLOW THE MONEY: tell it through costs, prices, investment and who pays whom. Each section opens with a money fact or question from the research, and the business opportunity section is the climax.',
  'then-now-next': 'THEN, NOW, NEXT: frame the film as a journey through time — how this problem was handled before, what changes now, and what the next decade could look like (forecasts said as forecasts). Use a timeline shot early.',
  'myth-vs-reality': 'MYTH VS REALITY: each section opens with a common assumption people have about this technology or region, then the research shows what is really happening. Fair and precise, never mocking.',
};
// STORY engine (looks 13-15, Block 2 from Dec 2026): no agenda, no fixed chapter list; each version has its own story shape.
// The six things every episode covers stay (the tech, the problem, the hurdles, the money, who uses it now, the future),
// but they are woven into the version's own chapters in whatever order serves the story.
const STORY = {
  13: {key: 'case-file', open: 'The case', device: `THE INVESTIGATION: tell it like an investigative documentary. The cold open states the case: one hard, surprising fact from the research and the puzzle it raises (here the cold open may end on one sharp question). Then the chapters are clues the narrator uncovers, each one moving the case forward with evidence (names, places, numbers from the research). The last chapter delivers the verdict: what the evidence says about the business opportunity and the future. Tone: calm, precise, a little suspense, never sensational.`,
    chapters: `exactly 4 chapters titled "Clue one: <4-7 words>", "Clue two: <4-7 words>", "Clue three: <4-7 words>", "The verdict: <3-6 words>"`,
    check: (ts) => (ts.length === 4 && /^clue one:/i.test(ts[0]) && /^clue two:/i.test(ts[1]) && /^clue three:/i.test(ts[2]) && /^the verdict:/i.test(ts[3]) ? '' : 'chapter titles must be "Clue one: ...", "Clue two: ...", "Clue three: ...", "The verdict: ..."')},
  14: {key: 'day-in-2030', open: '', device: `A DAY IN THE FUTURE: open in a near-future year (pick one between 2030 and 2035 that the research's targets or forecasts point to) and show, as a clearly framed scenario, what an ordinary day could look like for the people this technology serves IF today's plans and forecasts hold (say it as a forecast: "if the plan holds", "on current targets"; never invent a named person, quote or result). Then rewind to today: what exists now, how it works, the problem it solves and who uses it. Then walk forward year by year through the hurdles and the money. Close back in the future year. Tone: warm, human, optimistic but honest about the conditions.`,
    chapters: `exactly 4 chapters: the first titled "Today: <3-6 words>", the middle two titled with a year between now and the future year or "Today:" (e.g. "2027: <3-6 words>"), and the last titled "<the future year>: <3-6 words>"`,
    check: (ts) => (ts.length === 4 && /^today:/i.test(ts[0]) && /^20[3-9]\d:/.test(ts[3]) && ts.slice(1, 3).every((x) => /^(today|20\d\d):/i.test(x)) ? '' : 'chapter titles must be "Today: ...", then two year or "Today:" titles, then "<future year>: ..."')},
  15: {key: 'numbers-game', open: 'The count', device: `THE NUMBERS GAME: the whole story is told through five numbers from the research. The cold open hits the single most striking one. Each chapter is built around ONE number: it opens on that number (the chapter's first shot is a counter showing it), says plainly what it means, and uses it to explain one part of the story (how the tech works, the problem, the hurdle, the money, who uses it now, the future). Tone: fast, punchy, clear, like a sharp data journalist. Never a number that is not in the research.`,
    chapters: `exactly 5 chapters, each titled "<the number as written, max 10 characters, e.g. 54% or $16B or 2.57B>: <3-6 words>"; each chapter's first shot is a counter of that number`,
    check: (ts, numOk) => (ts.length === 5 && ts.every((x) => { const m = String(x).match(/^([^:]{1,10}):\s*\S/); if (!m) return false; const n = Number(String(m[1]).replace(/[^0-9.]/g, '')); return isFinite(n) && n > 0 && numOk(n); })
      ? '' : 'need 5 chapters titled "<number from the research>: <3-6 words>" (number max 10 characters)')},
};
const story = STORY[Number(t.look)];
if (story) console.log('story engine:', story.key);
const fmtKey = story ? story.key : FORMATS[t.format] ? t.format : 'explainer';
console.log('format:', fmtKey, '| look:', t.look);
const STORY_STRUCT = story ? `STRUCTURE: "segments": a cold open, then the chapters.
0) the cold open, {"kind":"summary","title":"${story.open || '<the future year, e.g. 2031>'}","beats":[1-2 beats]}, about 20-25 seconds, 50-70 words, 3-5 shots. Its first sentence is 3-8 words and must stop the scroll on its own (a startling number, a stark contrast or a human moment). Never open with "In", "Today", "Imagine", "Have you ever" or "What if".
1..) ${story.chapters}. Each chapter {"kind":"chapter","title":T,"beats":[2-4 beats]}.` : '';
let final = null, prevProblems = [], prevDraft = null, best = null;
for (let run = 0; run < 3 && !final; run++) {
  const system = `You are an independent documentary maker with the instincts of a top executive producer, a techpreneur and a tech journalist. You make "T&I Tech Impact": 2:30-3:30 minute animated documentary episodes (the feel of a Nat Geo / Vox explainer) about one trending technology. The goal: educate and entertain founders, executives and curious viewers so they subscribe and visit tai.news.

STORYTELLING DEVICE FOR THIS EPISODE: ${story ? story.device : FORMATS[fmtKey]}

HOW THESE FILMS WORK (follow exactly):
- The narration is the spine. The picture changes on the words: a new shot every 7-12 spoken words (about every 2.5-4 seconds). Every shot must literally show what is being said at that moment.
- Shots are animated diagrams in one consistent style, with real footage only as an occasional accent. Hard cuts only.
- Storytelling: ${story ? 'follow this episode\'s device above; across the film cover what the tech is, the problem it solves, the hurdles, the business opportunity, who uses it now and what comes next, in the order the story needs.' : 'start with tension, then explain, then complicate (challenges), then reward (opportunity), then proof (who uses it now), then meaning (future).'} Every sentence earns its place. Concrete names, places, numbers. Confident, warm presenter voice. Short sentences. No filler. No hype words (delve, tapestry, testament, landscape, realm, unlock, harness, leverage, revolutionize, game-changer, seamless, cutting-edge, synergy, imagine a world).

TRUTH: use ONLY the research. Every number, name, date must come from it. Forecasts said as forecasts.

${story ? STORY_STRUCT : `STRUCTURE — "segments": exactly 7, in order:
0) the intro, {"kind":"summary","title":"In this episode","beats":[B1,B2]}, about 30 seconds, 72-88 words: B1 = the COLD OPEN (2-3 sentences, 3-4 shots). Its first sentence is 3-8 words and must stop the scroll on its own: a startling number, a stark contrast or a human moment, said like a documentary narrator (e.g. "Ninety minutes by road. Six minutes by air." / "One phone call can save a harvest."). Never open with "In", "Today", "Imagine", "Have you ever", "What if" or a question. Then name the place and the stakes; B2 = the presenter names the six parts in ONE brisk sentence of 18-30 words, with the parts in order and nothing else (no "stay with us", no restating the topic), e.g. "We cover how it works, the problem, the hurdles, the money, who uses it now, and what comes next." (one shot: {"kind":"agenda"}; the screen cuts on each part as it is named).
1..6) {"kind":"chapter","title":T,"beats":[2-3 beats]} with titles: ${SECTIONS.join(' | ')} (you may sharpen wording, keep meaning and order).`}
- beat = {"narration": 1-2 sentences, 12-34 words, "shots": [...]}. Number of shots in a beat = about one per 9 words (so 2-4). Every shot after the first has "at": the exact first 1-2 words of the narration where that shot starts (copied from the narration).
- Total narration (all beats + outro): 440-520 words.
- "outro": {"narration": 14-24 words ending exactly "For more stories of technology with real impact, visit T and I News.", "line": closing thought, max 70 chars}.

SHOT KINDS (I = an icon name from the Lucide icon set, PascalCase, e.g. Drone, Hospital, Pill, Truck, Factory, Building2, Users, Smartphone, Laptop, Server, Cpu, Bot, BrainCircuit, Satellite, Wifi, Sun, Wind, Battery, Leaf, Wheat, Droplets, Banknote, Coins, TrendingUp, ShieldCheck, Lock, Scale, FileText, Clock, Thermometer, Activity, HeartPulse, Syringe, FlaskConical, GraduationCap, School, Car, Bus, Ship, Plane, Package, Warehouse, Store, ShoppingCart, Handshake, Briefcase, Globe, MapPin, Rocket, Lightbulb, Zap, Recycle, Radar, Gauge, Hourglass, Construction, Cable, Network, Fingerprint, QrCode):
- {"kind":"globe","focus":{"lat","lon"},"region"?:region name,"points"?:[1-4 {"name","lat","lon"}],"arcs"?:[[0,1]],"label"?:max 40}   where in the world
- {"kind":"route","points":[2-4 {"name","lat","lon"}],"mover":I,"compare"?:[2 {"label":max 12,"value":max 8}],"label"?:max 34}   movement from A to B on a map
- {"kind":"flow","nodes":[2-4 {"icon":I,"label":max 22}],"mover":I,"label"?:max 34}   how it works, step to step
- {"kind":"counter","value":number,"from"?:number,"prefix"?:"$","suffix"?:"%"|"+"|" kg"|"B"|"M"...,"decimals"?:0-1,"label":max 52,"icon"?:I,"source"?:"Org, year"}   one big number
- {"kind":"compare","title"?:max 40,"left":{"icon":I,"label":max 26,"value":max 8},"right":{"icon":I,"label":max 26,"value":max 8}}   before/after, A vs B
- {"kind":"units","total":10|20|50|100,"highlight":number,"icon":I,"label":max 52}   ONLY for a share the research states (a percentage or "1 in 5"); never for plain counts
- {"kind":"chart","chart":"line"|"bar","title":max 40,"prefix"?:"$","unit"?:"B"|"%"|"M"|...,"points":[2-6 {"label":max 14,"value":number}],"source"?:"Org, year"}   trends over time
- {"kind":"steps","items":[3-4 {"icon":I,"label":max 22}]}   a process or rollout
- {"kind":"network","center":{"icon":I,"label":max 26},"nodes":[3-6 {"icon":I,"label":max 20}]}   ecosystem, who benefits
- {"kind":"icons","title"?:max 30,"items":[2-4 {"icon":I,"label":max 22}]}   a short list (challenges, features)
- {"kind":"timeline","items":[3-5 {"year","text":max 40}]}   history
- {"kind":"kinetic","text":max 7 words,"emphasis"?:1 word}   a punchline said on screen (max 3 per episode)
- {"kind":"device","device":"phone"|"laptop","app":max 24,"lines":[2-3 x max 48]}   an EXAMPLE of the screen a user sees (max 2 per episode)
- {"kind":"footage","query":3-6 concrete filmable words that NAME THE COUNTRY or city where the scene is (e.g. "Kenyan farmer phone maize field", "Dubai metro station crowd"),"label":the place shown, max 26}   real stock footage accent (max 4 per episode; it is only used if the clip is really from that place)
${story ? '' : '- {"kind":"agenda"}   only in the intro\n'}Variety rules: never the same kind twice in a row; any kind at most 5 times (kinetic 3, device 2, footage 4, globe 3, route 2); use at least 9 different kinds. Numbers in counter/compare/units/chart must come from the facts.

${story ? 'No agenda, no list of what is coming, no "in this episode": the cold open drops the viewer straight into the story.' : 'EXAMPLE of the intro written correctly (different topic, do not copy): ' + JSON.stringify(EXAMPLE)}

THUMBNAIL "thumb": {"kicker":"<Country or region> · <the tech>", "headline": 5-9 words with a real number or outcome, "highlight": 1-3 words copied from the headline, "query": a striking literal photo query that names the country (e.g. "Kenyan farmer holding phone in field"), "focus": {"lat","lon"} of the main place}
"title": 3-6 words.
SOCIAL "post": "youtube_title" (max 90, truthful curiosity + keyword), "youtube_description" (2 short paragraphs, max 700 chars), "youtube_tags" (8-15), "linkedin" (120-200 words: insight-led opening, 3 takeaways incl. the business opportunity, a question, then the exact line "Subscribe to https://tai.news for more coverage and stories" and 3-5 hashtags), "x" (a hook of AT MOST 35 characters including spaces, no emojis, no links, no hashtags, must be true to the research).
Return ONLY JSON {"title","thumb","segments","outro","post"}. English only.`;
  let user = `Region: ${t.region}\nResearch (the only facts you may use):\n${JSON.stringify(res.research)}`;
  if (prevDraft) user += `\n\nYOUR PREVIOUS DRAFT:\n${JSON.stringify(prevDraft)}\n\nIt was rejected for: ${prevProblems.join('; ')}.\nReturn the full corrected JSON. Change only what is needed to fix these problems; keep everything else.`;
  const d = await chat({model: cfg.script_model, response_format: {type: 'json_object'}, temperature: 0.7, max_tokens: 32000, reasoning: {effort: 'low'},
    messages: [{role: 'system', content: system}, {role: 'user', content: user}]});
  const {json: s} = reply(d, `script-${run + 1}`);

  const problems = [], soft = []; // soft = small issues the edit can absorb (voice.py spreads a missed cue evenly)
  const segs = Array.isArray(s.segments) ? s.segments : [];
  if (!story && segs.length !== 7) problems.push(`need 7 segments (intro + 6 sections), got ${segs.length}`);
  if (segs[0] && segs[0].kind !== 'summary') problems.push('segments[0] must be the intro (kind summary)');
  const beats = segs.flatMap((g) => (Array.isArray(g.beats) ? g.beats : []));
  const introWords = (segs[0]?.beats || []).reduce((a, b) => a + words(b.narration), 0);
  const total = beats.reduce((a, b) => a + words(b.narration), 0) + words(s.outro?.narration);
  if (story) { if (introWords < 38 || introWords > 85) problems.push(`cold open is ${introWords} words (need 50-70)`); else if (introWords < 46 || introWords > 75) soft.push(`cold open is ${introWords} words (need 50-70)`); }
  else if (introWords < 55 || introWords > 105) problems.push(`intro is ${introWords} words (need 72-88)`); else if (introWords < 68 || introWords > 94) soft.push(`intro is ${introWords} words (need 72-88)`);
  if (total < 410 || total > 550) problems.push(`total narration is ${total} words (need 440-520)`);
  const researchText = JSON.stringify(res.research).replace(/,/g, '');
  const numOk = (v) => { const n = Number(v); if (!isFinite(n)) return false; return [String(n), n.toFixed(1), String(Math.round(n)), String(n * 1000), String(n / 1000)].some((f) => researchText.includes(f)); };
  const count = {};
  let prev = '', nShots = 0;
  const icons = [];
  beats.forEach((b, bi) => {
    const shots = Array.isArray(b.shots) ? b.shots : [];
    if (!shots.length) { problems.push(`beat ${bi + 1}: no shots`); return; }
    const w = words(b.narration);
    if (w < 6 || w > 70) problems.push(`beat ${bi + 1}: narration ${w} words`); else if (w > 50) soft.push(`beat ${bi + 1}: narration ${w} words`);
    if (shots[0].kind === 'agenda' && (w < 14 || w > 36)) soft.push(`agenda line is ${w} words (need 18-30, one brisk sentence)`);
    if (shots[0].kind !== 'agenda') {
      // no single picture may sit under more than ~14 spoken words (about 5 seconds)
      const nt = tok(b.narration);
      const pos = [0, ...shots.slice(1).map((x) => { const c = tok(x.at)[0]; const i = c ? nt.indexOf(c) : -1; return i; })].filter((i) => i >= 0).sort((x, y) => x - y);
      pos.push(nt.length);
      const longest = Math.max(...pos.slice(1).map((x, i) => x - pos[i]));
      const shortest = Math.min(...pos.slice(1).map((x, i) => x - pos[i]));
      if (shortest < 3) soft.push(`beat ${bi + 1}: two cuts only ${shortest} words apart (min 3, the second picture would be dropped)`);
      if (longest > 14) soft.push(`beat ${bi + 1}: one shot runs ${longest} words`);
    }
    if (shots[0].kind !== 'agenda' && w / shots.length > 13) soft.push(`beat ${bi + 1}: ${w} words but only ${shots.length} shots (need a new shot every 7-12 words)`);
    shots.forEach((sh, si) => {
      nShots++;
      if (!KINDS.includes(sh.kind)) { problems.push(`beat ${bi + 1} shot ${si + 1}: unknown kind "${sh.kind}"`); return; }
      count[sh.kind] = (count[sh.kind] || 0) + 1;
      if (sh.kind === prev) soft.push(`beat ${bi + 1} shot ${si + 1}: same kind twice in a row (${sh.kind})`);
      prev = sh.kind;
      if (si > 0) {
        const cue = tok(sh.at)[0];
        if (!cue || !tok(b.narration).includes(cue)) soft.push(`beat ${bi + 1} shot ${si + 1}: "at" cue "${sh.at}" is not a word in the narration`);
      }
      const collect = (x) => { if (x && x.icon !== undefined) icons.push(x.icon); };
      ['nodes', 'items'].forEach((k) => (sh[k] || []).forEach(collect));
      collect(sh.center); collect(sh.left); collect(sh.right);
      if (sh.mover) icons.push(sh.mover);
      if (sh.kind === 'counter' && !numOk(sh.value)) problems.push(`counter ${sh.value} not in research`);
      if (sh.kind === 'chart') (sh.points || []).forEach((p) => { if (!numOk(p.value)) problems.push(`chart value ${p.value} not in research`); });
      if (sh.kind === 'units') {
        // a unit chart says "X in Y": only allowed when the research states that share (e.g. 22%, "1 in 5"), never for plain counts
        const h = Number(sh.highlight), tot = Number(sh.total), pct = Math.round((h / tot) * 100);
        const share = [`${pct}%`, `${pct} %`, `${pct} per cent`, `${pct} percent`, `${h} in ${tot}`, `${h} of ${tot}`, `${h} out of ${tot}`];
        if (!(isFinite(h) && isFinite(tot))) problems.push('units needs total and highlight');
        else if (!share.some((x) => researchText.toLowerCase().includes(x))) problems.push(`units "${h} in ${tot}" is not a share stated in the research (use units only for real percentages/ratios; use counter or compare for counts)`);
      }
      if ((sh.kind === 'globe' && !(sh.focus && isFinite(sh.focus.lat))) || (sh.kind === 'route' && !(sh.points || []).every((p) => isFinite(p.lat) && isFinite(p.lon)))) problems.push(`${sh.kind}: needs real lat/lon`);
      if (sh.kind === 'footage' && String(sh.query || '').split(/\s+/).length < 3) problems.push('footage query needs 3+ concrete words');
    });
  });
  const bad = icons.filter((n) => !iconOk(n));
  if (bad.length) soft.push(`unknown icon names: ${[...new Set(bad)].slice(0, 8).join(', ')} (use Lucide PascalCase names)`);
  const caps = {kinetic: 3, device: 2, footage: 4, agenda: 1, globe: 3, route: 2};
  Object.entries(count).forEach(([k, n]) => { if (n > (caps[k] || 5)) soft.push(`${k} used ${n} times (max ${caps[k] || 5})`); });
  if (Object.keys(count).length < 7) problems.push(`only ${Object.keys(count).length} different shot kinds (need 9+)`); else if (Object.keys(count).length < 9) soft.push(`only ${Object.keys(count).length} different shot kinds (need 9+)`);
  if (!story && !count.agenda) problems.push('intro needs an agenda shot');
  if (story) {
    if (count.agenda) problems.push('no agenda shot in this format: the cold open goes straight into the story');
    if (segs.slice(1).some((g) => g.kind !== 'chapter')) problems.push('every segment after the cold open must be kind "chapter"');
    const why = story.check(segs.slice(1).map((g) => String(g.title || '')), numOk);
    if (why) problems.push(why);
    if (story.key === 'numbers-game') segs.slice(1).forEach((g, k) => { if (g.beats?.[0]?.shots?.[0]?.kind !== 'counter') soft.push(`chapter ${k + 1}: first shot should be a counter of its number`); });
  }
  if (!s.thumb || words(s.thumb.headline) < 4) problems.push('thumbnail headline missing');
  if (String(s.post?.x || '').trim().length > 35) soft.push(`x hook is ${String(s.post?.x || '').trim().length} characters (max 35)`);
  const banned = /\b(delve|tapestry|testament|realm|unlock|harness|leverage|revolutioni[sz]e|game-changer|seamless|cutting-edge|synergy|ever-evolving)\b/i;
  beats.forEach((b, i) => { if (banned.test(b.narration)) problems.push(`beat ${i + 1}: banned word`); });

  const p = s.post || {};
  const srcLines = (res.research.sources || []).slice(0, 6).map((x) => `- ${x.title}: ${x.url}`).join('\n');
  const ytDesc = `${cut(p.youtube_description, 900)}\n\nSources:\n${srcLines}\n\nStock footage: Pexels and Pixabay contributors.\nSubscribe to https://tai.news for more coverage and stories\n\n#TechImpact #TandINews`;
  const props = {
    id: t.tag, date: t.date, look: t.look, format: fmtKey, voice: t.voice, region: t.region, sector: res.sector, tech: cut(res.research.tech, 60),
    title: cut(s.title, 70), thumb: s.thumb || {}, segments: segs,
    outro: s.outro || {narration: 'For more stories of technology with real impact, visit T and I News.'},
    sources: res.research.sources || [],
    post: {
      post_at: t.post_at,
      main: {
        account_ids: [cfg.accounts.facebook, cfg.accounts.linkedin, cfg.accounts.youtube],
        content: cut(p.linkedin, 2000), // Facebook gets the full LinkedIn-style caption (user's choice)
        platform_content: {
          facebook: {content: cut(p.linkedin, 2900)},
          linkedin: {content: cut(p.linkedin, 2900)},
          youtube: {content: ytDesc.slice(0, 4900), settings: {title: cut(p.youtube_title || s.title, 95), privacyStatus: 'public',
            tags: (p.youtube_tags || []).slice(0, 15).map((x) => cut(x, 30)), categoryId: '28', madeForKids: false,
            // Altered content OFF (user, 5 Dec 2026): none of YouTube's 4 conditions apply (no real person faked, no real event or place altered,
            // no realistic scene that didn't happen, no AI music as the focus); an AI narrator voice alone doesn't need it. Playlist: PE ignores it.
            containsSyntheticMedia: false, playlistIds: [t.playlist_id || 'PLOVYae26KBlE']}},
        },
      },
      x: {account_ids: [cfg.accounts.x], content: xHook(p.x),
        reply_prefix: 'Watch the full episode:'},
    },
  };
  const fixIcon = (x) => { if (x && x.icon !== undefined && !iconOk(x.icon)) x.icon = 'Circle'; };
  segs.forEach((g) => (g.beats || []).forEach((b) => (b.shots || []).forEach((sh) => {
    ['nodes', 'items'].forEach((k) => (sh[k] || []).forEach(fixIcon)); fixIcon(sh.center); fixIcon(sh.left); fixIcon(sh.right);
    if (sh.mover && !iconOk(sh.mover)) sh.mover = 'Circle';
  })));
  if (soft.length) console.log(`draft ${run + 1} small issues (accepted): ${soft.join('; ')}`);
  console.log(`draft ${run + 1}: ${total} words, intro ${introWords}, ${nShots} shots, ${Object.keys(count).length} kinds`, problems.length ? 'REJECTED: ' + problems.join('; ') : 'OK');
  if (!problems.length) final = props; else { prevProblems = [...problems, ...soft]; prevDraft = s; }
}
if (!final) throw new Error('Script rejected after 3 drafts: ' + prevProblems.join('; '));
fs.writeFileSync(OUT, JSON.stringify(final, null, 2));
console.log('wrote', OUT, '-', final.title);
