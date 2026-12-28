import { useEffect, useRef, useState } from 'react';
import { ABOUT, EARLIER_WORK, LINKS, MENU, PERSON, PROJECTS, ROLES, SKILL_GROUPS, STOP, usedIn } from './content';
import type { Project, Selection } from './content';
import { measureHolds, stopAt } from './scroll';
import type { Hold } from './scroll';
import type { Stage } from './world/stage';

const external = { target: '_blank', rel: 'noreferrer' };

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [active, setActive] = useState(0);
  const [has3d, setHas3d] = useState<boolean | null>(null);
  const [selection, setSelection] = useState<Selection>({ kind: 'project', id: 'contextualizer' });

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
        onSelect: setSelection,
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
        <Projects selection={selection} onSelect={setSelection} has3d={!!has3d} />
        <Skills selection={selection} onSelect={setSelection} />
        <Contact />
      </main>
      {has3d && <SceneLabels active={active} selection={selection} onSelect={setSelection} />}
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
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const current = MENU.findIndex((m) => m.stops.includes(active));

  return (
    <header>
      <div className="bar">
        <a className={active === 0 ? 'brand hidden' : 'brand'} href="#home" tabIndex={active === 0 ? -1 : undefined}>{PERSON.name}</a>
        <button ref={button} className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
      </div>
      <div className="progress" aria-hidden="true">{MENU.map((m, i) => <i key={m.id} className={i <= current ? 'on' : ''} />)}</div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <nav id="menu" hidden={!open} aria-label="Main">
        {MENU.slice(0, 3).map((m) => <a key={m.id} href={`#${m.id}`} onClick={() => setOpen(false)}>{m.label}</a>)}
        <a className="sub" href={`#${ROLES[ROLES.length - 1].id}`} onClick={() => setOpen(false)}>Latest role</a>
        {MENU.slice(3).map((m) => <a key={m.id} href={`#${m.id}`} onClick={() => setOpen(false)}>{m.label}</a>)}
        <a href={LINKS.resume} {...external}>Resume (PDF)</a>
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
          <p className="extra">{education.extra}</p>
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

interface Selectable { selection: Selection; onSelect: (s: Selection) => void }

function Projects({ selection, onSelect, has3d }: Selectable & { has3d: boolean }) {
  return (
    <section id="projects" data-stop={STOP.projects} className="projects">
      <div className="pin">
        <div className="copy">
          <h2>Projects & skills</h2>
          <p>{has3d ? <>Pick something on the desk, or a skill block<span className="wide"> to see where I used it</span>.</> : 'A few things I have built.'}</p>
        </div>
        <div className="panel">
          <div className="tabs">
            {PROJECTS.map((p) => (
              <button key={p.id} aria-pressed={selection.kind === 'project' && selection.id === p.id} onClick={() => onSelect({ kind: 'project', id: p.id })}>{p.name}</button>
            ))}
          </div>
          <div aria-live="polite">
            {selection.kind === 'project'
              ? <ProjectCard project={PROJECTS.find((p) => p.id === selection.id)!} />
              : <SkillCard skill={selection.id} />}
          </div>
          <p className="earlier">Earlier work: {EARLIER_WORK.map((w, i) => <span key={w.name}>{i > 0 && ', '}<a href={w.url} {...external}>{w.name}</a></span>)}</p>
        </div>
      </div>
    </section>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="card">
      <h3>{project.name}</h3>
      <p>{project.description}</p>
      <ul className="tags built-with">{project.skills.map((s) => <li key={s}>{s}</li>)}</ul>
      <a className="more" href={project.url} {...external}>{project.linkText}<span className="sr">: {project.name}</span></a>
    </article>
  );
}

function SkillCard({ skill }: { skill: string }) {
  const places = usedIn(skill);
  return (
    <article className="card">
      <h3>{skill}</h3>
      {places.length
        ? <><p>Where I used it:</p><ul className="tags">{places.map((p) => <li key={p}>{p}</li>)}</ul></>
        : <p>Part of my toolkit.</p>}
    </article>
  );
}

function Skills({ selection, onSelect }: Selectable) {
  const chosen = selection.kind === 'skill' ? selection.id : null;
  return (
    <section id="skills" data-stop={STOP.projects} className="skills">
      <div className="sheet">
        <h2>All skills</h2>
        <dl>
          {SKILL_GROUPS.map((g) => (
            <div key={g.name}>
              <dt>{g.name}</dt>
              <dd>{g.skills.map((s) => {
                const places = usedIn(s);
                return places.length
                  ? <button key={s} aria-pressed={chosen === s} onClick={() => onSelect({ kind: 'skill', id: s })}>{s}</button>
                  : <span key={s}>{s}</span>;
              })}</dd>
            </div>
          ))}
        </dl>
        <p className="used" aria-live="polite">
          {chosen && usedIn(chosen).length ? <><strong>{chosen}</strong> used in: {usedIn(chosen).join(', ')}</> : 'Pick a highlighted skill to see where I used it.'}
        </p>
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
function SceneLabels({ active, selection, onSelect }: Selectable & { active: number }) {
  const off = (stop: number) => (active === stop ? undefined : -1);
  return (
    <div className="labels">
      <a data-anchor="resume" tabIndex={off(STOP.about)} href={LINKS.resume} {...external}>Resume</a>
      <a data-anchor="linkedin" tabIndex={off(STOP.about)} href={LINKS.linkedin} {...external}>LinkedIn</a>
      <a data-anchor="github" tabIndex={off(STOP.about)} href={LINKS.github} {...external}>GitHub</a>
      {PROJECTS.map((p) => (
        <button key={p.id} data-anchor={p.id} tabIndex={off(STOP.projects)} aria-pressed={selection.kind === 'project' && selection.id === p.id} onClick={() => onSelect({ kind: 'project', id: p.id })}>
          {p.id === 'contextualizer' ? 'AI Contextualizer' : p.name}
        </button>
      ))}
    </div>
  );
}
