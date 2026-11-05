# SGT — Sustainability Globe Technology website

Immersive single-page site: one continuous WebGL environment that evolves
**Earth → Energy → Materials → Digital systems → Integrated solutions → Earth**
as the visitor scrolls.

**Stack:** React 19 · Three.js · React Three Fiber · GSAP + ScrollTrigger · Lenis smooth scroll · Motion (Framer Motion) · Vite · TypeScript

---

## Run it

Requires Node 20+.

```bash
npm install
npm run dev            # local dev server → http://localhost:5173
npm run build          # type-check → production build → pre-render HTML → dist/
npm run preview        # serve the production build locally
npm run build:single   # optional: one self-contained HTML file → dist-single/index.html
```

Deploy `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, S3 + CloudFront).
There's no server code.

### GitHub Pages

The repo includes `.github/workflows/deploy.yml`.

1. Push to a GitHub repo on the `main` branch.
2. Go to **Settings › Pages › Source** and choose **GitHub Actions**.

Every push to `main` then builds and publishes the site to `https://<user>.github.io/<repo>/`.
The workflow sets `SITE_URL` to that address. If you use a custom domain, set
`BASE_PATH` to `/` and `SITE_URL` to your domain in the workflow.

## Before going live — replace placeholders

Everything you need to edit is in **`src/content.ts`**:

| Field | Now | Replace with |
|---|---|---|
| `seo.siteUrl` | `https://www.example.com/` | your live domain. Used for the canonical URL, share image, sitemap and structured data. The GitHub Pages workflow sets this automatically. |
| `company.email` | `hello@sgt.example` | your real contact address |
| `company.linkedin` | `linkedin.com/company/` | your company page URL |
| `company.registration` | `Company No. 00000000` | your Companies House number |
| `company.address` | `London, United Kingdom` | your registered location |
| `company.formEndpoint` | empty | a form endpoint (Formspree, Basin, a serverless function…) |

With no `formEndpoint`, the enquiry form validates and then opens the visitor's mail
app with the message pre-filled. Set an endpoint and it POSTs JSON instead
(`name, email, org, message, interests[]`).

All other copy (headlines, capability text, application areas, process steps) lives
in the same file, along with the page title and meta description (`seo`).

Placeholder email, LinkedIn and company-number values are left out of the structured
data automatically. They're included once you replace them.

## Structure

```
scripts/
  vite-seo.ts           ← metadata, JSON-LD, CSP, _headers, robots.txt, sitemap.xml
  prerender.mjs         ← writes the server-rendered page into dist/index.html
src/
  content.ts            ← all copy, company details and SEO settings
  entry-server.tsx      ← build-time render entry (pre-rendering)
  App.tsx               ← page assembly, lazy-loads the 3D engine after first paint
  lib/
    scroll.ts           ← Lenis + ScrollTrigger; maps scroll → a continuous "story" value (0…8)
    store.ts            ← shared state between DOM and WebGL (no React re-renders)
    quality.ts          ← device tiering, WebGL detection, reduced-motion
  components/           ← Nav (glass bar, progress, mobile menu, section rail), Logo,
                          Kinetic (kinetic typography), Magnetic (magnetic buttons), Cursor
  sections/             ← the nine sections, in order
  three/
    Experience.tsx      ← the single fixed <Canvas>; adaptive DPR; scenes mount when near
    Director.tsx        ← per-frame camera fly-through, globe transform, section presence
    layout.ts           ← camera/globe keyframes per section (landscape + portrait)
    Swarm.tsx, shapes.ts← one particle system (5k–16k points) that morphs between 7 formations
    Globe.tsx           ← translucent glass globe, geodesic wireframe, energy-flow arcs, orbits
    Network.tsx         ← infrastructure network for the camera fly-through
    Ecosystem.tsx       ← energy rings / morphing material crystal / digital voxel lattice
    Turbine.tsx         ← digital twin: scan plane (physical→digital), exploded view, simulation layers
    SolutionsNet.tsx    ← interactive systems map (6 applications × 3 dimensions)
    Backdrop.tsx        ← atmospheric lighting that shifts per section
    flow.ts             ← energy-flow line + node shaders
    landmask.ts         ← generated land mask for the globe (npm run landmask)
    loaders.ts          ← GLTF loader pre-wired for Draco + KTX2 + Meshopt
```

## How the scroll story works

`lib/scroll.ts` measures every section and produces `store.story`: an integer while a
section fills the screen, fractional while moving between sections. The 3D scene
interpolates camera keyframes and particle formations from that single number, so
every section transition is continuous and reversible. Tall sections (Ecosystem,
Digital Twins, Solutions, Approach) use CSS `position: sticky` and expose their own
local progress (`store.local[i]`) to scrub their internal animation.

Labels that follow 3D objects (pillars, telemetry tags, the systems-map buttons) are
real DOM elements, positioned each frame by projecting 3D anchors. They stay
accessible and keyboard-focusable.

## Performance

