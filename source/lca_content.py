"""LCA-led website positioning and composites software development content."""

LCA_SERVICE = {
    'id': 'lca',
    'category': 'Life cycle assessment & carbon',
    'title': 'Life Cycle Assessment & Carbon Footprint Reduction',
    'image': 'lca-overview.svg',
    'alt': 'An assessment connects material and process data, life cycle impacts and improvement decisions',
    'short': 'Understand life cycle impacts, identify carbon hotspots and assess practical reduction options.',
    'intro': 'We support manufacturers with life cycle assessment studies and product carbon footprint work, using the findings to guide material, energy and process improvements.',
    'bullets': [
        'Define the product, purpose, study boundaries and data requirements',
        'Build an inventory of materials, manufacturing energy and other agreed life cycle stages',
        'Assess environmental impacts and product greenhouse gas emissions within the study scope',
        'Identify hotspots and compare material, process and recycling scenarios against a defined baseline',
        'Develop a carbon reduction action plan with clear assumptions and evidence needs',
    ],
    'outputs': 'An LCA or product carbon footprint report, a hotspot assessment, a documented scenario comparison or a prioritised carbon reduction plan.',
    'audience': 'Composite manufacturers, product developers and manufacturing businesses seeking a clearer basis for material, process and sustainability decisions.',
    'note': '<p class="note">The study boundary, methods, data quality and reporting needs are agreed for each project. Recycling is assessed alongside other improvement options; its environmental benefit depends on the material and process.</p><a class="text-link detail-extra" href="lca-carbon.html">Explore LCA, carbon & circular materials</a>',
}

LCA_SERVICE_GROUPS = [
    {
        'id': 'lca-carbon-circularity',
        'title': 'Life cycle assessment, carbon & circular materials',
        'description': 'Use LCA and carbon footprint evidence to assess energy, material and recycling options. Our <a href="lca-carbon.html#composites-software">composites LCA and energy software prototype</a> is part of this development direction.',
        'items': [
            ('lca', 'An LCA or product carbon footprint study, hotspot assessment, scenario comparison or carbon reduction plan.'),
            ('energy', 'An energy-use comparison, technical options assessment or efficiency improvement plan.'),
            ('recycling', 'A recycling feasibility study, recovered-material evaluation or recycled-product prototype programme, supported by life cycle assessment. Technologies and products are under development.'),
        ],
    },
    {
        'id': 'consultancy',
        'title': 'Engineering consultancy & operational improvement',
        'description': 'Commission a focused technical study, quality review or productivity improvement plan.',
        'items': [
            ('quality', 'A quality review, defect investigation, workflow assessment or productivity improvement plan.'),
            ('materials', 'A materials shortlist, composite evaluation, testing plan or technical findings report.'),
            ('manufacturing', 'A process comparison, manufacturing trial plan or development roadmap.'),
            ('research', 'A research brief, technical proposal contribution or agreed work-package plan.'),
            ('projects', 'A technical delivery plan, risk register, progress review or consolidated findings report.'),
        ],
    },
    {
        'id': 'custom-systems',
        'title': 'Digital systems & technology development',
        'description': 'Agree the requirements, then develop the model, software or system around your needs. Robotics is a technology development area, with scope and evaluation agreed per project.',
        'items': [
            ('modelling', 'A simulation study, digital-twin concept, data requirements brief or prototype roadmap.'),
            ('software', 'A workflow design, software prototype or custom operational management system within an agreed scope.'),
            ('fire-safety', 'A jointly scoped fire safety system concept or management-tool development project with Pyromax.'),
            ('robotics', 'An automation feasibility study, robotic system concept or prototype development and evaluation plan.'),
        ],
    },
]

