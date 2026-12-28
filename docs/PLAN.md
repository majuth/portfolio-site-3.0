# Portfolio 3.0 build plan

A scrolling 3D portfolio: Title → About room → Experience road → Projects desk → Skills blocks → Contact.
It is a static site, published to GitHub Pages with `npm run deploy`, the same way as 2.0.

![Storyboard](images/storyboard.png)

The images are the visual target. Their text predates the December 2026 resume, so **this document wins wherever they differ**.

## 1. Decisions

| Topic | Decision | Why |
|---|---|---|
| Repo | New `portfolio-site-3.0` repo | 2.0 stays intact and live until 3.0 is ready |
| Hosting | GitHub Pages, `gh-pages` branch, majuth.com | Same as 2.0, no server |
| Build tool | Vite + React + TypeScript | Create React App is deprecated |
| 3D | Three.js directly, loaded after the text | The mockup scenes could be reused, and it is a smaller download than React Three Fiber |
| Scroll | About 40 lines in `src/scroll.ts` | Only one scroll value is needed, so GSAP was not |
| Styling | One plain CSS file, Google Sans | Small enough not to need Tailwind |
| 3D models | Built in code from simple shapes, as in the mockups | No model files to download |
| Text | Real HTML over the 3D canvas | Readable by search engines and screen readers |

## 2. Content, from the new resume

All of it lives in one file, `src/content.ts`, so future updates never touch the 3D code.

### Title
- **Majuth Kira**, Software Engineer
- The employer line ("at Shopify") is a single optional value, easy to change or remove.

### About room
- Short bio: current role and team at Shopify, based in Toronto, interested in the wider tech industry.
- New framed diploma on the wall: Toronto Metropolitan University, Computer Science (Honours), 2018 to 2023, Dean's List, 3.7 GPA.
- Paper → resume, laptop → LinkedIn, bookshelf → GitHub.

### Experience road, newest to oldest
Four landmarks. Each card shows one or two results, with "More" for the rest.

| Landmark | Role and dates | Lead with | Tags |
|---|---|---|---|
| Shopify | Software Engineer II, Aug 2025 to now | 20 million daily queries, p95 latency 450ms → 160ms | gRPC, Protobuf, MySQL, GraphQL, Rails |
| | Software Engineer Intern, Jan to Aug 2025 | Corruption detection and healing for billions of products | Ruby, Playwright |
| TD Bank | Software Engineer Intern, May to Aug 2022 | Reward partner menus in an app with 5+ million Android users | Kotlin, Java, XML, Figma |
| Ontario Ministry (OPS) | Software Developer Intern, Jan to Apr 2022 | Site speed and API performance up 20%, 12+ UI elements | React, Node.js, Bootstrap |
| | Systems Developer Intern, Sep to Dec 2020 | 50+ spreadsheets turned into Power BI statistics | PowerShell, SQL, Power BI |
| Ryerson Computing & Communication Services | Full Stack Developer Intern, Jun to Aug 2020 | 10+ Google Workspace scripts, 15+ support pages | JavaScript, Adobe AEM |

Shopify is the largest building and the first stop. Its first card leads with 450 → 160ms.

### Projects desk

A large monitor on a desk, with skill blocks in front. The scene stays put while scrolling steps through the projects: each one fills the monitor, shows its card and brings the blocks it was built with.

- Projects: AI Article Contextualizer, Basketball Stats, Slack Bot, Course Selection Site, Android Calculator.
- Nothing needs clicking except the link on each card.
- Any number of projects fits, since each one is just another scroll step.
- The posters that used to hang above the desk were removed once projects stopped being clickable.

### Skills blocks

Skills have their own stop. Scrolling swaps the blocks through Languages, Frameworks, Data and APIs, Tools, and Practices.

- Bigger groups get smaller blocks, so new skills fit without layout work.
- PHP and VS Code are dropped, since they are not on the resume.

### Contact
A lit mailbox at the end of the road (not yet mocked up): email, LinkedIn, GitHub, resume.

