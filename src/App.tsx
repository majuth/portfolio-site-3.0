import { useEffect, useRef, useState } from 'react';
import { ABOUT, LINKS, MENU, PERSON, PROJECTS, ROLES, SKILL_GROUPS, STOP, usedIn } from './content';
import type { Selection } from './content';
import { measureHolds, stopAt } from './scroll';
import type { Hold } from './scroll';
import type { Stage } from './world/stage';

const groupOf = (skill: string) => SKILL_GROUPS.find((g) => g.skills.includes(skill))?.name;
const external = { target: '_blank', rel: 'noreferrer' };

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [active, setActive] = useState(0);
  const [has3d, setHas3d] = useState<boolean | null>(null);
  const [selection, setSelection] = useState<Selection>({ project: PROJECTS[0].id, group: SKILL_GROUPS[0].name, skill: null });
  const pick = (change: Partial<Selection>) => setSelection((now) => ({ ...now, ...change }));

  useEffect(() => {
    let holds: Hold[] = [];
    let cancelled = false;
    const onScroll = () => {
      const position = stopAt(holds, window.scrollY);
      setActive(Math.round(position));
      stage.current?.goTo(position);
    };
    const measure = () => { holds = measureHolds(); onScroll(); };
    // Section heights change when fonts load or "More" is opened.
    const observer = new ResizeObserver(measure);
    observer.observe(document.querySelector('main')!);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);

    // Loaded separately so the text never waits for the 3D code.
    import('./world/stage')
      .then(({ createStage }) => createStage(canvas.current!, fade.current!, {
        onProject: (project) => pick({ project }),
        onSkill: (skill) => {
          // From the desk, a block leads on to the skills stop.
          setSelection((now) => ({ ...now, skill, group: SKILL_GROUPS.find((g) => g.name === now.group && g.skills.includes(skill))?.name ?? groupOf(skill) ?? now.group }));
          document.getElementById('skills')!.scrollIntoView();
        },
        onOpen: (url) => window.open(url, '_blank', 'noopener'),
        onLost: () => setHas3d(false),
      }))
      .then((s) => {
        if (cancelled) return s.dispose();
        stage.current = s;
        measure();
        s.jumpTo(stopAt(holds, window.scrollY));
        setHas3d(true);
      })
      .catch((error) => {
        console.warn('3D view unavailable, showing the plain page.', error);
        if (!cancelled) setHas3d(false);
      });

    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  useEffect(() => { if (has3d) stage.current?.select(selection); }, [selection, has3d]);

  return (
    <div className={has3d === false ? 'app flat' : has3d ? 'app ready' : 'app'}>
      <a className="skip" href="#about">Skip to content</a>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={fade} className="fade" aria-hidden="true" />
      <Header active={active} />
      <main>
        <Title />
        <About />
        {ROLES.map((role, i) => <RoleSection key={role.id} index={i} />)}
        <Projects current={selection.project} onPick={(project) => pick({ project })} />
        <Skills selection={selection} onPick={pick} />
        <Contact />
      </main>
      {has3d && <SceneLabels active={active} />}
    </div>
  );
}

function Header({ active }: { active: number }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    // Keep the keyboard and screen readers in the menu while it covers the page.
    const behind = document.querySelectorAll<HTMLElement>('main, .labels, .dots');
    behind.forEach((el) => { el.inert = true; });
    return () => {
      window.removeEventListener('keydown', onKey);
      behind.forEach((el) => { el.inert = false; });
    };
  }, [open]);
  const current = MENU.findIndex((m) => m.stops.includes(active));

  return (
    <header className={open ? 'open' : undefined}>
      <div className="bar">
        <a className={active === 0 && !open ? 'brand hidden' : 'brand'} href="#home" tabIndex={active === 0 && !open ? -1 : undefined} onClick={() => setOpen(false)}>{PERSON.name}</a>
        <button ref={button} className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
      </div>
      <div className="progress" aria-hidden="true">{MENU.map((m, i) => <i key={m.id} className={i <= current ? 'on' : ''} />)}</div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <nav id="menu" hidden={!open} aria-label="Main">
        <ul className="places">
          {MENU.map((m, i) => (
            <li key={m.id}><a href={`#${m.id}`} aria-current={i === current ? 'true' : undefined} onClick={() => setOpen(false)}>{m.label}</a></li>
          ))}
        </ul>
        <div className="elsewhere">
          <a className="primary" href={LINKS.resume} {...external} onClick={() => setOpen(false)}>Resume</a>
          <a href={LINKS.linkedin} {...external} onClick={() => setOpen(false)}>LinkedIn</a>
          <a href={LINKS.github} {...external} onClick={() => setOpen(false)}>GitHub</a>
        </div>
      </nav>
      <nav className={active === 0 ? 'dots hidden' : 'dots'} aria-label="Sections">
        {MENU.map((m, i) => (
          <a key={m.id} href={`#${m.id}`} aria-current={i === current ? 'true' : undefined}><span>{m.label}</span><i /></a>
        ))}
      </nav>
    </header>
  );
}

