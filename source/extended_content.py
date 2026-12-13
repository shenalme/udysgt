"""Owner-supplied service and development priorities, 13 December 2026."""
from lca_content import LCA_SERVICE_GROUPS

SERVICE_SUMMARY_GROUPS = LCA_SERVICE_GROUPS

NEW_SERVICES = [
    {
        'id': 'recycling',
        'category': 'LCA & carbon · Recycling development',
        'title': 'Recycling Technologies & Recycled Products',
        'image': 'circular-materials.svg',
        'alt': 'Conceptual cycle linking material recovery, reprocessing and new product development',
        'short': 'Develop recycling processes and turn recovered materials into useful new products.',
        'intro': 'Within our life cycle assessment and carbon reduction work, we are developing recycling technologies and products made from recycled materials.',
        'bullets': [
            'Assess candidate waste streams and material-recovery options',
            'Develop and evaluate recycling and reprocessing routes',
            'Characterise recovered materials and assess manufacturing suitability',
            'Design, prototype and test products using recycled materials',
        ],
        'outputs': 'A recycling-feasibility study, a development trial plan, a material evaluation or a product prototype and testing plan.',
        'audience': 'Manufacturers, material suppliers, recycling businesses and research partners interested in material recovery and product development.',
        'status': 'Strategic development',
        'focus_heading': 'Development focus',
        'output_heading': 'Planned development outputs',
        'note': '<p class="note">Technologies and products are under development. Specifications, performance evidence and availability will be confirmed as the work progresses.</p><a class="text-link detail-extra" href="lca-carbon.html#recycling">Explore recycling within LCA & carbon</a>',
    },
    {
        'id': 'robotics',
        'category': 'Robotics & automation',
        'title': 'Robotics & Automation Development',
        'image': 'engineering.jpg',
        'alt': 'Engineer working with automated manufacturing equipment',
        'short': 'Develop robotic and automated approaches to defined manufacturing and operational tasks.',
        'intro': 'We are developing robotic technologies and automation concepts around practical engineering and operational needs.',
        'bullets': [
            'Define the task, operating environment and technical requirements',
            'Assess automation feasibility and develop system concepts',
            'Plan prototype development, control and systems integration',
            'Evaluate prototypes against agreed performance and safety requirements',
        ],
        'outputs': 'A requirements brief, an automation-feasibility study, a system concept or a prototype development and evaluation plan.',
        'audience': 'Manufacturers and organisations exploring robotics for a specific process or operational task.',
        'status': 'Technology development',
        'focus_heading': 'Development focus',
        'output_heading': 'Development outputs',
        'note': '<p class="note">Robotic technologies are a development area. The prototype scope, testing and route to implementation are agreed for each project.</p>',
    },
    {
        'id': 'quality',
        'category': 'Quality & operational improvement',
        'title': 'Quality Assurance & Productivity Consultancy',
        'image': 'collaboration.jpg',
        'alt': 'People reviewing work together around a table',
        'short': 'Review quality practices and production workflows, then plan measurable improvements.',
        'intro': 'We help organisations understand where quality issues, process variation and inefficient working affect their operations.',
        'bullets': [
            'Review quality procedures, records and process controls',
            'Investigate defects, nonconformities and root causes',
            'Map workflows and identify bottlenecks, rework and waste',
            'Define productivity measures and prioritised improvement actions',
        ],
        'outputs': 'A quality or process review, a root-cause assessment, an improvement plan or a performance-measurement framework.',
        'audience': 'Manufacturing and operational teams seeking more consistent quality and improved productivity.',
        'note': '<p class="note">Improvement objectives and measures are agreed against the organisation’s starting position and operating requirements.</p>',
    },
    {
        'id': 'software',
        'category': 'Custom software development',
        'title': 'Custom Operational Management Software',
        'image': 'operations-concept.svg',
        'alt': 'Illustrative software concept showing work planning, quality reviews and safety actions',
        'short': 'Develop software around your workflows, records, reporting and management needs.',
        'intro': 'We scope and develop operational management software customised to the way an organisation works.',
        'bullets': [
            'Map workflows and agree user roles and software requirements',
            'Develop tools for work planning, task tracking and reporting',
            'Bring quality records, inspections and corrective actions into agreed workflows',
            'Scope connections with existing systems and phased implementation',
        ],
        'outputs': 'A requirements specification, a workflow design, a software prototype or a scoped development and implementation package.',
        'audience': 'Organisations needing operational software tailored to their processes rather than a standard workflow.',
        'focus_heading': 'A custom scope can include',
        'note': '<p class="note">Fire safety management workflows can be developed collaboratively with <a href="https://pyromaxengineering.com/" target="_blank" rel="noopener">Pyromax Engineering Solution</a>, with specialist input and project responsibilities agreed at scoping.</p>',
    },
    {
        'id': 'fire-safety',
        'category': 'Collaboration with Pyromax',
        'title': 'Collaborative Fire Safety Systems',
        'image': 'operations-concept.svg',
        'alt': 'Conceptual operational management interface, including safety-action workflows',
        'short': 'Develop fire safety systems and management tools collaboratively with Pyromax Engineering Solution.',
        'intro': 'We work collaboratively with Pyromax Engineering Solution on fire safety system development, connecting technology development with specialist fire engineering input.',
        'bullets': [
            'Define the operational problem and fire safety system requirements',
            'Develop concepts for software and operational-system integration',
            'Scope inspection, maintenance, action tracking and reporting tools',
            'Agree specialist reviews, evaluation and implementation responsibilities',
        ],
        'outputs': 'A jointly scoped requirements brief, a system concept, a management-tool prototype or a development and evaluation plan.',
        'audience': 'Organisations exploring coordinated fire safety systems and supporting operational management tools.',
        'status': 'Collaborative development',
        'focus_heading': 'Collaborative development scope',
        'note': '<p class="note">The technical scope, partner contributions, specialist reviews and responsibilities are agreed for each project.</p><a class="text-link detail-extra" href="https://pyromaxengineering.com/" target="_blank" rel="noopener">Visit Pyromax Engineering Solution</a>',
    },
]



