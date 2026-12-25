// The whole page as plain HTML. It is rendered into index.html when the site is built, so it reads fine before any script runs.
import { person, hero, projects, more, town, skills, experience, marks, contact, hours, numeral } from './content.js';

const out = (href, text, cls = '') => `<a${cls && ` class="${cls}"`} href="${href}" target="_blank" rel="noopener">${text}</a>`;
const whole = /^\[[^\]]+\]$/, seen = (t) => t.replace(/\[(.+?)\]/g, '<span class="seen">$1</span>'), line = (t) => (whole.test(t) ? `<p class="line seen">${t.slice(1, -1)}</p>` : `<p class="line">${seen(t)}</p>`);
const note = (q) => (whole.test(q.note) ? `<p class="note seen">` : `<p class="note">`) + `<span class="sign" aria-hidden="true">${q.sign}</span><span>${whole.test(q.note) ? q.note.slice(1, -1) : seen(q.note)}</span></p>`;
// Names joined by a hyphen stay on one line, and so does a short Egyptian numeral with the word before it
const whole_ = (t) => `<span class="whole">${t}</span>`, joined = (t) => t.replace(/[^\s,]+-[^\s,]+/g, whole_);
const fact = ([figure, label, signs]) => { const s = signs && numeral(+figure.replace(/\D/g, '')); const sign = s && `<span class="sign" aria-hidden="true" title="${figure} in Egyptian numerals">${s}</span>`; return `<div><dt>${figure}</dt><dd>${!s ? label : [...s].length < 4 ? label.replace(/\S+$/, (word) => whole_(`${word} ${sign}`)) : `${label} ${sign}`}</dd></div>`; };
const stop = (id, cls, inner) => `<section id="${id}" class="stop ${cls}"><div class="pane"><div class="words">${inner}</div></div></section>`;

export const page = () => `
<button class="enter" type="button"><span class="ask"><span class="mouse">Click</span><span class="touch">Tap</span> to Enter the World</span><span class="soon">One moment</span></button>
<a class="skip" href="#projects">Skip to all projects</a>
<header>
  <a class="me" href="#top"><span class="ring sign" aria-hidden="true">${[...person.signs].map((s) => `<i>${s}</i>`).join('')}</span><span>${person.name}</span></a>
  <nav aria-label="Main"><a href="#projects">Projects</a><a href="#skills">Skills</a><a href="#contact">Contact</a><span class="tools"><button class="still" type="button" aria-pressed="false" aria-label="Pause motion" title="Pause motion" hidden><svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.4c1-1.2 2-1.2 3 0s2 1.2 3 0 2-1.2 3 0 2 1.2 3 0M2 8c1-1.2 2-1.2 3 0s2 1.2 3 0 2-1.2 3 0 2 1.2 3 0M2 11.6c1-1.2 2-1.2 3 0s2 1.2 3 0 2-1.2 3 0 2 1.2 3 0"/><path class="off" d="M3.4 13.8L12.6 2.2"/></svg></button><button class="sound off" type="button" aria-label="Play music" title="Play music" hidden><svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1.9 6.1h2.3l3.5-3v9.8l-3.5-3H1.9z"/><path class="yes" d="M10.3 5.9a3 3 0 0 1 0 4.2M12.3 3.9a5.8 5.8 0 0 1 0 8.2"/><path class="no" d="M10.6 6.2l3.6 3.6M14.2 6.2l-3.6 3.6"/></svg></button></span></nav>
</header>
<main>
${stop('top', 'hero', `<h1 tabindex="-1">${hero.title.map((t) => `<span>${t}</span>`).join(' ')}</h1>${line(hero.text)}`)}
${projects.map((p) => stop(p.id, p.side || '', `<h2 tabindex="-1">${joined(p.name)}</h2><p class="where">${p.where}</p><p class="line">${p.line}</p><dl class="facts">${p.facts.map(fact).join('')}</dl>${p.href ? `<p class="go">${out(p.href, 'View the code')}</p>` : ''}${note(p)}`)).join('\n')}
${stop('projects', 'town', `<h2 tabindex="-1">${town.title}</h2>${line(town.text)}<p class="six">${projects.map((p) => `<a href="#${p.id}" data-temple="${p.id}">${p.name}</a>`).join('')}</p><ul class="more">${more.map((m) => `<li data-temple="${m.id}"><h3>${out(m.href, m.name)}</h3><p>${m.line}</p><p class="small">${m.note}</p></li>`).join('')}</ul>`)}
${stop('skills', 'sky', `<h2 tabindex="-1">${skills.title}</h2><dl class="groups">${skills.groups.map(([g, l]) => `<div><dt>${g}</dt><dd>${l.map((n, i) => whole_(n + (i < l.length - 1 ? ',' : ''))).join(' ')}</dd></div>`).join('')}</dl>`)}
${stop('experience', '', `<h2 tabindex="-1">${experience.title}</h2><ul class="rows">${experience.rows.map(([when, what, who]) => `<li><span class="when">${when}</span><span><b>${what}</b><span class="small">${who}</span></span></li>`).join('')}</ul>${note(experience)}`)}
${stop('results', 'marks', `<h2 tabindex="-1">${marks.title}</h2>${line(marks.text)}<ul class="floods">${marks.rows.map(([a, b, href]) => `<li><b>${href ? out(href, a) : a}</b><span class="small">${b}</span></li>`).join('')}</ul>${note(marks)}`)}
${stop('contact', 'last', `<h2 tabindex="-1">${contact.title}</h2><p class="mail"><a href="mailto:${person.email}">${person.email}</a></p><p class="links">${person.links.map(([n, h]) => out(h, n)).join('')}</p>${note(contact)}`)}
</main>
<nav class="hours" aria-label="Stops through the night">${hours.map(([id, n]) => `<a href="#${id}"><span>${n}</span></a>`).join('')}</nav>`;