function Title() {
  return (
    <section id="home" data-stop={STOP.title} className="title">
      <div className="pin">
        <h1>{PERSON.name}</h1>
        <p>{PERSON.title}{PERSON.employer && ` at ${PERSON.employer}`}</p>
        <a className="hint" href="#about">Scroll to begin <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}

function About() {
  const { education } = ABOUT;
  return (
    <section id="about" data-stop={STOP.about} className="about">
      <div className="pin">
        <div className="copy">
          <h2>About me</h2>
          <p>{ABOUT.bio}</p>
          <p className="school">
            <strong>{education.degree}</strong>
            {education.school}, {education.years}<br />
            {education.honours}
          </p>
        </div>
        <div className="links">
          <a className="primary" href={LINKS.resume} {...external}>Resume</a>
          <a href={LINKS.linkedin} {...external}>LinkedIn</a>
          <a href={LINKS.github} {...external}>GitHub</a>
        </div>
      </div>
    </section>
  );
}

function RoleSection({ index }: { index: number }) {
  const role = ROLES[index];
  const left = role.landmark === 'rccs' || role.landmark === 'td';
  return (
    <section id={role.id} data-stop={STOP.firstRole + index} className={`role ${left ? 'card-right' : 'card-left'} ${role.landmark}`}>
      <div className="pin">
        <h2 className={index ? 'sr' : ''}>{index ? `Experience: ${role.company}, ${role.dates}` : 'Experience'}</h2>
        <article className="card">
          <p className="when">{role.dates}</p>
          <h3>{role.title}</h3>
          <p className="company">{role.company}</p>
          <ul className="stats">{role.stats.map((s) => <li key={s.label}><strong>{s.value}</strong>{s.label}</li>)}</ul>
          <p>{role.summary}</p>
          <details>
            <summary>More about this role</summary>
            <ul>{role.more.map((m) => <li key={m}>{m}</li>)}</ul>
          </details>
          <ul className="tags">{role.tags.map((t) => <li key={t}>{t}</li>)}</ul>
        </article>
      </div>
    </section>
  );
}

function Projects({ current, onPick }: { current: string; onPick: (id: string) => void }) {
  const at = PROJECTS.findIndex((p) => p.id === current);
  const step = (by: number) => onPick(PROJECTS[(at + by + PROJECTS.length) % PROJECTS.length].id);
  return (
    <section id="projects" data-stop={STOP.projects} className="projects">
      <div className="pin">
        <div className="copy">
          <h2>Projects</h2>
          <p className="only-3d">Pick a poster to put it on the screen.</p>
        </div>
        <div className="panel">
          {/* All cards are on the page; with 3D on, only the picked one shows. */}
          {PROJECTS.map((p) => (
            <article key={p.id} className={p.id === current ? 'card project on' : 'card project'}>
              <h3>{p.name}</h3>
              <p>{p.description}</p>
              <ul className="tags built-with">{p.skills.map((s) => <li key={s}>{s}</li>)}</ul>
              <a className="more" href={p.url} {...external}>{p.linkText}<span className="sr">: {p.name}</span></a>
            </article>
          ))}
          <div className="pager only-3d">
            <button aria-label="Previous project" onClick={() => step(-1)}><Arrow /></button>
            <span aria-live="polite"><span className="sr">{PROJECTS[at].name}, </span>{at + 1} of {PROJECTS.length}</span>
            <button aria-label="Next project" onClick={() => step(1)}><Arrow flip /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Skills({ selection, onPick }: { selection: Selection; onPick: (change: Partial<Selection>) => void }) {
  const { group, skill } = selection;
  const places = skill ? usedIn(skill) : [];
  return (
    <section id="skills" data-stop={STOP.skills} className="skills">
      <div className="pin">
        <div className="copy">
          <h2>Skills</h2>
          <p className="only-3d">Tap a block to see where I used it.</p>
        </div>
        <div className="panel only-3d">
          <div className="card" aria-live="polite">
            <h3>{skill ?? group}</h3>
            {!skill ? <p>{SKILL_GROUPS.find((g) => g.name === group)!.skills.length} skills. Pick one to learn more.</p>
              : places.length ? <><p>Where I used it:</p><ul className="tags">{places.map((p) => <li key={p}>{p}</li>)}</ul></>
              : <p>Part of my toolkit.</p>}
          </div>
          <div className="groups" role="group" aria-label="Skill groups">
            {SKILL_GROUPS.map((g) => <button key={g.name} aria-pressed={g.name === group} onClick={() => onPick({ group: g.name, skill: null })}>{g.name}</button>)}
          </div>
        </div>
        {/* The full list: the page itself without 3D, and a keyboard route to the blocks with it. */}
        <dl className="all-skills">
          {SKILL_GROUPS.slice(1).map((g) => (
            <div key={g.name}>
              <dt>{g.name}</dt>
              <dd>{g.skills.map((s) => <button key={s} onFocus={() => onPick({ group: g.name, skill: s })} onClick={() => onPick({ group: g.name, skill: s })}>{s}<span className="sr">{usedIn(s).length ? `, used in ${usedIn(s).join(', ')}` : ''}</span></button>)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" data-stop={STOP.contact} className="contact">
      <div className="pin">
        <div className="copy">
          <h2>Let's talk</h2>
          <p>The best way to reach me is by email.</p>
          <p><a className="email" href={LINKS.email}>{PERSON.email}</a></p>
        </div>
        <div className="links">
          <a className="primary" href={LINKS.email}>Email me</a>
          <a href={LINKS.linkedin} {...external}>LinkedIn</a>
          <a href={LINKS.github} {...external}>GitHub</a>
          <a href={LINKS.resume} {...external}>Resume</a>
        </div>
      </div>
    </section>
  );
}

/** Tags that float over objects in the scene. The stage moves them each frame. */
function SceneLabels({ active }: { active: number }) {
  const tabIndex = active === STOP.about ? undefined : -1;
  return (
    <div className="labels">
      <a data-anchor="resume" tabIndex={tabIndex} href={LINKS.resume} {...external}>Resume</a>
      <a data-anchor="linkedin" tabIndex={tabIndex} href={LINKS.linkedin} {...external}>LinkedIn</a>
      <a data-anchor="github" tabIndex={tabIndex} href={LINKS.github} {...external}>GitHub</a>
    </div>
  );
}
