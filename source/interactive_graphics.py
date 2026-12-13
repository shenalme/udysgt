"""Small, accessible enhancements for the existing SGT page structure."""
import re
from html import escape

STAGES = [
    ('recovery', 'Material recovery', 'Understand the stream',
     'Understand the material stream',
     'Review the source, composition and variation of a material stream to define recovery options.',
     'Explore recycling development', 'recycling.html'),
    ('reprocessing', 'Reprocessing', 'Compare process routes',
     'Compare reprocessing routes',
     'Assess process feasibility, energy needs and recovered-material quality against the intended use.',
     'View recycling development support', 'services.html#recycling'),
    ('products', 'Product development', 'Prototype and evaluate',
     'Develop and test product concepts',
     'Define a candidate application, prototype the material and plan tests of performance and manufacturability.',
     'Discuss a product concept', 'contact.html?service=recycling'),
]

def recycling_cycle(identity):
    buttons = ''.join(
        f'<button type="button" class="cycle-stage cycle-stage-{key}" data-cycle-step="{key}" '
        f'aria-pressed="{"true" if i == 0 else "false"}" aria-controls="{identity}-detail" '
        f'data-heading="{escape(heading, quote=True)}" data-description="{escape(description, quote=True)}" '
        f'data-link-label="{escape(link_label, quote=True)}" data-link="{url}" disabled>'
        f'<strong>{title}</strong><span>{short}</span></button>'
        for i, (key, title, short, heading, description, link_label, url) in enumerate(STAGES)
    )
    return f'''<figure class="cycle-explorer" data-cycle data-current="recovery" data-playing="false" aria-labelledby="{identity}-title">
<div class="cycle-heading"><div><p class="cycle-kicker">RECYCLING &amp; PRODUCT DEVELOPMENT</p><h3 id="{identity}-title">From recovered material to product.</h3><p class="cycle-hint">Select a stage to explore.</p></div><button type="button" class="cycle-play" data-cycle-play aria-pressed="false" hidden>Play cycle</button></div>
<div class="cycle-canvas"><svg class="cycle-connections" viewBox="0 0 600 360" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><marker id="{identity}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 L8 5 L1 9" fill="none" stroke="#a6e6cf" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker></defs><path class="cycle-route" data-cycle-path="recovery" d="M202 48 C302 6 424 32 471 103" marker-end="url(#{identity}-arrow)"/><path class="cycle-route" data-cycle-path="reprocessing" d="M491 190 C481 256 429 299 385 311" marker-end="url(#{identity}-arrow)"/><path class="cycle-route" data-cycle-path="products" d="M208 298 C98 258 87 145 141 78" marker-end="url(#{identity}-arrow)"/></svg><div class="cycle-centre" aria-hidden="true"><span>RECOVERED</span><strong>MATERIALS</strong></div>{buttons}</div>
<div class="cycle-detail" id="{identity}-detail" data-cycle-detail aria-live="polite" aria-atomic="true"><h4 data-cycle-heading>{STAGES[0][3]}</h4><p data-cycle-description>{STAGES[0][4]}</p><a data-cycle-link href="{STAGES[0][6]}">{STAGES[0][5]}</a></div>
<figcaption class="cycle-caption">Concept in development · Environmental benefits assessed through LCA.</figcaption><noscript><p class="cycle-fallback">Reprocessing compares process routes and material quality. Product development connects prototyping with performance testing. Explore the development service for more information.</p></noscript></figure>'''

def enhance_figures(body, page_name):
    count = 0
    def replace(match):
        nonlocal count
        # Small thumbnails remain inside their existing service-card links.
        if 'width="720"' in match.group(0):
            return match.group(0)
        count += 1
        identity = re.sub(r'[^a-z0-9-]', '-', page_name.lower()) + '-cycle-' + str(count)
        return recycling_cycle(identity)
    return re.sub(r'<img\b[^>]*src="assets/circular-materials\.svg"[^>]*>', replace, body)
