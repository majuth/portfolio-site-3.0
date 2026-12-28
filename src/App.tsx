import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ABOUT, LINKS, MENU, PERSON, PROJECTS, ROLES, SKILL_GROUPS, STOP } from './content';
import { measureFills, measureHolds, measurePins, measureScreen, measureSteps, stopAt, wayAt } from './scroll';
import type { Hold } from './scroll';
import type { Stage } from './world/stage';

const external = { target: '_blank', rel: 'noreferrer' };

const TOUCH = matchMedia('(pointer: coarse)').matches;

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [active, setActive] = useState(0);
  const [has3d, setHas3d] = useState<boolean | null>(null);

  useEffect(() => {
    let holds: Hold[] = [];
    let steps: ReturnType<typeof measureSteps> = [];
    let pins: ReturnType<typeof measurePins> = [];
    let bars: HTMLElement[] = [];
    let fills = (_: number): number[] => [];
    let cancelled = false;
    const onScroll = () => {
      const position = stopAt(holds, window.scrollY);
      setActive(Math.round(position));
      stage.current?.goTo(position, wayAt(holds, window.scrollY));
      if (!gliding) gliding = requestAnimationFrame(glide);
      // Set directly, so the progress bars can follow every pixel without re-rendering.
      const filled = fills(window.scrollY);
      for (const el of bars) set(el, '--fill', `${(filled[Number(el.dataset.fill)] * 100).toFixed(1)}%`);
    };
    // The cards, and on touch screens every section, ease towards the scroll position on each frame.
    // Phones scroll the page on their own clock, so following scroll events directly looks jittery.
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let gliding = 0, last = 0, eased = window.scrollY, latest = eased;
    const glide = (now: number) => {
      const goal = window.scrollY, gap = Math.abs(goal - eased);
      // Jumps from the menu go straight there.
      const done = still.matches || gap < 0.2 || Math.abs(goal - latest) > window.innerHeight * 1.2;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      eased = done ? goal : eased + (goal - eased) * (1 - Math.exp(-dt * 18));
      latest = goal;
      place();
      last = done ? 0 : now;
      gliding = done ? 0 : requestAnimationFrame(glide);
    };
    const place = () => {
      for (const { el, at } of steps) set(el, '--at', at(eased).toFixed(4));
      for (const { el, at } of pins) set(el, '--y', `${at(eased).toFixed(2)}px`);
    };
    const set = (el: HTMLElement, name: string, value: string) => { if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value); };
    const measure = () => {
      measureScreen();
      holds = measureHolds();
      steps = measureSteps();
      if (TOUCH) pins = measurePins();
      fills = measureFills(MENU.map((m) => m.id));
      bars = [...document.querySelectorAll<HTMLElement>('[data-fill]')];
      onScroll();
      place();
    };
    // Fixed sections do not scroll into view by themselves when a link in them gets focus.
    const onFocus = (e: FocusEvent) => {
      const section = (e.target as HTMLElement).closest<HTMLElement>('section:not([data-steps])');
      if (!TOUCH || !section) return;
      const { top, bottom } = section.getBoundingClientRect();
      if (top > 1 || bottom < window.innerHeight * 0.9) window.scrollTo({ top: section.offsetTop + 1, behavior: 'instant' });
    };
    // Section heights change when fonts load or "More" is opened.
    const observer = new ResizeObserver(measure);
    observer.observe(document.querySelector('main')!);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    document.addEventListener('focusin', onFocus);

    // Loaded separately so the text never waits for the 3D code.
    import('./world/stage')
      .then(({ createStage }) => createStage(canvas.current!, fade.current!, {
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
      cancelAnimationFrame(gliding);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      document.removeEventListener('focusin', onFocus);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  return (
    <div className={has3d === false ? 'app flat' : has3d ? `app ready${TOUCH ? ' touch' : ''}` : 'app'}>
      <a className="skip" href="#about">Skip to content</a>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={fade} className="fade" aria-hidden="true" />
      <Header active={active} />
      <main>
        <Title />
        <About />
        {ROLES.map((role, i) => <RoleSection key={role.id} index={i} />)}
        <Projects active={active} />
        <Skills active={active} />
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
      <div className="progress" aria-hidden="true">{MENU.map((m, i) => <i key={m.id} data-fill={i} />)}</div>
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
          <a key={m.id} href={`#${m.id}`} aria-current={i === current ? 'true' : undefined}><span>{m.label}</span><i data-fill={i} /></a>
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

/** A pinned scene whose cards change as you scroll. All cards stay in the page for keyboards and screen readers. */
function Steps({ id, title, first, active, cards }: { id: string; title: string; first: number; active: number; cards: { key: string; body: ReactNode }[] }) {
  const section = useRef<HTMLElement>(null);
  const current = Math.min(cards.length - 1, Math.max(0, active - first));
  // Tabbing to a link in another card scrolls to that card.
  const reveal = (i: number) => {
    const el = section.current!;
    if (i === current || el.closest('.flat')) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + (el.offsetHeight / cards.length) * i + 1);
  };
  return (
    <section ref={section} id={id} data-stop={first} data-steps={cards.length} className={`steps ${id}`} style={{ '--steps': cards.length } as CSSProperties}>
      <div className="pin">
        <div className="copy"><h2>{title}</h2></div>
        <div className={`panel left-${Math.min(2, cards.length - 1 - current)}`}>
          {cards.map((card, i) => (
            <article key={card.key} className={i === current ? 'card on' : 'card'} style={{ zIndex: cards.length - i, '--i': i } as CSSProperties} onFocus={() => reveal(i)}>
              {card.body}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const Projects = ({ active }: { active: number }) => (
  <Steps id="projects" title="Projects" first={STOP.projects} active={active} cards={PROJECTS.map((p) => ({ key: p.id, body: <>
    <h3>{p.name}</h3>
    <p>{p.description}</p>
    <ul className="tags on-blocks">{p.skills.map((s) => <li key={s}>{s}</li>)}</ul>
    <a className="more" href={p.url} {...external}>{p.linkText}<span className="sr">: {p.name}</span></a>
  </> }))} />
);

const Skills = ({ active }: { active: number }) => (
  <Steps id="skills" title="Skills" first={STOP.skills} active={active} cards={SKILL_GROUPS.map((g) => ({ key: g.name, body: <>
    <h3>{g.name}</h3>
    <ul className="tags on-blocks">{g.skills.map((s) => <li key={s}>{s}</li>)}</ul>
  </> }))} />
);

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