PYROMAX_SECTION = '''
<section class="section partner-section"><div class="wrap partner-layout"><div>
<p class="eyebrow">COLLABORATIVE FIRE SAFETY DEVELOPMENT</p>
<h2>Technology development.<br>Specialist fire engineering input.</h2>
<p class="lead">Working collaboratively with Pyromax Engineering Solution.</p>
<p>Our collaboration focuses on developing fire safety systems and supporting management tools, including custom software for agreed inspection, maintenance and action-tracking workflows.</p>
<p>Technical requirements, partner contributions and specialist reviews are agreed around each project.</p>
<div class="button-row"><a class="button button-border" href="services.html#fire-safety">Explore fire safety collaboration</a><a class="text-link partner-link" href="https://pyromaxengineering.com/" target="_blank" rel="noopener">Visit Pyromax</a></div>
</div><aside class="partner-summary"><p class="eyebrow light">SGT + PYROMAX</p><h3>Connected systems.<br>Clear responsibilities.</h3><ul><li>Fire safety system development</li><li>Custom management tools</li><li>Project-specific technical review</li></ul></aside></div></section>
'''

DEVELOPMENT_THEMES = '''
<section class="section section-tint"><div class="wrap"><p class="eyebrow">TECHNOLOGY DEVELOPMENT PRIORITIES</p>
<h2>Engineering programmes we are building</h2>
<div class="development-grid">
<article class="plain-feature"><h3>LCA, recycling & recycled products</h3><p>Use life cycle and carbon assessments to evaluate recycling routes and guide recovered-material product development.</p><a class="text-link" href="lca-carbon.html#recycling">Explore LCA & circular materials</a></article>
<article class="plain-feature"><h3>Robotics & automation</h3><p>Develop robotic concepts and prototype programmes around clearly defined operational tasks.</p><a class="text-link" href="services.html#robotics">Explore robotics development</a></article>
<article class="plain-feature"><h3>Digital twins</h3><p>Connect models and relevant operational data to study behaviour and support engineering decisions.</p><a class="text-link" href="services.html#modelling">Explore digital twin development</a></article>
<article class="plain-feature"><h3>Operational management software</h3><p>Create software around agreed workflows for planning, quality, reporting and safety management.</p><a class="text-link" href="services.html#software">Explore custom software</a></article>
</div></div></section>
'''

