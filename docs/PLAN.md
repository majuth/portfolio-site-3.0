# Portfolio 3.0 build plan

A scrolling 3D portfolio: Title → About room → Experience road → Projects & skills desk → Contact.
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
- Short bio: backend-leaning engineer working on high-traffic product APIs, with full-stack and Android experience. Final wording is Majuth's.
- New framed diploma on the wall: Toronto Metropolitan University, Computer Science (Honours), 2018 to 2023, Dean's List, 3.7 GPA.
- Course Union Year Rep: 30+ events for 1,000+ students.
- Paper → resume, laptop → LinkedIn, bookshelf → GitHub.

### Experience road, oldest to newest
Four landmarks. Each card shows one or two results, with "More" for the rest.

| Landmark | Role and dates | Lead with | Tags |
|---|---|---|---|
| Ryerson Computing & Communication Services | Full Stack Developer Intern, Jun to Aug 2020 | 10+ Google Workspace scripts, 15+ support pages | JavaScript, Adobe AEM |
| Ontario Ministry (OPS) | Systems Developer Intern, Sep to Dec 2020 | 50+ spreadsheets turned into Power BI statistics | PowerShell, SQL, Power BI |
| | Software Developer Intern, Jan to Apr 2022 | Site speed and API performance up 20%, 12+ UI elements | React, Node.js, Bootstrap |
| TD Bank | Software Engineer Intern, May to Aug 2022 | Reward partner menus in an app with 5+ million Android users | Kotlin, Java, XML, Figma |
| Shopify | Software Engineer Intern, Jan to Aug 2025 | Corruption detection and healing for billions of products | Ruby, Playwright |
| | Software Engineer II, Aug 2025 to now | 20 million daily queries, p95 latency 450ms → 160ms | gRPC, Protobuf, MySQL, GraphQL, Rails |

Shopify is the largest building and the finale. Its second card leads with 450 → 160ms.
The menu has a "Latest role" shortcut straight to it.

### Projects desk

| Desk object | Project | Skill blocks that lift |
|---|---|---|
| Monitor | AI Article Contextualizer: answers questions about articles (RAG) | Python, LangChain, OpenAI API, FAISS, Streamlit |
| Basketball | Basketball Stats: 450+ players, 30 teams | Angular, REST, Bootstrap, HTML, CSS, JavaScript |
| Phone, showing a chat | Slack Bot: commands and chat | Python, Ngrok, REST, Git |

The calculator and course selection projects are not on the new resume. They become small "Earlier work" links.

### Skills
The resume lists more than 40 skills, too many for blocks, especially on phones.

- **Main blocks:** Ruby, Rails, Python, TypeScript, JavaScript, Java, Kotlin, React, Angular, Node.js, MySQL, GraphQL, gRPC, AWS, Docker, LangChain.
- **Project-only blocks** (such as FAISS or Bootstrap) appear when their project is picked.
- **Tapping a block shows where it was used**, e.g. Ruby → Shopify, Kotlin → TD. This matters because no listed project uses Ruby, Rails or gRPC.
- **The full grouped list** sits below as normal text.
- PHP and VS Code are dropped, since they are not on the resume.
- New icons needed include Ruby, Rails, GraphQL, gRPC, AWS, Docker, LangChain, FAISS and Streamlit.

### Contact
A lit mailbox at the end of the road (not yet mocked up): email, LinkedIn, GitHub, resume.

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
  world/places.ts     room, landmarks, desk, mailbox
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
| 5. Projects & skills | Desk, project cards, blocks | Projects lift their skills, blocks show where they were used |
| 6. Contact and polish | Mailbox, transitions, share image, page details | All links work |
| 7. Phones and speed | Quality levels, fallback, real device tests | Section 3 targets are met on a real iPhone and Android phone |
| 8. Go live | Domain switch | majuth.com serves 3.0 over HTTPS |

Phase 1 is a complete, publishable site on its own, so later phases can never leave you without one.
Throwable physics blocks are left out for now. They can follow once speed on phones is proven.

## Status

Phases 1 to 6 are built, plus the quality levels and fallback from phase 7.
Still to do: testing on real phones, a preview deploy, and going live.