### Cues to keep scrolling
- **Filling progress:** the bar at the top on phones, or the current dot on desktop, fills with every bit of scrolling.
- **Stacked cards:** in Projects and Skills, the next cards peek out below. The top one slides up with the page, and the last card has nothing under it.
- **Lanterns:** driven only by scrolling, one by one, and they go out again on the way back. The title lights the whole road; each role lights the way to the next. With reduced motion they are always lit.
- **Scroll distance:** moving between stops takes one screen of scrolling. Every stop also pauses, pinned in place: 60% of a screen, or a full screen for each role (`min-height` in `styles.css`; 100vh of it is the move).
- **Touch screens:** sections are placed by code instead of `position: sticky`, which shakes in Safari on iPhone as content locks into place.

## 3. How it works

```
src/
  content.ts          all text, links, skills
  App.tsx             every page section, the menu and the labels
  scroll.ts           turns scroll position into a camera stop
  styles.css          all styling, including phone and no-3D layouts
  icons.ts            skill logos (Simple Icons, CC0)
  world/layout.ts     where things are, and camera framing for desktop and phone
  world/scenery.ts    sky, road, lanterns, trees, mountains
  world/lanterns.ts   lanterns that light the way ahead
  world/places.ts     room, landmarks, desk, mailbox
  world/screens.ts    what the monitor shows for each project
  world/blocks.ts     skill blocks
  world/stage.ts      renderer, camera movement, clicks
public/               CNAME, resume, icons, share image
```

- One fixed canvas sits behind normal page sections. Scrolling moves the camera between saved stops.
- Each stop has separate desktop and phone framing, as in the mockups.
- Title → About is a fade, because the room is off the road. About → Experience is a camera move.
- Scrolling is never hijacked. The menu, browser search and keyboard all work normally.

### Phones and accessibility
- Interactions are scroll and tap only. Every 3D object also has a normal button or link.
- The 3D code loads after the title text, so the name shows immediately.
- Phones get lower resolution, fewer trees and simpler shadows. Rendering pauses when nothing moves.
- Reduced-motion users get cuts between still views. Devices without WebGL get a normal page with the same content.

### Targets
- Name and title visible within 2 seconds on a mid-range phone on 4G
- About 60 fps on a laptop, at least 30 fps on a mid-range phone
- Under 1 MB compressed for the first full load
- Lighthouse: 95+ accessibility, 80+ mobile performance

## 4. Publishing

Same command as 2.0:

```json
"predeploy": "npm run build",
"deploy": "gh-pages -d dist"
```

- Vite builds to `dist`, not `build`.
- `public/CNAME` contains `majuth.com`, so deploys stop removing the domain. In 2.0 it was re-added by hand.
- **Preview:** publish first to `majuth.github.io/portfolio-site-3.0/`, without the CNAME and with Vite's `base` set to that path.
- **Go live:** remove the domain from the 2.0 repo's Pages settings, add it to 3.0, then deploy with `base: "/"` and the CNAME. Expect a short gap while GitHub switches over and issues HTTPS.
- **Undo:** move the domain back to 2.0, which stays published.

## 5. Build order

| Phase | Work | Done when |
|---|---|---|
| 1. Foundation | Repo, Vite, content file, every section as plain HTML, preview deploy | The full resume content is readable on the preview link, on a phone, with no 3D |
| 2. World and camera | Sky, terrain, road, camera stops, menu, progress bar | You can scroll through every stop on desktop and phone |
| 3. Title and About | Opening scene, room, diploma, links | Matches mockups 1 and 2 |
| 4. Experience | Four landmarks, six role cards | Every role is reachable by scroll, menu and keyboard |
| 5. Projects & skills | Desk, project cards, blocks | Scrolling steps through every project and skill group |
| 6. Contact and polish | Mailbox, transitions, share image, page details | All links work |
| 7. Phones and speed | Quality levels, fallback, real device tests | Section 3 targets are met on a real iPhone and Android phone |
| 8. Go live | Domain switch | majuth.com serves 3.0 over HTTPS |

Phase 1 is a complete, publishable site on its own, so later phases can never leave you without one.
Throwable physics blocks are left out for now. They can follow once speed on phones is proven.

## Status

Phases 1 to 6 are built, plus the quality levels and fallback from phase 7.
Still to do: testing on real phones, a preview deploy, and going live.
