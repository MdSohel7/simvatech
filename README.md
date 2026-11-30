# SimvaTech

Source of [simvatech.com](https://simvatech.com): free interactive labs, tools and lessons for electronics and electrical power engineering.

- `src/pages/` – page content (one folder per page)
- `src/assets/` – shared CSS, JavaScript, fonts and images
- `build.py` – wraps every page in the shared header, menu and footer and writes the finished site to `dist/`

Build: `python3 build.py` writes the finished site to `dist/`. The built `dist/` folder is committed and served by Cloudflare Workers static assets (`wrangler.jsonc`), so no build step is needed.

Fonts: Inter and Space Grotesk, SIL Open Font License 1.1 (see `src/assets/fonts/`).
