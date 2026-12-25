import a1 from './a1.jpg'; import a2 from './a2.jpg'; import a3 from './a3.jpg';
import b1 from './b1.jpg'; import b2 from './b2.jpg'; import b3 from './b3.jpg';
import c1 from './c1.jpg'; import c2 from './c2.jpg'; import c3 from './c3.jpg';
import './style.css';

const options = [
  { key: 'a', name: 'Nearest neighbour', shots: [a1, a2, a3], alts: ['Three coloured acrylic sheets pinned with your projects, beside a search box', 'The base sheet with every project, tool and milestone labelled', 'The same page on a phone'],
    text: ['Your projects, tools and milestones are pins in a working vector index. It uses HNSW, the same method you wrote for Montas-AI.', 'Type what you are hiring for and a black thread runs from pin to pin to the closest project. Scroll and the sheets lift off to show everything underneath.'],
    good: 'Proving the skill. It is also the fastest to read and the lightest to run', bad: 'More clever than moving. Someone outside tech sees a handsome object, not the idea in it',
    colours: ['#12b5ea', '#f9268f', '#ffe600', '#101114', '#ffffff'], face: 'Schibsted Grotesk' },
  { key: 'b', name: 'Marble run', shots: [b1, b2, b3], alts: ['A lacquered wooden marble run on a sunlit turquoise wall', 'A wooden spiral tower beside the text for Soren Code', 'The same page on a phone'],
    text: ['A lacquered wooden toy in the style of Channapatna, hung on a limewashed wall with palm shadows moving across it.', 'Each machine behaves like the project beside it. A wheel keeps true pairs and throws out look-alikes, a tower stops a marble on its third lap, and a peg board sorts by likeness.'],
    good: 'Explaining. People who do not write code still see what each project does', bad: 'The most work, because every new project needs its own machine. Some employers may read it as light',
    colours: ['#c2182a', '#f2a900', '#0f7a4b', '#1b4aa0', '#a1d9d6'], face: 'Baloo 2 with Mukta' },
  { key: 'c', name: 'First light', shots: [c1, c2, c3], alts: ['Buildings that line up to spell SOMESH, reflected in still water at dawn', 'The same buildings from above in daylight, scattered around a giant sundial', 'The same page on a phone'],
    text: ['Ten buildings on a flooded salt flat spell your name, but only from one spot. Scroll and they come apart into a town around a giant sundial, after Jantar Mantar, while the sun comes up.', 'Each letter is a piece of work: S for Soren Code, E for entity resolution.'],
    good: 'First impressions. It is the one people will send to somebody else', bad: 'The heaviest to run. Your name also has no L, so LegacyLens and Leash need their own place in the town',
    colours: ['#0d2a5c', '#e8954a', '#c9a27a', '#6fb4c4', '#e9edf2'], face: 'Archivo' }
];

export function mount(root) {
  root.classList.add('compare');
  const fig = (src, alt, cls, first) => `<img class="${cls}" src="${src}" alt="${alt}" ${cls === 'phone' ? 'width="780" height="1688"' : 'width="1600" height="1000"'} ${first ? '' : 'loading="lazy"'} decoding="async">`;
  root.innerHTML = `
    <header><h1>Three directions for your portfolio</h1><p>Each one is a live 3D preview with your real projects in it. Nothing is final. Pick one, or tell me what to change.</p></header>
    ${options.map((o, i) => `<section class="option is-${o.key}">
      <a class="main" href="#${o.key}" aria-label="Open the live preview of ${o.name}">${fig(o.shots[0], o.alts[0], 'wide', !i)}</a>
      <div class="about"><h2><span>${o.key.toUpperCase()}</span>${o.name}</h2>${o.text.map((t) => `<p>${t}</p>`).join('')}
        <dl><dt>Best at</dt><dd>${o.good}</dd><dt>Trade-off</dt><dd>${o.bad}</dd><dt>Colour and type</dt><dd class="look"><span class="chips" aria-hidden="true">${o.colours.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${o.face}</dd></dl>
        <a class="open" href="#${o.key}">Open live preview</a></div>
      <div class="more">${fig(o.shots[1], o.alts[1], 'wide')}${fig(o.shots[2], o.alts[2], 'phone')}</div>
    </section>`).join('')}
    <section class="end"><div><h2>What I would pick</h2>
        <p>C, with the search box from A built into it. Type “COBOL” and the camera flies to the building for LegacyLens.</p>
        <p>You get an opening people remember, and a recruiter with one minute still gets a direct answer.</p></div>
      <div><h2>What the research said</h2><ul>
        <li><b>One world carries the site.</b> <a href="https://www.igloo.inc/">Igloo</a>, <a href="https://tympanus.net/codrops/2026/11/26/houmahani-kane-portfolio/">Houmahani Kane</a> and <a href="https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/">Brice Deguigne</a> each build a single place instead of a page of effects.</li>
        <li><b>Details come from somewhere.</b> Kane drew on West African wax prints. Here it is Channapatna toys and Jantar Mantar.</li>
        <li><b>Bright and physical beats neon on black.</b> <a href="https://www.awwwards.com/annual-awards/hall-of-fame">Awwwards’ Site of the Year</a> sits on white. Your current site is black with neon.</li>
        <li><b>Speed is part of the design.</b> Deguigne cut the first load from 8.8 MB to about 3 MB before opening the site. Each preview here is about 0.25 MB, because everything is drawn in code.</li></ul></div></section>`;
  root.querySelectorAll('.end a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
  if (window.__capture) window.__ready = true;
  return () => { root.className = ''; root.replaceChildren(); };
}