HOME_LCA = '''
<section class="section lca-feature"><div class="wrap research-split"><div>
<p class="eyebrow">LIFE CYCLE ASSESSMENT & CARBON REDUCTION</p>
<h2>Understand the impact.<br>Choose a better next step.</h2>
<p class="lead">LCA studies and product carbon footprint assessments help identify where materials, energy and manufacturing choices make a difference.</p>
<p>We help define the study, assess the available data and compare improvement options. Recycling technologies and products from recycled materials sit within this wider work on life cycle impacts and carbon reduction.</p>
<a class="button button-border" href="lca-carbon.html">Explore LCA & carbon reduction</a>
</div><img src="assets/lca-overview.svg" alt="Life cycle assessment connects material and process data with impact assessment and improvement choices" width="1200" height="850" loading="lazy"></div>
<div class="wrap lca-pathways"><article><h3>LCA & carbon studies</h3><p>Scope the assessment, identify hotspots and compare practical reduction options.</p><a class="text-link" href="lca-carbon.html#lca-studies">Explore assessment services</a></article><article><h3>Composites software prototype</h3><p>Developing an energy-and-LCA software approach for composites manufacturing, building on the founder’s MSI work.</p><a class="text-link" href="lca-carbon.html#composites-software">Explore the prototype programme</a></article><article><h3>Recycling & circular products</h3><p>Assess recovery and reprocessing routes, then develop useful applications for recovered materials.</p><a class="text-link" href="lca-carbon.html#recycling">Explore recycling within LCA</a></article></div></section>
'''

