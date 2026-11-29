const app = document.querySelector('#app');
const storageKey = 'klasmonster-v2';
const studentNav = [
  ['leerling', 'Dashboard'],
  ['opdrachten', 'Leesopdrachten'],
  ['monster', 'Mijn monstertje'],
  ['voortgang', 'Mijn voortgang']
];

// Alle schermen in de volgorde van het prototype.
const screens = [
  ['Start', 'start', 'Kies je account'],
  ['Leerling', 'leerling', 'Dashboard'],
  ['Leerling', 'monster', 'Mijn monstertje'],
  ['Leerling', 'opdrachten', 'Leesopdrachten'],
  ['Leerling', 'lezen/schat', 'Leesopdracht · Lezen'],
  ['Leerling', 'vragen/schat/1', 'Leesopdracht · Vraag 1'],
  ['Leerling', 'vragen/schat/2', 'Leesopdracht · Vraag 2'],
  ['Leerling', 'vragen/schat/3', 'Leesopdracht · Vraag 3'],
  ['Leerling', 'antwoorden/schat', 'Leesopdracht · Antwoorden'],
  ['Leerling', 'oefenen/schat/1', 'Extra oefenen · 1'],
  ['Leerling', 'oefenen/schat/2', 'Extra oefenen · 2'],
  ['Leerling', 'oefenen/schat/3', 'Extra oefenen · 3'],
  ['Leerling', 'overzicht/schat', 'Leesopdracht · Overzicht'],
  ['Leerling', 'voortgang', 'Mijn voortgang'],
  ['Leerkracht', 'leerkracht', 'Dashboard'],
  ['Leerkracht', 'leerlingen', 'Alle leerlingen'],
  ['Leerkracht', 'resultaten/emma', 'Resultaten van Emma'],
  ['Leerkracht', 'nieuw', 'Nieuwe leesopdracht'],
  ['Leerkracht', 'sjablonen', 'Opdrachtensjablonen'],
  ['Leerkracht', 'nieuw/begrijpend-lezen', 'Nieuwe leesopdracht · Begrijpend lezen'],
  ['Leerkracht', 'nieuw/woordenschat', 'Nieuwe leesopdracht · Woordenschat'],
  ['Leerkracht', 'klasinstellingen', 'Klasinstellingen'],
  ['Ouder', 'ouder', 'Dashboard']
];

const state = { results: [], custom: [], drafts: {}, concepts: {}, className: '4B', schoolYear: '2026–2027' };
try {
  Object.assign(state, JSON.parse(localStorage.getItem(storageKey)) || {});
} catch {
  // De demo blijft bruikbaar als de browser opslag blokkeert.
}

let notice = '';

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // De huidige sessie behoudt de wijzigingen.
  }
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

const allAssignments = () => [...leesopdrachten, ...state.custom];
const currentHash = () => location.hash.slice(1) || 'start';

function currentRoute() {
  const [screen, id, step] = currentHash().split('/');
  return { screen, id, step, assignment: allAssignments().find(item => item.id === id) };
}

function progress(value, label, max = 100) {
  return `<progress value="${value}" max="${max}" aria-label="${label}"></progress>`;
}

function questionCount(assignment) {
  const count = assignment.questions.length;
  return `${count} ${count === 1 ? 'vraag' : 'vragen'}`;
}

function meta(assignment) {
  const deadline = assignment.deadline
    ? ` · Tegen ${assignment.deadline.split('-').reverse().join('/')}` : '';
  return `Begrijpend lezen · ${questionCount(assignment)}${deadline}`;
}

/* Paginakader */

function page(home, nav, content, { width = '', user = '' } = {}) {
  return `<header class="site-header"><div class="site-header-inner ${user ? 'has-user' : ''}">
      <a class="logo" href="#${home}">Klasmonster</a>
      ${nav}
      ${user ? `<span class="user">${user}</span>` : ''}
    </div></header>
    <div class="page ${width}">${content}</div>`;
}

