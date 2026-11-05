// ─────────────────────────────────────────────────────────────
// All website copy and company details live here.
// Replace the values marked PLACEHOLDER before going live.
// ─────────────────────────────────────────────────────────────

export const company = {
  name: 'Sustainability Globe Technology LTD',
  brand: 'Sustainability Globe Technology',
  short: 'SGT',
  email: 'hello@sgt.example', // PLACEHOLDER — real contact email
  linkedin: 'https://www.linkedin.com/company/', // PLACEHOLDER — full company page URL
  registration: 'Registered in England & Wales · Company No. 00000000', // PLACEHOLDER
  address: 'London, United Kingdom', // PLACEHOLDER
  locality: 'London', // PLACEHOLDER — used in structured data
  country: 'GB', // ISO country code — used in structured data
  // Where the enquiry form posts. Leave empty to fall back to opening the visitor's mail app.
  // Works with Formspree, Basin, Getform, a serverless function, etc. (expects JSON POST).
  formEndpoint: '',
};

// Search & social metadata. The site URL can also be set at build time with SITE_URL=…
export const seo = {
  siteUrl: 'https://www.example.com/', // PLACEHOLDER — your live domain (with trailing slash)
  title: 'Sustainability Globe Technology | Energy, Materials & Digital Twins',
  description:
    'SGT connects energy systems, sustainable materials and digital twins into integrated engineering solutions for decarbonisation and a more sustainable world.',
  shareTitle: 'Sustainability Globe Technology — Engineering a sustainable future.',
  shareDescription: 'Energy. Materials. Digital Intelligence. Integrated technology and engineering solutions for a more sustainable world.',
  locale: 'en_GB',
  topics: ['Energy systems', 'Energy transition', 'Renewable integration', 'Energy storage', 'Advanced materials', 'Sustainable materials', 'Circular economy', 'Digital twins', 'Simulation', 'Industrial decarbonisation', 'Systems integration'],
};

export const nav = [
  { id: 'about', label: 'About' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'digital-twins', label: 'Digital Twins' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'vision', label: 'Vision' },
  { id: 'contact', label: 'Contact' },
];

export const hero = {
  headline: 'Engineering a sustainable future.',
  tagline: ['Energy.', 'Materials.', 'Digital Intelligence.'],
  support: 'Connecting technologies and developing integrated solutions for a more sustainable world.',
};

export const challenge = {
  label: '01 — The challenge',
  headline: 'A connected world needs connected solutions.',
  support: 'Energy, industry, materials and data no longer operate apart.',
  layers: ['Energy infrastructure', 'Industrial systems', 'Material flows', 'Digital networks'],
};

export const ecosystem = {
  label: '02 — The SGT ecosystem',
  headline: 'Three dimensions. One integrated vision.',
  pillars: [
    { key: 'energy', title: 'Energy', text: 'Generation, storage, optimisation and transition.' },
    { key: 'materials', title: 'Materials', text: 'Innovation, resource efficiency and circularity.' },
    { key: 'digital', title: 'Digital', text: 'Digital twins, modelling, simulation and intelligence.' },
  ],
};

export const capabilities = {
  label: '03 — Capabilities',
  headline: 'What we do.',
  items: [
    { n: '01', title: 'Energy Systems', text: 'Energy transition, renewable integration, storage and optimisation.', tag: 'E-SYS' },
    { n: '02', title: 'Advanced Materials', text: 'Sustainable materials, material innovation and circularity.', tag: 'MAT-X' },
    { n: '03', title: 'Digital Twins', text: 'Digital modelling, simulation, monitoring and predictive intelligence.', tag: 'DT-01' },
    { n: '04', title: 'Integrated Solutions', text: 'Engineering, systems integration and sustainability innovation.', tag: 'INT-S' },
  ],
};

export const twin = {
  label: '04 — Digital twins',
  headline: 'From physical reality to digital intelligence.',
  stages: ['Physical asset', 'Scan & capture', 'Digital twin', 'Simulation layers'],
};

export const solutions = {
  label: '05 — Integrated solutions',
  headline: 'Connecting technologies. Creating solutions.',
  hint: 'Select an application to trace its connections.',
  // Which SGT dimensions each application draws on (E = Energy, M = Materials, D = Digital)
  items: [
    { title: 'Sustainable infrastructure', links: ['E', 'M', 'D'] },
    { title: 'Industrial decarbonisation', links: ['E', 'M', 'D'] },
    { title: 'Energy optimisation', links: ['E', 'D'] },
    { title: 'Resource efficiency', links: ['M', 'D'] },
    { title: 'Circular economy', links: ['M', 'D'] },
    { title: 'Digital transformation', links: ['D', 'E'] },
  ],
};

export const approach = {
  label: '06 — Our approach',
  headline: 'From concept to implementation.',
  steps: [
    { n: '01', title: 'Understand', text: 'Systems, constraints and opportunities.' },
    { n: '02', title: 'Design', text: 'Integrated engineering concepts.' },
    { n: '03', title: 'Model', text: 'Digital twins and simulation.' },
    { n: '04', title: 'Integrate', text: 'Energy, materials and data, connected.' },
    { n: '05', title: 'Optimise', text: 'Continuous, measurable improvement.' },
  ],
};

export const vision = {
  label: '07 — Our vision',
  headline: 'Technology in harmony with the planet.',
  support: 'Sustainability Globe Technology connects the technologies that will shape a more sustainable future.',
};

export const contact = {
  label: '08 — Contact',
  headline: "Let's engineer what comes next.",
  interests: ['Energy systems', 'Advanced materials', 'Digital twins', 'Integrated solutions'],
};