LCA_PAGE_SECTIONS = '''
<section class="section" id="lca-studies"><div class="wrap research-split"><div>
<p class="eyebrow">LCA STUDIES & PRODUCT CARBON FOOTPRINTS</p><h2>Make life cycle impacts<br>part of the engineering decision.</h2>
<p class="lead">We help manufacturers understand the environmental impacts of a product or process and identify opportunities to reduce its carbon footprint.</p>
<p>Life cycle assessment considers environmental impacts across an agreed set of life cycle stages. A product carbon footprint focuses on the greenhouse gas emissions within the defined study boundary.</p>
<p>Depending on the question, a study can consider raw materials, manufacturing, transport, use and end-of-life routes. The product function, boundary, assumptions and data requirements are agreed before assessment.</p>
<a class="button button-border" href="contact.html?service=lca">Discuss an LCA or carbon study</a>
</div><img src="assets/lca-overview.svg" alt="Material and energy data inform impact assessment, comparisons and reduction planning" width="1200" height="850" loading="lazy"></div></section>
<section class="section section-tint" id="carbon-reduction"><div class="wrap"><p class="eyebrow">FROM ASSESSMENT TO ACTION</p><h2>Identify hotspots.<br>Compare carbon reduction opportunities.</h2>
<p class="section-description">Use a defined baseline and consistent assumptions to explore where changes may improve a product or manufacturing process.</p>
<div class="three-grid"><article class="plain-feature"><h3>Materials & design</h3><p>Assess material quantities, candidate alternatives and product requirements together.</p></article><article class="plain-feature"><h3>Manufacturing & energy</h3><p>Review process energy, production losses, scrap and rework to identify improvement opportunities.</p></article><article class="plain-feature"><h3>Recovery & recycling</h3><p>Evaluate recovery and reprocessing routes alongside their energy requirements and the resulting material performance.</p></article></div>
<div class="output-box"><h3>What you can commission</h3><p>An LCA or carbon footprint report, hotspot analysis, scenario comparison, data-gap review or prioritised carbon reduction plan.</p></div>
</div></section>
<section class="section prototype-section" id="composites-software"><div class="wrap research-split"><img src="assets/composites-lca-concept.svg" alt="Illustrative composites software concept linking material inputs, manufacturing energy and LCA or carbon estimates; prototype in development" width="1200" height="850" loading="lazy"><div>
<p class="eyebrow">MSI EXPERIENCE · COMPOSITES MANUFACTURING</p><h2>Composites LCA & energy<br>software prototype.</h2>
<p class="service-status">Prototype in development</p>
<p class="lead">We are developing a software solution for the composites sector, building on the founder’s work in the MSI EnergyLCA project.</p>
<p>The planned approach connects material and process information with manufacturing energy data. It aims to help users compare design-stage estimates with measured production energy and assess the associated carbon implications.</p>
<h3 class="list-heading">Development priorities</h3><ul class="check-list"><li>Bring material, manufacturing and energy information into one workflow.</li><li>Link production energy data to a defined product or process.</li><li>Explore baseline and alternative manufacturing scenarios.</li><li>Support hotspot analysis and practical improvement decisions.</li><li>Develop customised LCA verification tools for input checks, traceable assumptions and consistent scenario comparisons.</li></ul>
<p class="note">The interface shown is illustrative. Features, validation evidence and commercial availability will be confirmed through development and testing. An LCA-lite manufacturing estimate has a defined scope and is distinguished from a full life cycle study.</p>
<a class="button button-border" href="contact.html?service=lca">Discuss the composites software prototype</a>
</div></div></section>
<section class="section section-tint" id="recycling"><div class="wrap research-split"><div>
<p class="eyebrow">WITHIN OUR LCA & CARBON WORK</p><h2>Recycling technologies.<br>Products from recovered materials.</h2>
<p class="lead">Recycling is one development route within our wider work on life cycle assessment and carbon footprint reduction.</p>
<p>We are working to develop recycling processes, evaluate recovered materials and create product concepts and prototypes. LCA and carbon assessment help examine the trade-offs between recovery, reprocessing energy, manufacturing and the intended application.</p>
<p>Potential benefits are assessed against a defined baseline, with attention to material quality, product performance and the study boundary.</p>
<p class="development-note">Recycling technologies and recycled-material products are under development.</p>
<a class="button button-border" href="recycling.html">Explore recycling & recycled products</a>
</div><img src="assets/circular-materials.svg" alt="Material recovery, reprocessing and product development considered within life cycle assessment" width="1200" height="850" loading="lazy"></div></section>
<section class="section"><div class="wrap"><p class="eyebrow">OUR STUDY APPROACH</p><h2>Clear boundaries. Useful evidence. Practical actions.</h2><ol class="steps"><li><h3>Define</h3><p>Agree the purpose, product function, system boundary and intended use of the assessment.</p></li><li><h3>Collect</h3><p>Gather material, energy, production and other data required by the study scope.</p></li><li><h3>Assess</h3><p>Evaluate impacts and carbon contributions, making assumptions and data gaps clear.</p></li><li><h3>Compare</h3><p>Examine hotspots and alternative scenarios using a consistent basis.</p></li><li><h3>Plan</h3><p>Set out reduction opportunities and the evidence needed for further decisions.</p></li></ol>
<p class="method-note">Method references: <a href="https://www.iso.org/standard/37456.html" target="_blank" rel="noopener">ISO life cycle assessment framework</a> and <a href="https://ghgprotocol.org/product-standard" target="_blank" rel="noopener">GHG Protocol Product Standard</a>. Methods, scope, data quality and reporting needs are agreed for each commission.</p>
</div></section>
'''

LCA_RESEARCH_SECTION = '''
<section class="section lca-feature"><div class="wrap narrow"><p class="eyebrow">LCA, CARBON & COMPOSITES SOFTWARE</p><h2>Connect manufacturing data<br>with life cycle decisions.</h2><p class="lead">Our development direction includes an LCA and energy software prototype for composites manufacturing, building on the founder’s MSI EnergyLCA work.</p><p>The intended approach connects material and process information with manufacturing energy data, supporting comparison of predicted and measured performance and the assessment of carbon reduction opportunities.</p><p>Recycling technologies and recycled-material products form part of this wider programme of life cycle assessment, material evaluation and practical development.</p><a class="button button-border" href="lca-carbon.html#composites-software">Explore the composites software programme</a></div></section>
'''