function menu(items, current) {
  return `<nav class="site-nav" aria-label="Hoofdmenu">${items.map(([key, label]) =>
    `<a href="#${key}" ${key === current ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}

const studentPage = (current, content) => page('leerling', menu(studentNav, current), content, { user: 'Milan' });

function exercisePage(active, content, width = 'narrow') {
  const steps = `<ol class="steps" aria-label="Stappen van de leesopdracht">${['Lezen', 'Vragen', 'Antwoorden'].map((label, index) =>
    `<li ${index === active ? 'aria-current="step"' : ''}>${index + 1}. ${label}</li>`).join('')}</ol>`;
  return page('leerling', steps, content, { width });
}

function teacherPage(current, label, content) {
  const items = [['leerkracht', 'Dashboard']];
  if (current !== 'leerkracht') items.push([current, label]);
  return page('leerkracht', menu(items, current), content);
}

const backToDashboard = '<a class="button" href="#leerkracht"><span aria-hidden="true">←</span> Terug naar dashboard</a>';

/* Leerling */

function progressStats() {
  const count = 12 + state.results.length;
  const total = state.results.reduce((sum, result) => sum + result.percent, 12 * 80);
  return `<dl class="stats">
    <div><dt>Opdrachten gemaakt</dt><dd>${count}</dd></div>
    <div><dt>Gemiddelde score</dt><dd>${Math.round(total / count)}%</dd></div>
  </dl>`;
}

function monsterStats() {
  const points = state.results.reduce((sum, result) => sum + result.percent, 200);
  const level = 3 + Math.floor(points / 250);
  return { level, points: points % 250, left: `Nog ${250 - points % 250} punten tot level ${level + 1}` };
}

const monsterImage = `<svg class="monster" viewBox="0 0 120 110" role="img" aria-label="Paars monstertje met twee oortjes">
  <ellipse cx="60" cy="104" rx="34" ry="5" fill="#d9cdf7"/>
  <path fill="#a78bfa" d="M22 30 L30 6 L46 24 Q60 18 74 24 L90 6 L98 30 Q108 46 104 66 Q98 98 60 100 Q22 98 16 66 Q12 46 22 30 Z"/>
  <circle cx="45" cy="56" r="11" fill="#fff"/><circle cx="75" cy="56" r="11" fill="#fff"/>
  <circle cx="47" cy="58" r="5" fill="#2a1f4a"/><circle cx="73" cy="58" r="5" fill="#2a1f4a"/>
  <path d="M50 76 Q60 84 70 76" fill="none" stroke="#2a1f4a" stroke-width="3" stroke-linecap="round"/>
</svg>`;

const storyImage = `<div class="story-image" aria-hidden="true"><svg viewBox="0 0 240 60">
  <rect x="52" y="20" width="44" height="30" rx="4" fill="#a0613a"/><rect x="52" y="14" width="44" height="12" rx="5" fill="#c07a4a"/>
  <rect x="70" y="24" width="8" height="10" rx="1" fill="#e8b33a"/>
  <circle cx="118" cy="32" r="6" fill="none" stroke="#e8b33a" stroke-width="3"/><path d="M124 32 H142 M136 32 V38 M140 32 V36" stroke="#e8b33a" stroke-width="3"/>
  <path d="M164 38 H188 L184 52 H168 Z" fill="#c4683e"/><path d="M176 38 V24" stroke="#4a8a3a" stroke-width="3"/>
  <ellipse cx="170" cy="24" rx="7" ry="4" fill="#5aa046"/><ellipse cx="182" cy="20" rx="7" ry="4" fill="#5aa046"/>
</svg></div>`;

const chestImage = `<div class="thumbnail" aria-hidden="true"><svg viewBox="0 0 64 44" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M2 42V12Q2 2 12 2H52Q62 2 62 12V42ZM2 20H26M38 20H62M14 2V20M50 2V20M26 16H38V24L35 28H29L26 24Z"/>
</svg></div>`;

function assignmentLink(assignment) {
  return `<a class="assignment-link" href="#lezen/${assignment.id}">
    <span><strong>${escapeHTML(assignment.title)}</strong><small>${meta(assignment)}</small></span>
    <span aria-hidden="true">›</span></a>`;
}

function dashboardScreen() {
  const [next, second] = leesopdrachten;
  const { level, left } = monsterStats();
  return studentPage('leerling', `<h1>Hallo, Milan!</h1>
    <p class="lead">Klaar voor een nieuwe leesuitdaging?</p>
    <div class="student-grid">
      <section class="panel next-assignment">
        <div><p class="eyebrow">Jouw volgende leesopdracht</p>
          <h2 class="large">${next.title}</h2>
          <p class="muted">${meta(next)}</p>
          <a class="button primary" href="#lezen/${next.id}">Start leesopdracht</a></div>
        ${chestImage}
      </section>
      <section class="panel monster-card">
        <div><h2>Mijn monstertje</h2>
          <h3>Level ${level}</h3>
          <p class="muted">${left}</p>
          <a class="button" href="#monster">Bekijk mijn monstertje</a></div>
        ${monsterImage}
      </section>
      <section class="panel"><h2>Meer leesopdrachten</h2>
        <div class="stack">${[second, ...state.custom.slice(-1)].map(assignmentLink).join('')}</div>
      </section>
      <section class="panel"><h2>Mijn voortgang</h2>${progressStats()}</section>
    </div>`);
}

function monsterScreen() {
  const { level, points, left } = monsterStats();
  return studentPage('monster', `<section class="panel monster-detail">
    <h1>Mijn monstertje</h1>
    ${monsterImage}
    <p><strong>Level ${level}</strong> · ${left}</p>
    ${progress(points, 'Punten naar het volgende level', 250)}
    <p class="muted">Rond een leesopdracht af om XP te verdienen. Op het puntenoverzicht zie je hoe je monstertje groeit.</p>
    <a class="button primary" href="#lezen/schat">Start de leesopdracht <span aria-hidden="true">→</span></a>
  </section>`);
}

function assignmentsScreen() {
  return studentPage('opdrachten', `<h1>Leesopdrachten</h1>
    <p class="lead">Kies een opdracht om te starten.</p>
    <div class="stack form-width">${allAssignments().map(assignmentLink).join('')}</div>`);
}

function progressScreen() {
  const recent = state.results.slice(-5).reverse();
  return studentPage('voortgang', `<h1>Mijn voortgang</h1>
    <div class="stack form-width section-gap">
      <section class="panel">${progressStats()}</section>
      <section class="panel"><h2>Recente resultaten</h2>
        ${recent.length ? `<ul class="result-list">${recent.map(result => {
          const assignment = allAssignments().find(item => item.id === result.id);
          return `<li><strong>${escapeHTML(assignment?.title)}</strong><span>${result.correct} / ${result.answers.length}</span></li>`;
        }).join('')}</ul>` : '<p class="muted">Je nieuwe resultaten verschijnen hier zodra je een leesopdracht afwerkt.</p>'}
      </section>
    </div>`);
}

/* Leesopdracht */

function draftFor(assignment) {
  return state.drafts[assignment.id] ??= Array(assignment.questions.length).fill(null);
}

// De eerste vraag zonder antwoord; staat alles ingevuld, dan vraag 1.
function nextQuestion(assignment) {
  return Math.max(0, draftFor(assignment).indexOf(null)) + 1;
}

function readingScreen(assignment) {
  return exercisePage(0, `<p class="eyebrow">Leesopdracht</p>
    <article class="panel passage"><h1>${escapeHTML(assignment.title)}</h1>${assignment.id === 'schat' ? storyImage : ''}<hr>
      ${assignment.passage.map(part => `<p>${escapeHTML(part)}</p>`).join('')}
    </article>
    <div class="actions"><span class="muted">Stap 1 van 3</span>
      <a class="button primary" href="#vragen/${assignment.id}/${nextQuestion(assignment)}">Naar de vragen <span aria-hidden="true">→</span></a></div>`);
}

function questionScreen(assignment, step) {
  const total = assignment.questions.length;
  const index = Math.min(Math.max(Number.parseInt(step, 10) || 1, 1), total) - 1;
  const { question, options } = assignment.questions[index];
  const answer = draftFor(assignment)[index];
  const { support } = assignment.questions[index];
  return exercisePage(1, `<div class="question-layout">
    ${passageAside(assignment, `<button type="button" class="button" data-action="support" aria-expanded="false" aria-controls="support">Leessteun</button>
      <p class="support" id="support" hidden>${escapeHTML(support ?? 'Lees de tekst nog eens rustig. Zoek de woorden uit de vraag terug in de tekst.')}</p>`)}
    <div><p class="eyebrow">Vraag ${index + 1} van ${total}</p>
    <section class="panel"><p class="eyebrow">${escapeHTML(assignment.title)}</p><hr>
      <h1 class="question">${escapeHTML(question)}</h1>
      <p class="muted">Kies één antwoord om verder te gaan.</p>
      <div class="options">${options.map((option, value) => `<button type="button" class="answer-option"
        data-question="${index}" data-answer="${value}" aria-pressed="${answer === value}">${escapeHTML(option)}</button>`).join('')}</div>
    </section>
    <div class="actions"><a class="button" href="#lezen/${assignment.id}"><span aria-hidden="true">←</span> Terug naar lezen</a></div></div>
  </div>`, 'wide');
}

function passageAside(assignment, extra = '') {
  return `<aside class="passage-aside"><section class="panel passage small-passage" aria-label="Leestekst">
      <h2>${escapeHTML(assignment.title)}</h2>${assignment.id === 'schat' ? storyImage : ''}
      ${assignment.passage.map(part => `<p>${escapeHTML(part)}</p>`).join('')}
    </section>${extra}</aside>`;
}

function practiceScreen(assignment, step) {
  const items = assignment.questions.filter(item => item.practice);
  const index = Math.min(Math.max(Number.parseInt(step, 10) || 1, 1), items.length || 1) - 1;
  const practice = items[index]?.practice;
  const back = `<a class="button" href="#antwoorden/${assignment.id}"><span aria-hidden="true">←</span> Terug naar je antwoorden</a>`;
  if (!practice) return page('leerling', '', `${back}<p class="section-gap">Voor deze opdracht is er nog geen extra oefening.</p>`);
  return page('leerling', '', `${back}
    <div class="question-layout section-gap">
      ${passageAside(assignment)}
      <section class="panel"><p class="eyebrow">Extra oefenen · ${index + 1} van ${items.length}</p>
        <h1 class="question">${escapeHTML(practice.title)}</h1>
        <p class="muted">${escapeHTML(practice.instruction)}</p>
        <h2 class="section-gap">${escapeHTML(practice.question)}</h2>
        <div class="chips">${practice.options.map((option, value) =>
          `<button type="button" class="button" data-practice="${value}" data-step="${index}">${escapeHTML(option)}</button>`).join('')}</div>
        <p class="practice-feedback" role="status">Kies een antwoord om feedback te krijgen.</p>
        ${index + 1 < items.length ? `<div class="actions"><span></span><a class="button primary" href="#oefenen/${assignment.id}/${index + 2}">Volgende oefening <span aria-hidden="true">→</span></a></div>` : ''}
      </section>
    </div>`, { width: 'wide' });
}

// Zonder ingediend resultaat tonen de resultaatschermen de beginstand (0 juist).
function latestResult(assignment) {
  return state.results.findLast(result => result.id === assignment.id)
    ?? { answers: [], correct: 0, percent: 0, xp: 0 };
}

function answerScreen(assignment) {
  const result = latestResult(assignment);
  return exercisePage(2, `<div class="stack">
    <section class="panel result-heading"><div><h1>Jouw resultaat</h1><p class="muted">${escapeHTML(assignment.title)}</p></div>
      <p><strong>${result.correct} / ${assignment.questions.length}</strong><span class="muted">Vragen juist</span></p></section>
    ${assignment.questions.map(({ question, options, correct, explanation }, index) => {
      const answer = result.answers[index];
      const given = answer !== undefined;
      return `<section class="panel review">
        <h2>${index + 1}. ${escapeHTML(question)}</h2>
        <span class="mark">${given ? `<span role="img" aria-label="${answer === correct ? 'Juist' : 'Fout'}">${answer === correct ? '✓' : '✗'}</span>` : ''}</span>
        <p>Jouw antwoord${given ? ` · ${escapeHTML(options[answer])}` : ''}</p>
        <p><strong>Juiste antwoord · ${escapeHTML(options[correct])}</strong></p>
        ${explanation ? `<p class="muted">${escapeHTML(explanation)}</p>` : ''}
        ${assignment.questions[index].practice && answer !== correct
          ? `<p><a class="button" href="#oefenen/${assignment.id}/${assignment.questions.slice(0, index + 1).filter(item => item.practice).length}">Extra oefenen</a></p>` : ''}
      </section>`;
    }).join('')}</div>
    <div class="actions"><a class="button" href="#lezen/${assignment.id}"><span aria-hidden="true">←</span> Terug naar lezen</a>
      <a class="button primary" href="#overzicht/${assignment.id}">Naar het overzicht <span aria-hidden="true">→</span></a></div>`);
}

function overviewScreen(assignment) {
  const { correct, percent, xp } = latestResult(assignment);
  return page('leerling', '<ol class="steps"><li aria-current="step">Overzicht</li></ol>', `
    <section class="panel overview"><p class="eyebrow">${escapeHTML(assignment.title)}</p>
      <h1>Goed gedaan!</h1>
      <p>Je had ${correct} van de ${questionCount(assignment)} juist.</p><hr>
      <dl class="stats"><div><dt>Jouw score</dt><dd>${percent}%</dd></div>
        <div><dt>Punten verdiend</dt><dd>+${percent}</dd></div>
        <div><dt>XP verdiend</dt><dd>+${xp}</dd></div></dl>
    </section>
    <section class="panel grown"><div><h2>Je monstertje is gegroeid!</h2>
      <p class="muted">Met de XP van deze opdracht groeit je monstertje een beetje.</p></div>
      <div class="before-after"><figure class="before">${monsterImage}<figcaption>Voor</figcaption></figure>
        <figure class="after">${monsterImage}<figcaption>Na</figcaption></figure></div>
    </section>
    <div class="actions"><a class="button" href="#antwoorden/${assignment.id}"><span aria-hidden="true">←</span> Terug naar je antwoorden</a>
      <a class="button primary" href="#leerling">Naar het dashboard <span aria-hidden="true">→</span></a></div>`, { width: 'narrow centered' });
}

/* Leerkracht */

function studentTable(students) {
  return `<table><thead><tr><th scope="col">Leerling</th><th scope="col">Score</th><th scope="col">Voortgang</th></tr></thead>
    <tbody>${students.map(([name, score]) => `<tr><th scope="row">${name}</th><td>${score}%</td>
      <td>${progress(score, `Voortgang van ${name}`)}</td></tr>`).join('')}</tbody></table>`;
}

function teacherScreen() {
  const average = Math.round(leerlingen.reduce((sum, [, score]) => sum + score, 0) / leerlingen.length);
  return teacherPage('leerkracht', '', `<div class="heading-row"><h1>Dashboard leerkracht</h1><strong>Klas ${escapeHTML(state.className)}</strong></div>
    <p class="notice" role="status">${escapeHTML(notice)}</p>
    <dl class="teacher-stats">
      <div class="panel"><dt>Leerlingen</dt><dd>${leerlingen.length}</dd></div>
      <div class="panel"><dt>Actieve opdrachten</dt><dd>${allAssignments().length}</dd></div>
      <div class="panel"><dt>Gemiddelde score</dt><dd>${average}%</dd></div>
    </dl>
    <div class="teacher-grid">
      <section class="panel"><h2>Voortgang per leerling</h2>${studentTable(leerlingen.slice(0, 4))}
        <div class="button-row"><a class="button" href="#leerlingen">Bekijk alle leerlingen <span aria-hidden="true">→</span></a>
        <a class="button" href="#resultaten/emma">Bekijk resultaten van Emma <span aria-hidden="true">→</span></a></div></section>
      <section class="panel stack quick-actions"><h2>Snelle acties</h2>
        <a class="button primary" href="#nieuw">+ Nieuwe leesopdracht</a>
        <a class="button" href="#sjablonen">Opdrachtensjablonen</a>
        <a class="button" href="#klasinstellingen">Klasinstellingen</a></section>
    </div>`);
}

function studentsScreen() {
  return teacherPage('leerlingen', 'Leerlingen', `${backToDashboard}
    <h1>Alle leerlingen</h1><p class="lead">Klas ${escapeHTML(state.className)} · ${leerlingen.length} leerlingen</p>
    <p class="section-bottom"><a class="button" href="#resultaten/emma">Bekijk resultaten van Emma <span aria-hidden="true">→</span></a></p>
    <section class="panel form-width">${studentTable(leerlingen)}</section>`);
}

function resultsScreen() {
  const assignment = leesopdrachten[0];
  const answers = [1, 1, 0];
  const correct = answers.filter((answer, i) => answer === assignment.questions[i].correct).length;
  return teacherPage('leerlingen', 'Leerlingen', `<a class="button" href="#leerkracht"><span aria-hidden="true">←</span> Terug naar leerkrachtdashboard</a>
    <h1>Resultaten van Emma</h1><p class="lead">Klas ${escapeHTML(state.className)} · ${escapeHTML(assignment.title)} · Voorbeeldresultaat</p>
    <div class="result-stats form-width">
      <div class="panel"><strong>${correct} / ${answers.length}</strong><span class="muted">Vragen juist</span></div>
      <div class="panel"><strong>4 min 20 s</strong><span class="muted">Tijd voor deze oefening</span></div>
      <div class="panel"><h2>Extra oefenkans</h2><p class="muted">De exacte vindplaats terugzoeken in de tekst.</p></div>
    </div>
    <section class="panel form-width section-gap"><h2>Resultaten per vraag</h2>
      <ol class="per-question">${assignment.questions.map(({ question, options, correct: right }, i) => {
        const ok = answers[i] === right;
        return `<li><strong>${i + 1}. ${escapeHTML(question)} · ${ok ? 'Juist' : 'Fout'}</strong>
          ${ok ? `<p>${escapeHTML(options[right])}</p>`
            : `<p>Emma koos: ${escapeHTML(options[answers[i]])}.</p><p>Juiste antwoord: ${escapeHTML(options[right])}.</p>`}</li>`;
      }).join('')}</ol></section>
    <p class="section-gap"><a class="button" href="#leerlingen">Bekijk alle leerlingen</a></p>`);
}

function templatesScreen() {
  return teacherPage('sjablonen', 'Opdrachtensjablonen', `${backToDashboard}
    <h1>Opdrachtensjablonen</h1><p class="lead">Kies een sjabloon met voorbeeldvragen om sneller te starten.</p>
    <div class="stack form-width">${sjablonen.map(item => `<section class="panel split"><div>
      <h2>${item.title}</h2><p>${item.description}</p>
      <p class="muted">${item.questions.length} voorbeeldvragen · Meerkeuze</p></div>
      <a class="button primary" href="#nieuw/${item.id}">Gebruik sjabloon <span aria-hidden="true">→</span></a></section>`).join('')}</div>`);
}

function questionFields(number, { question = '', a = '', b = '', correct = '' } = {}) {
  return `<fieldset class="question-fields"><legend class="visually-hidden">Vraag ${number}</legend>
    <label>Vraag ${number}<input name="question" maxlength="160" placeholder="${number === 1 ? 'Typ hier je eerste vraag' : 'Typ hier je vraag'}" value="${escapeHTML(question)}"></label>
    <div class="answer-fields">
      <label>Antwoord A<input name="a" maxlength="140" placeholder="Typ een antwoord" value="${escapeHTML(a)}"></label>
      <label>Antwoord B<input name="b" maxlength="140" placeholder="Typ een antwoord" value="${escapeHTML(b)}"></label>
      <label>Juiste antwoord<select name="correct"><option value="">Kies A of B</option>
        ${['A', 'B'].map(letter => `<option ${letter === correct ? 'selected' : ''}>${letter}</option>`).join('')}</select></label>
    </div></fieldset>`;
}

function newAssignmentScreen(id) {
  const template = sjablonen.find(item => item.id === id);
  const key = template?.id ?? 'leeg';
  const values = state.concepts[key] ?? {
    title: template?.title ?? '',
    klas: `Klas ${state.className}`,
    questions: (template?.questions ?? ['']).map(question => ({ question }))
  };
  return teacherPage(template ? `nieuw/${key}` : 'nieuw', 'Nieuwe leesopdracht', `${backToDashboard}
    <h1>Nieuwe leesopdracht</h1>
    <p class="lead">${template ? `Sjabloon · ${template.title}` : 'Maak een leesopdracht voor je klas.'}</p>
    <form class="stack form-width" data-form="assignment" data-key="${key}" novalidate>
      <section class="panel stack"><h2>Opdrachtgegevens</h2>
        <label>Titel<input name="title" maxlength="90" placeholder="Bijv. De mysterieuze schat" value="${escapeHTML(values.title)}"></label>
        <div class="two-fields"><label>Klas<input name="klas" maxlength="30" value="${escapeHTML(values.klas)}"></label>
          <label>Deadline<input type="date" name="deadline" value="${escapeHTML(values.deadline)}"></label></div>
        <label>Leestekst<textarea name="passage" rows="4" maxlength="4000" placeholder="Typ of plak hier de tekst die je leerlingen gaan lezen.">${escapeHTML(values.passage)}</textarea></label>
      </section>
      <section class="panel stack"><h2>Vragen</h2>
        <div class="stack" id="questions">${values.questions.map((question, index) => questionFields(index + 1, question)).join('')}</div>
        <p class="muted">Voeg bij elke vraag antwoordopties toe en duid het juiste antwoord aan.</p>
        <div><button type="button" class="button" data-action="add-question">+ Vraag toevoegen</button></div>
      </section>
      <p class="form-error" role="alert"></p>
      <div class="actions"><button type="button" class="button" data-action="concept">Bewaar als concept</button>
        <button type="submit" class="button primary">Publiceer leesopdracht</button></div>
    </form>`);
}

function settingsScreen() {
  return teacherPage('klasinstellingen', 'Klasinstellingen', `${backToDashboard}
    <h1>Klasinstellingen</h1><p class="lead">Beheer de gegevens van klas ${escapeHTML(state.className)}.</p>
    <form class="stack form-width" data-form="settings" novalidate>
      <section class="panel stack"><h2>Klasgegevens</h2><div class="two-fields">
        <label>Klasnaam<input name="className" maxlength="20" value="${escapeHTML(state.className)}"></label>
        <label>Schooljaar<input name="schoolYear" maxlength="20" value="${escapeHTML(state.schoolYear)}"></label></div></section>
      <section class="panel split"><div><h2>Leerlingen</h2><p class="muted">${leerlingen.length} leerlingen in deze klas</p></div>
        <a class="button" href="#leerlingen">Bekijk alle leerlingen <span aria-hidden="true">→</span></a></section>
      <p class="form-error" role="alert"></p>
      <div class="actions"><a class="button" href="#leerkracht">Annuleren</a>
        <button type="submit" class="button primary">Instellingen opslaan</button></div>
    </form>`);
}

/* Ouder */

function parentScreen() {
  const results = [['De verdwenen fiets', 8], ['Het bosavontuur', 9], ['Op kamp', 7]];
  return page('ouder', menu([['ouder', 'Dashboard']], 'ouder'), `<h1>Voortgang van Emma</h1>
    <section class="panel level-card"><h2>Leesniveau en doelen</h2>
      <div class="level-grid">
        <div><p class="muted">Huidig AVI-niveau</p><p class="large"><strong>AVI M4</strong></p></div>
        <div><p class="muted">Streefdoel voor Emma</p><p class="large"><strong>AVI E4</strong></p></div>
        <div><p class="muted">Hier oefent Emma nu op</p><p>Aanwijzingen in een verhaal gebruiken om een antwoord uit te leggen.</p></div>
      </div>
      <p class="muted">Voorbeeldniveaus · het leesniveau wordt door de leerkracht aangevuld.</p></section>
    <div class="parent-grid">
      <section class="panel"><h2>Recente resultaten</h2>
        <ul class="result-list">${results.map(([title, grade]) => `<li><strong>${title}</strong><span>${grade} / 10</span></li>`).join('')}</ul></section>
      <section class="panel"><h2>Evolutie begrijpend lezen</h2>
        <ol class="chart">${[52, 64, 73, 82].map((score, index) => `<li><span class="chart-bar" style="--score: ${score}%" aria-hidden="true"></span>
          <span>Week ${index + 1}<span class="visually-hidden">: ${score}%</span></span></li>`).join('')}</ol></section>
    </div>
    <section class="panel section-gap"><h2>Samen thuis oefenen</h2>
      <ul class="tips"><li>Lees samen een korte tekst. Vraag daarna: ‘Wat gebeurt er eerst?’</li>
        <li>Laat Emma aanwijzen welke zin haar hielp om een antwoord te vinden.</li>
        <li>Laat Emma het verhaal in haar eigen woorden navertellen.</li></ul></section>`);
}

/* Start */

function accountScreen() {
  const roles = [
    ['Leerling', 'Lees opdrachten en bekijk je eigen resultaten.', 'leerling', 'leerling'],
    ['Leerkracht', 'Beheer je eigen klas en bekijk resultaten.', 'leerkracht', 'leerkracht'],
    ['Ouder', 'Volg de leesontwikkeling van je eigen kind.', 'ouder', 'ouder']
  ];
  return `<div class="page narrow"><p class="logo">Klasmonster</p>
    <h1 class="section-gap">Kies je account</h1><p class="lead">Gebruik het demo-account dat bij je rol hoort.</p>
    <div class="stack">${roles.map(([title, text, hash, label]) => `<section class="panel split"><div><h2>${title}</h2><p class="muted">${text}</p></div>
      <a class="button primary" href="#${hash}">Open demo voor ${label} <span aria-hidden="true">→</span></a></section>`).join('')}</div></div>`;
}

/* Schermoverzicht en navigatie */

function indexScreen() {
  return `<div class="page"><h1>Alle schermen</h1><p class="lead">Klik op een scherm of gebruik daarna de pijlen bovenaan.</p>
    <div class="screen-index">${['Start', 'Leerling', 'Leerkracht', 'Ouder'].map(role => `<section class="panel"><h2>${role}</h2>
      <ol>${screens.map(([owner, hash, label], index) => owner === role
        ? `<li value="${index + 1}"><a href="#${hash}">${label}</a></li>` : '').join('')}</ol></section>`).join('')}</div></div>`;
}

function renderScreenNav() {
  const index = screens.findIndex(([, hash]) => hash === currentHash());
  const link = (target, label, arrow) => screens[target]
    ? `<a href="#${screens[target][1]}" aria-label="${label}" title="${screens[target][2]}">${arrow}</a>`
    : `<span class="disabled" aria-hidden="true">${arrow}</span>`;
  document.querySelector('#screen-nav').innerHTML = index < 0 ? ''
    : `${link(index - 1, 'Vorig scherm', '←')}<span>${index + 1} / ${screens.length}</span>${link(index + 1, 'Volgend scherm', '→')}`;
}

const teacherScreens = {
  leerkracht: teacherScreen,
  leerlingen: studentsScreen,
  sjablonen: templatesScreen,
  nieuw: newAssignmentScreen,
  klasinstellingen: settingsScreen,
  resultaten: resultsScreen
};
const exerciseScreens = { lezen: readingScreen, vragen: questionScreen, antwoorden: answerScreen, overzicht: overviewScreen, oefenen: practiceScreen };
const otherScreens = {
  monster: monsterScreen, opdrachten: assignmentsScreen, voortgang: progressScreen,
  ouder: parentScreen, schermen: indexScreen, start: accountScreen
};

function render() {
  const { screen, id, step, assignment } = currentRoute();
  const role = ['schermen', 'start'].includes(screen) ? '' : screen === 'ouder' ? 'ouder' : teacherScreens[screen] ? 'leerkracht' : 'leerling';
  for (const link of document.querySelectorAll('[data-role]')) {
    if (link.dataset.role === role) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (exerciseScreens[screen] && assignment) app.innerHTML = exerciseScreens[screen](assignment, step);
  else if (teacherScreens[screen]) app.innerHTML = teacherScreens[screen](id);
  else app.innerHTML = (otherScreens[screen] ?? dashboardScreen)();
  renderScreenNav();
}

/* Acties */

function readAssignment(form) {
  const field = name => form.elements[name].value.trim();
  return {
    title: field('title'), klas: field('klas'), deadline: field('deadline'), passage: field('passage'),
    questions: [...form.querySelectorAll('.question-fields')].map(group =>
      Object.fromEntries(['question', 'a', 'b', 'correct'].map(name => [name, group.querySelector(`[name="${name}"]`).value.trim()])))
  };
}

function toTeacherDashboard(message) {
  notice = message;
  save();
  location.hash = 'leerkracht';
}

app.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (!target) return;

  if (target.dataset.answer !== undefined) {
    const { assignment } = currentRoute();
    const answers = draftFor(assignment);
    const index = Number(target.dataset.question);
    answers[index] = Number(target.dataset.answer);
    if (index < answers.length - 1) {
      save();
      location.hash = `vragen/${assignment.id}/${index + 2}`;
    } else if (answers.includes(null)) {
      save();
      location.hash = `vragen/${assignment.id}/${nextQuestion(assignment)}`;
    } else {
      const correct = answers.filter((answer, i) => answer === assignment.questions[i].correct).length;
      const percent = Math.round(correct / answers.length * 100);
      state.results.push({ id: assignment.id, answers, correct, percent, xp: Math.round(percent / 4) });
      delete state.drafts[assignment.id];
      save();
      location.hash = `antwoorden/${assignment.id}`;
    }
  }

  if (target.dataset.action === 'support') {
    const hint = app.querySelector('#support');
    hint.hidden = !hint.hidden;
    target.setAttribute('aria-expanded', String(!hint.hidden));
  }

  if (target.dataset.practice !== undefined) {
    const { assignment } = currentRoute();
    const { practice } = assignment.questions.filter(item => item.practice)[Number(target.dataset.step)];
    const choice = Number(target.dataset.practice);
    for (const button of app.querySelectorAll('[data-practice]')) button.setAttribute('aria-pressed', String(button === target));
    app.querySelector('.practice-feedback').textContent = practice.feedback[choice === practice.correct ? 0 : 1];
  }

  if (target.dataset.action === 'add-question') {
    const list = app.querySelector('#questions');
    list.insertAdjacentHTML('beforeend', questionFields(list.children.length + 1));
    list.lastElementChild.querySelector('input').focus();
  }

  if (target.dataset.action === 'concept') {
    const form = target.form;
    state.concepts[form.dataset.key] = readAssignment(form);
    toTeacherDashboard('Concept bewaard. Open hetzelfde formulier om verder te werken.');
  }
});

