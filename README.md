# portfolio-site-3.0

Majuth's portfolio site, for www.majuth.com. A scrolling 3D world with normal, readable HTML on top.

## Run locally

1. `npm install`
2. `npm start`

## Update the content

Edit `src/content.ts`. All text, links, roles, projects and skills are there.

- **Add a project:** add an entry to `PROJECTS`. Its poster, scroll step, monitor screen and blocks are made for you. For a picture, put a screenshot in `public/images/projects/` and set `image`. Wide screenshots fill the monitor best.
- **Add a skill:** add its name to a group in `SKILL_GROUPS`. A block without a logo shows the name. A new group becomes its own scroll step.

To change the resume, replace `public/Majuth_Resume.pdf`.

## Publish to GitHub Pages

- `npm run deploy:preview` publishes to majuth.github.io/portfolio-site-3.0/
- `npm run deploy` publishes for majuth.com

Both push the built site to the `gh-pages` branch. `public/CNAME` is included in live deploys, so the domain no longer needs re-adding by hand.

Before the first live deploy, remove majuth.com from the 2.0 repo's Pages settings, because a domain can only belong to one repo.

The design and build plan is in [docs/PLAN.md](docs/PLAN.md).