- The first paint is HTML/CSS only. The 3D engine is a separate chunk loaded once the
  browser is idle.
- One canvas, one particle draw call; heavy scenes mount only when the visitor nears them.
- All 3D is procedural, so there are zero model or texture downloads.
- Quality tiers (particle count, DPR) come from device hints, and DPR adapts at runtime
  from measured FPS. Force a tier with `?quality=low|medium|high`.
- `prefers-reduced-motion`: smooth scroll and intro animations are off, ambient
  motion slows almost to a stop, and text appears without kinetic reveals.
- Without WebGL2 the site shows a static SVG globe and stays fully usable.

Approximate gzipped JS: about 160 KB for the initial page and about 265 KB for the
lazy 3D chunk. Most of the 3D chunk is three.js itself, because React Three Fiber
registers the whole library.

## SEO

- **Pre-rendered HTML.** `npm run build` renders the page with React on the server and
  writes the result into `dist/index.html`, then the browser hydrates it. Search
  engines, link previews and visitors without JavaScript get every heading and line of
  copy, not an empty `<div>`.
- **Metadata** comes from `src/content.ts` via `scripts/vite-seo.ts`: the title,
  description, canonical URL, Open Graph and Twitter cards, and `robots`.
- **Structured data (JSON-LD):** `Organization` (name, legal name, services from the
  capability cards, topics, address), `WebSite` and `WebPage`.
- **robots.txt and sitemap.xml** are generated at build time with the correct site URL.
- **Share image:** `public/og-image.jpg` (1200×630). **Icons:** favicon SVG and 32px,
  apple-touch-icon, 192/512 manifest icons, `site.webmanifest`.
- **One `<h1>`**, eight section `<h2>`s, and `<h3>`s for the pillars, capabilities and
  process steps. Sections are labelled by their headings, and company details are in
  `<address>`.
- Without WebGL (or JavaScript), the labels the 3D scene normally positions are shown
  as a readable grid instead.

Lighthouse on the production build: **SEO 100 · Accessibility 100 · Best practices 100.**

After launch, submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## Security

- **Content Security Policy** is set as a `<meta>` tag on every production build.
  Scripts may only come from your own domain, plus a hash of the single one-line inline
  snippet. There's also `object-src 'none'`, `base-uri 'self'` and
  `upgrade-insecure-requests`.
  Setting `company.formEndpoint` adds that origin to `connect-src` automatically.
- **Response headers:** the build writes `dist/_headers` for Netlify and Cloudflare Pages.
  It sets CSP with `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and
  `Cross-Origin-Opener-Policy`, plus long-term caching for hashed assets.
  GitHub Pages can't set custom headers. The meta CSP still applies there, but
  clickjacking protection (`frame-ancestors`) needs a host or CDN that supports headers.
- **No third-party requests.** Fonts are self-hosted (`@fontsource`), so no visitor IP
  addresses go to Google Fonts, which matters for UK/EU GDPR. Model decoders, if you use
  them, are served from `/decoders/` (`npm run copy:decoders`).
- **Enquiry form:** length limits on every field, input trimmed and checked against
  allowed values, a hidden honeypot field and a minimum fill time to stop simple bots,
  no double submits, and requests sent without cookies (`credentials: 'omit'`).
  **Your form endpoint must still validate and rate-limit server-side.** Client-side
  checks are only a first filter.
- No secrets in the code, no `innerHTML`/`eval`, and external links use
  `rel="noopener noreferrer"`. `npm audit` reports 0 vulnerabilities.
  `.gitignore` excludes `.env` files.
- If you add Draco/KTX2-compressed models, add `'wasm-unsafe-eval'` to `script-src` in
  `scripts/vite-seo.ts` (the decoders use WebAssembly).
- For stricter supply-chain control, pin the GitHub Actions in `deploy.yml` to commit
  SHAs instead of version tags.

## Adding Blender assets

The scenes are procedural, but the GLB pipeline is ready:

1. Model in Blender → *File › Export › glTF 2.0 (.glb)*.
2. Copy the decoders once: `npm run copy:decoders`.
3. Compress: `npm run optimize:model -- in.glb public/models/asset.glb`
   (Draco geometry + KTX2 textures via glTF-Transform).
4. Load with `useLoader(GLTFLoader, '/models/asset.glb', configureLoader(gl))` from
   `src/three/loaders.ts`, inside a component wrapped in `<Near index={…}>` in
   `Experience.tsx` so it streams in only when needed.

The digital-twin turbine in `Turbine.tsx` is built from separate parts (tower
segments, nacelle, rotor, blades) so it can scan and explode. A Blender replacement
should keep those as separate named meshes.

## Notes

- The telemetry values in the Digital Twins section are simulated and labelled as such.
- The SGT mark in `components/Logo.tsx` is an original placeholder (globe, meridian,
  orbiting node). Swap in your final logo SVG there.
- Test URL flag: `?snap` turns off scroll smoothing of the 3D story, which is useful for
  automated screenshots.