RECYCLING_SECTIONS = '''
<section class="section"><div class="wrap research-split"><div>
<p class="eyebrow">WITHIN OUR LCA & CARBON WORK</p><h2>Connect material recovery<br>with product development.</h2>
<p class="lead">SGT is working to develop recycling technologies and introduce useful products made from recycled materials.</p>
<p>Recycling technology development sits within our wider life cycle assessment and carbon reduction work. We connect recovery processes, material evaluation, manufacturing and product design, and assess their trade-offs together.</p>
<p>We start with the available material and the intended application, then define the processing, testing and development needed to connect them.</p>
<p class="development-note">Technologies and products are under development. Specifications, performance evidence and availability will be confirmed as work progresses.</p>
</div><img src="assets/circular-materials.svg" alt="Conceptual cycle of material recovery, reprocessing and new product development" width="1200" height="850" loading="lazy"></div></section>
<section class="section section-tint"><div class="wrap"><p class="eyebrow">WHAT WE ARE DEVELOPING</p><h2>From recovered material to a useful product</h2><div class="three-grid">
<article class="plain-feature"><h3>Recycling technologies</h3><p>Assess candidate waste streams and develop recovery and reprocessing routes suited to the material and intended use.</p></article>
<article class="plain-feature"><h3>Recovered-material applications</h3><p>Evaluate material properties, processing behaviour and consistency to understand where a recovered material could be used.</p></article>
<article class="plain-feature"><h3>Products from recycled materials</h3><p>Develop product concepts and prototypes, then assess performance, manufacturability and the evidence needed for introduction.</p></article>
</div></div></section>
<section class="section"><div class="wrap"><p class="eyebrow">A PRACTICAL DEVELOPMENT ROUTE</p><h2>Build the evidence at each stage</h2><ol class="steps">
<li><h3>Identify</h3><p>Understand the material stream, source, variation and intended product opportunity.</p></li>
<li><h3>Recover</h3><p>Assess recovery and reprocessing approaches against technical and resource requirements.</p></li>
<li><h3>Evaluate</h3><p>Characterise the recovered material and compare it with application needs.</p></li>
<li><h3>Prototype</h3><p>Design and make trial products or components using the selected material and process.</p></li>
<li><h3>Validate</h3><p>Test the result and define the work needed before product introduction.</p></li>
</ol></div></section>
<section class="section section-tint"><div class="wrap narrow"><p class="eyebrow">DEVELOP WITH US</p><h2>Bring a material stream,<br>a product need or a research question.</h2>
<p>We welcome discussions with manufacturers, material suppliers, recycling businesses, universities and research organisations interested in developing recycling technologies or products made from recycled materials.</p>
<p>Useful starting information includes the material source, available quantities, known properties, the proposed application and the main technical challenges. Energy use, cost, performance and environmental trade-offs can be evaluated within an agreed scope.</p>
<a class="button button-border" href="contact.html?service=recycling">Discuss a recycling or product development project</a>
</div></section>
'''

EXPANDED_APPLICATIONS = [
    ('recycling', 'Recycling & recycled-material products', 'circular-materials.svg',
     'Connect a material-recovery opportunity with a practical product-development route.',
     'A manufacturer exploring how a recovered material could be reprocessed into a new product.',
     ['Recycling and reprocessing feasibility', 'Recovered-material evaluation', 'Product concepts, prototypes and test plans'], 'recycling'),
    ('automation', 'Robotics & automated operations', 'engineering.jpg',
     'Define a task that could benefit from robotics, then plan a focused development programme.',
     'An operational team exploring a robotic approach to a repetitive handling task.',
     ['Task definition and automation feasibility', 'System concepts and integration planning', 'Prototype evaluation requirements'], 'robotics'),
    ('operations', 'Quality, productivity & digital operations', 'operations-concept.svg',
     'Connect improvement consultancy with software designed around the organisation’s workflow.',
     'A team needing a clearer process for tracking quality issues, work progress and corrective actions.',
     ['Quality and productivity reviews', 'Workflow mapping and improvement planning', 'Custom operational management software'], 'quality'),
    ('fire-safety', 'Fire safety management systems', 'operations-concept.svg',
     'Bring together system development and specialist fire engineering input through collaboration with Pyromax.',
     'An organisation exploring a coordinated approach to inspection records, maintenance actions and fire safety reporting.',
     ['Joint requirements and system scoping', 'Custom management-tool development', 'Agreed specialist review and evaluation'], 'fire-safety'),
]


# Restored homepage feature; LCA remains a brief part of the recycling description.
HOME_RECYCLING = '\n<section class="section recycling-feature"><div class="wrap research-split"><div>\n<p class="eyebrow">LCA, RECYCLING & PRODUCTS</p>\n<h2>Assess life cycle impacts.<br>Develop software and product concepts.</h2>\n<p class="lead">LCA and carbon reduction support for composites, manufacturing and recovered-material applications.</p>\n<ul class="check-list"><li>Life cycle assessment studies and carbon footprint reduction.</li><li>Development of customised LCA verification software.</li><li>Recycling technologies and recycled product concepts.</li></ul>\n<p class="development-note">Custom software, recycling technologies and product concepts are in development.</p>\n<a class="button button-border" href="lca-carbon.html">Explore LCA, recycling & products</a>\n</div><img src="assets/circular-materials.svg" alt="Material recovery, reprocessing and product concepts evaluated through life cycle assessment" width="1200" height="850" loading="lazy"></div></section>\n'
