# portfolio-site-3.0

Majuth's portfolio site, for www.majuth.com. A scrolling 3D world with normal, readable HTML on top.

## Run locally

1. `npm install`
2. `npm start`

## Update the content

Edit `src/content.ts`. All text, links, roles, projects and skills are there.
To change the resume, replace `public/Majuth_Resume.pdf`. Keep the phone number out of it, since the file is public.

## Publish to GitHub Pages

- `npm run deploy:preview` publishes to majuth.github.io/portfolio-site-3.0/
- `npm run deploy` publishes for majuth.com

Both push the built site to the `gh-pages` branch. `public/CNAME` is included in live deploys, so the domain no longer needs re-adding by hand.

Before the first live deploy, remove majuth.com from the 2.0 repo's Pages settings, because a domain can only belong to one repo.

The design and build plan is in [docs/PLAN.md](docs/PLAN.md).
