# SGT website redesign

## Company logo

The approved interlocking S/globe identity is integrated across all pages. The header uses `public/assets/sgt-compact-colour.svg` for legibility at small sizes; the footer uses `public/assets/sgt-primary-reverse.svg` on navy. Browser icons use `sgt-icon.svg` and `favicon.ico`, with `apple-touch-icon.png` for touch devices. All SVG lettering is outlined. The existing page content and section layout are retained.

Nine static HTML pages for Sustainability Globe Technologies Ltd, including website privacy information. Layout follows the reference site's hierarchy: conventional navigation, company introduction, service cards, service detail sections, application areas, research and contact.

## Edit content

Edit `generate_site.py`, `extended_content.py`, `lca_content.py` and `interactive_graphics.py`, then run `python generate_site.py`. Styling and browser interactions are in `public/assets/site.css` and `public/assets/site.js`.

## Enquiry contact

The owner-confirmed enquiry email is udy@sglobetech.co.uk. The contact form now sends enquiries to `/api/enquiry` (a Vercel function in `api/enquiry.js`), which checks them with Cloudflare Turnstile, applies per-connection and site-wide hourly limits, stores them in Supabase (London) and emails an alert to SGT plus an automatic confirmation to the visitor from a dedicated Microsoft 365 website mailbox. Visitors can still download or copy a brief without sending it. If sending fails, the page offers a prepared email draft instead. See `SETUP.md` in the project root.

## Deployment

The site is deployed to Vercel from the project root: `vercel.json` serves `public/` and runs `api/enquiry.js`. Setup steps are in `SETUP.md`. The pages in `public/` still work on any static host, but the Send enquiry button needs the `/api/enquiry` function.

## Content basis

- Existing SGT website: https://www.sglobetech.co.uk/ (reviewed 13 December 2026).
- Reference layout: https://pyromaxengineering.com/ (reviewed 13 December 2026). No company copy or branding reused.
- SGT website content draft in the user's workspace dated 4 December 2026.
- Registered company details: https://find-and-update.company-information.service.gov.uk/company/SC908278 (checked 13 December 2026).
- Photographs: Unsplash, used as illustrative stock images, not SGT staff or premises. Source URLs listed in `ASSETS.md`.

Founder experience is identified as experience from previous roles. No client logos, testimonials, fabricated company commissions, performance results or product inventory are included.

## Expanded business scope

The owner requested robotics, digital twins, quality assurance and productivity consultancy, custom operational management software, fire safety system development in collaboration with Pyromax Engineering Solution, and a strategic focus on recycling technologies and products made from recycled materials. These are reflected across the homepage, services, applications, research, enquiry options and the dedicated Recycling page.

Development-stage technologies and products are described as under development. The site makes no claims about launched robots, released software platforms, available recycled products, certification or guaranteed productivity or environmental gains. The Pyromax link and collaboration description follow the owner’s instructions; project responsibilities are agreed individually.

To regenerate the pages, run `python source/generate_site.py` from the project root. It writes straight into `public/`.

## Customer clarity review

The homepage now states the business offer in customer terms. The Services page groups the service areas into LCA, carbon and circular materials; engineering and operational improvement; and digital systems and technology development. Summary tables explain what a customer can commission and link to the detailed scopes. The owner-confirmed customer enquiry email appears on the Contact page and in the footer.

## LCA and carbon hierarchy

Life Cycle Assessment (LCA) and carbon footprint reduction have a dedicated `lca-carbon.html` page. The homepage retains its broader engineering and technology positioning, with a brief LCA mention in the recycling section. Recycling and recycled-material products sit beneath that theme, with `recycling.html` retained and linked back to its parent.

The composites energy-and-LCA software is described as a prototype in development, building on the founder’s MSI EnergyLCA experience. Intended features describe a development direction, not a released product. No funding award to SGT, IP transfer, live integration capability, verified savings or certification is claimed. The website does not reproduce project datasets, industrial results, commercial budgets or partner responsibilities.

Source context: owner instructions on 13 December 2026; MSI Energy Initial Data Report (6 October 2026); draft MSI meeting minutes; Project Aims, Plan, Milestones, Deliverables and Risk Log brief. LCA method references are the ISO 14040 overview and GHG Protocol Product Standard pages linked from the LCA page.

When regenerating from the ZIP, keep `lca_content.py` alongside `generate_site.py` and `extended_content.py`.

## Homepage preference

Following the owner’s correction, the homepage has been restored to the version before the LCA-led headline change: Practical engineering / A more sustainable future, the original three business areas, section order and nine service cards. Its recycling section includes a short LCA/carbon sentence and links to the related content on the dedicated LCA page. The LCA studies, composites software prototype and recycling hierarchy remain on the detailed pages.

## LCA within the existing homepage section

The existing third business area is now labelled LCA, Recycling & Products. Its associated homepage section and service card cover LCA studies and carbon reduction, customised LCA verification software development, and recycling technologies/product concepts. The Practical engineering homepage headline, layout, other business areas and nine-card arrangement are retained. The requested software work is listed within this homepage section as a development area. Other published page content is retained.

## Interactive engineering image

The original homepage headline, copy and section order are retained. The engineering concept image has a brief introductory zoom and a single scan animation, with three clickable desktop labels linking technology development, quality/productivity, and LCA/circular-material services. The three existing business-strip items use the same destinations and remain available on narrow screens. Reduced-motion preferences disable the visual effects. No ongoing animation or external calls are required. The Selected publications block and its Research-page cross-link were removed at the owner’s request. Public access settings are unchanged.


## Interactive diagram and visual polish

Large recycling-cycle graphics are enhanced in the existing page positions with selectable recovery, reprocessing and product-development stages. Visitors can read an explanation and follow a service link for each stage. An optional Play/Pause cycle control advances the stages; playback stops when the figure is out of view or the page is hidden. Reduced-motion preferences keep selection manual. On narrow screens the same stages use a vertical layout for readability. Thumbnails retain the original illustration.

`interactive_graphics.py` supplies the server-rendered component. `public/assets/interactions.css` and `interactions.js` provide progressive enhancement, card hover/focus feedback and brief, once-only arrival effects for existing service/feature cards. Content is not hidden by default. Without JavaScript, the initial stage, service link and a short fallback explanation remain available.

The LCA prototype priorities now explicitly include customised verification tools for input checks, traceable assumptions and consistent scenario comparisons. This remains a development scope. The hero, navigation, page/section order, publication removal and private access are retained.