app.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const error = form.querySelector('.form-error');

  if (form.dataset.form === 'settings') {
    const className = form.elements.className.value.trim();
    const schoolYear = form.elements.schoolYear.value.trim();
    if (!className || !schoolYear) {
      error.textContent = 'Vul elk veld in.';
      return;
    }
    Object.assign(state, { className, schoolYear });
    toTeacherDashboard('Klasinstellingen opgeslagen.');
    return;
  }

  const values = readAssignment(form);
  // Volledig lege vragen tellen niet mee.
  const questions = values.questions.filter(item => Object.values(item).some(Boolean));
  if (!values.title || !values.klas || !values.passage) error.textContent = 'Vul een titel, klas en leestekst in.';
  else if (!questions.length) error.textContent = 'Voeg minstens één vraag toe.';
  else if (questions.some(item => Object.values(item).some(value => !value))) error.textContent = 'Vul bij elke vraag beide antwoorden in en kies het juiste antwoord.';
  else {
    state.custom.push({
      id: `klas-${Date.now()}`,
      title: values.title,
      klas: values.klas,
      deadline: values.deadline,
      passage: values.passage.split(/\r?\n/).map(line => line.trim()).filter(Boolean),
      questions: questions.map(({ question, a, b, correct }) => ({ question, options: [a, b], correct: correct === 'A' ? 0 : 1 }))
    });
    delete state.concepts[form.dataset.key];
    toTeacherDashboard(`“${values.title}” is gepubliceerd.`);
  }
});

window.addEventListener('hashchange', () => {
  render();
  notice = '';
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

render();
