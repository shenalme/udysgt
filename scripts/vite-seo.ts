// Build-time SEO + security plugin.
// Everything is generated from src/content.ts so metadata never drifts from the page copy.
//  • <head>: title, description, canonical, Open Graph, Twitter card, JSON-LD (Organization, WebSite, WebPage)
//  • Content-Security-Policy <meta>: scripts limited to this site plus a hash of the one inline snippet
//  • robots.txt and sitemap.xml (site.webmanifest is static, in public/)
import { createHash } from 'node:crypto';
import process from 'node:process';
import type { Plugin } from 'vite';
import { capabilities, company, seo } from '../src/content.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sha = (s: string) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
// The only inline script: flags that JS is running so CSS can hold content for its entrance animation.
const JS_FLAG = "document.documentElement.classList.add('js')";
const isPlaceholder = (v: string) => !v || /\.example\b|example\.com|\/company\/?$|00000000/.test(v);

export function siteUrl() {
  const u = process.env.SITE_URL || seo.siteUrl;
  return u.endsWith('/') ? u : `${u}/`;
}

function jsonLd(url: string) {
  const org: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': `${url}#organization`,
    name: company.brand,
    legalName: company.name,
    alternateName: company.short,
    url,
    logo: `${url}icon-512.png`,
    image: `${url}og-image.jpg`,
    description: seo.description,
    slogan: 'Engineering a sustainable future.',
    knowsAbout: seo.topics,
    address: { '@type': 'PostalAddress', addressLocality: company.locality, addressCountry: company.country },
    makesOffer: capabilities.items.map((c) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: c.title, description: c.text },
    })),
  };
  if (!isPlaceholder(company.email)) org.email = company.email;
  if (!isPlaceholder(company.linkedin)) org.sameAs = [company.linkedin];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      { '@type': 'WebSite', '@id': `${url}#website`, url, name: company.brand, alternateName: company.short, inLanguage: 'en-GB', publisher: { '@id': `${url}#organization` } },
      { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: seo.title, description: seo.description, inLanguage: 'en-GB', isPartOf: { '@id': `${url}#website` }, about: { '@id': `${url}#organization` }, primaryImageOfPage: `${url}og-image.jpg` },
    ],
  };
}

function headTags(url: string) {
  const img = `${url}og-image.jpg`;
  return [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(company.brand)}" />`,
    `<meta property="og:locale" content="${seo.locale}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(seo.shareTitle)}" />`,
    `<meta property="og:description" content="${esc(seo.shareDescription)}" />`,
    `<meta property="og:image" content="${img}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(`${company.brand} — a translucent globe of illuminated network nodes`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.shareTitle)}" />`,
    `<meta name="twitter:description" content="${esc(seo.shareDescription)}" />`,
    `<meta name="twitter:image" content="${img}" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd(url)).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
}

function csp() {
  // Scripts: this site's own files plus the hash of the one inline snippet. JSON-LD is data and is not executed.
  // If you add Draco/KTX2-compressed models, append 'wasm-unsafe-eval' to script-src (the decoders use WebAssembly).
  const formOrigin = company.formEndpoint ? new URL(company.formEndpoint).origin : '';
  return [
    `default-src 'self'`,
    `script-src 'self' ${sha(JS_FLAG)}`,
    // Pre-rendered markup carries style="" attributes, so inline styles are allowed. Scripts stay strict.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self' ${formOrigin}`.trim(),
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self' ${formOrigin}`.trim(),
    `upgrade-insecure-requests`,
  ].join('; ');
}

export function seoPlugin(mode: string): Plugin {
  const url = siteUrl();
  return {
    name: 'sgt-seo',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        let out = html.replace('<!--SEO-->', headTags(url)).replace('<!--JS-FLAG-->', `<script>${JS_FLAG}</script>`);
        // CSP only for real builds: the dev server and the single-file preview rely on inline scripts.
        if (!ctx.server && mode !== 'single') {
          out = out.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${csp()}" />`);
        } else out = out.replace('<!--CSP-->', '');
        return out;
      },
    },
    generateBundle() {
      if (mode === 'single') return;
      const today = new Date().toISOString().slice(0, 10);
      // Response headers for hosts that support a _headers file (Netlify, Cloudflare Pages).
      // GitHub Pages ignores it; there the <meta> CSP above still applies.
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: [
          '/*',
          `  Content-Security-Policy: ${csp()}; frame-ancestors 'none'`,
          '  X-Content-Type-Options: nosniff',
          '  X-Frame-Options: DENY',
          '  Referrer-Policy: strict-origin-when-cross-origin',
          '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
          '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
          '  Cross-Origin-Opener-Policy: same-origin',
          '',
          '/assets/*',
          '  Cache-Control: public, max-age=31536000, immutable',
          '',
        ].join('\n'),
      });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${url}sitemap.xml\n` });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
      });
    },
  };
}
