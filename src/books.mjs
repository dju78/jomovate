// Book pages: the /books/ hub, one page per book, and the homepage feature.
// Content lives in content/books.json. Fields ending in Html are trusted repository content that may contain links.
import { esc, html, icon, breadcrumbs } from './layout.mjs';
import { crumbLd, formatDate } from './pages.mjs';

const LEARNING_HUB = 'https://learn.jomovate.com/power-bi-book/';
const FORMATS = { Paperback: 'Paperback', Hardcover: 'Hardcover', Kindle: 'EBook' };

const bookPath = (b) => `/books/${b.slug}/`;
const edition = (b, format) => b.editions.find((e) => e.format === format);
const editionFacts = (e) => [e.pages ? `${e.pages} pages` : '', e.isbn ? `ISBN ${e.isbn}` : ''].filter(Boolean).join(' · ');
const byline = (b, site) => html`<p>By <strong>${esc(site.founder.name)}</strong>${b.published ? ` · ${b.published.length > 4 ? formatDate(b.published) : b.published}` : ''}</p>`;

function cover(b, { lazy = false } = {}) {
  return html`<img class="book-cover" src="/img/${b.cover.file}" width="${b.cover.width}" height="${b.cover.height}" alt="${esc(b.cover.alt)}"${lazy ? ' loading="lazy"' : ''}>`;
}

const amazonLink = (e, className, context = '') =>
  html`<a class="btn ${className}" href="${esc(e.url)}" target="_blank" rel="noopener">${e.format} on Amazon UK${context ? html`<span class="visually-hidden">: ${esc(context)}</span>` : ''}</a>`;

const authorPageLink = (books) => html`<a class="btn btn-secondary" href="${esc(books.amazonAuthorUrl)}" target="_blank" rel="noopener noreferrer">View all books on Amazon</a>`;
const recordLink = (b) => (b.recordUrl ? html`<a class="btn btn-secondary" href="${esc(b.recordUrl)}">Publication details and citation</a>` : '');

const bookCard = (b) => html`<article class="service-card"><h3 class="h3"><a href="${bookPath(b)}">${esc(b.fullTitle)}</a></h3><p>${esc(b.cardSummary)}</p></article>`;

// Card with the cover and a direct button for every Amazon edition, used on /books/.
const bookCardWithEditions = (b) => html`<article class="service-card book-card">${cover(b, { lazy: true })}<h3 class="h3"><a href="${bookPath(b)}">${esc(b.fullTitle)}</a></h3><p>${esc(b.cardSummary)}</p><div class="actions">${b.editions.map((e) => amazonLink(e, 'btn-secondary', b.shortTitle))}</div></article>`;

function bookLd(b, site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    '@id': `${site.url}${bookPath(b)}#book`,
    name: b.fullTitle,
    ...(b.alternativeHeadline ? { alternativeHeadline: b.alternativeHeadline } : {}),
    description: b.seoDescription,
    url: `${site.url}${bookPath(b)}`,
    inLanguage: 'en',
    author: { '@type': 'Person', '@id': `${site.url}/#founder`, name: site.founder.name, url: `${site.url}/about/` },
    ...(b.published ? { datePublished: b.published } : {}),
    image: `${site.url}/img/${b.cover.file}`,
    ...(b.recordUrl ? { sameAs: b.recordUrl } : {}),
    workExample: b.editions.map((e) => ({
      '@type': 'Book',
      name: b.fullTitle,
      bookFormat: `https://schema.org/${FORMATS[e.format]}`,
      inLanguage: 'en',
      url: e.url,
      ...(e.isbn ? { isbn: e.isbn.replace(/-/g, '') } : {}),
      ...(e.pages ? { numberOfPages: e.pages } : {}),
    })),
  };
}

/** Homepage section: the newest analytics book, with the other analytics books beneath it. */
export function homeBookFeature(books) {
  const [latest, ...others] = books.books.filter((b) => b.group === 'analytics');
  return html`<section class="section book-feature" aria-labelledby="book-feature-title">
  <div class="container">
    <div class="book-highlight">
      ${cover(latest, { lazy: true })}
      <div><p class="eyebrow">Jomovate Learning · Latest publication</p>
      <h2 id="book-feature-title">${esc(latest.fullTitle)}</h2>
      <p class="section-intro">${esc(latest.cardSummary)} Published ${formatDate(latest.published)}.</p>
      <div class="actions"><a class="btn btn-primary" href="${bookPath(latest)}">Explore the book</a><a class="btn btn-secondary" href="${esc(edition(latest, 'Paperback').url)}" target="_blank" rel="noopener">Buy on Amazon UK</a>${authorPageLink(books)}</div></div>
    </div>
    <div class="grid-2 book-others">${others.map(bookCard)}</div>
    <p class="note"><a class="text-link" href="/books/">See all books ${icon.arrow}</a></p>
  </div>
</section>`;
}

export function booksIndex({ site, books }) {
  const analytics = books.books.filter((b) => b.group === 'analytics');
  const policy = books.books.filter((b) => b.group === 'policy');
  const powerBi = analytics.find((b) => b.slug === 'power-bi');
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Books', href: '/books/' }];
  return {
    path: '/books/',
    active: 'books',
    title: 'AI, Business Intelligence and Power BI Books',
    description: `Three practical analytics books by ${site.founder.name}: AI for Analysts, Business Intelligence and Power BI, with free practice datasets for Power BI.`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `Books by ${site.founder.name}`,
        url: `${site.url}/books/`,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: [...analytics, ...policy].map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.fullTitle, url: `${site.url}${bookPath(b)}` })),
        },
      },
      crumbLd(site, crumbs),
    ],
    body: html`
<section class="page-hero">
  <div class="container narrow">
    ${breadcrumbs(crumbs)}
    <p class="eyebrow">Jomovate Learning</p>
    <h1>Books on AI, business intelligence and Power BI</h1>
    <p class="lead">Three practical books for people who work with data, written by ${esc(site.founder.name)}. Start with the question you have now: how to use AI safely, how to connect reporting with decisions, or how to build in Power BI.</p>
    <p>Looking for something else? See the <a href="#tax-and-policy">tax, compliance and public policy books</a>.</p>
    <div class="actions">${authorPageLink(books)}</div>
  </div>
</section>
${analytics.map((b, i) => {
  const isPowerBi = b === powerBi;
  const eyebrow = i === 0 ? 'Latest publication' : isPowerBi ? 'Jomovate Learning Edition' : '';
  const lead = isPowerBi ? b.cardSummary : b.subtitle;
  return html`<section class="${['section book-feature', 'section section-tint'][i] ?? 'section'}" id="${b.slug}" aria-labelledby="${b.slug}-title">
  <div class="container book-highlight">
    ${cover(b, { lazy: i > 0 })}
    <div>
      ${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : ''}
      <h2 id="${b.slug}-title"><a href="${bookPath(b)}">${esc(b.fullTitle)}</a></h2>
      ${lead ? html`<p class="lead">${esc(lead)}</p>` : ''}
      ${byline(b, site)}
      <p>${esc(b.intro)}</p>
      ${isPowerBi ? '' : html`<p>${b.editions.map((e) => e.format + (editionFacts(e) ? `: ${editionFacts(e)}` : '')).join('<br>')}</p>`}
      <div class="actions">
        <a class="btn btn-primary" href="${bookPath(b)}">About ${isPowerBi ? 'the Power BI book' : esc(b.shortTitle)}</a>
        ${isPowerBi ? html`<a class="btn btn-secondary" href="${LEARNING_HUB}">Free companion resources</a>` : b.editions.map((e) => amazonLink(e, 'btn-secondary', b.shortTitle))}
        ${recordLink(b)}
      </div>
    </div>
  </div>
</section>`;
})}
<section class="section section-tint" id="publication" aria-labelledby="publication-title">
  <div class="container narrow">
    <h2 id="publication-title">Power BI book editions on Amazon UK</h2>
    <p>Choose the ${edition(powerBi, 'Paperback').pages}-page paperback, the hardcover or the Kindle edition. See Amazon for current availability and delivery options.</p>
    <div class="actions">${powerBi.editions.map((e, i) => amazonLink(e, i === 0 ? 'btn-primary' : 'btn-secondary', powerBi.shortTitle))}</div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="section-head"><p class="eyebrow">Choosing</p><h2>Which book should you read first?</h2></div>
    <div class="service-grid">
      <article class="service-card"><h3>You already use AI at work</h3><p>Start with <a href="/books/ai-for-analysts/">AI for Analysts</a> if you want better results from AI tools and a reliable way to check them.</p></article>
      <article class="service-card"><h3>You are responsible for reporting</h3><p>Start with <a href="/books/business-intelligence/">Business Intelligence</a> if you need to improve KPIs, governance and the decisions that follow a report.</p></article>
      <article class="service-card"><h3>You want to build dashboards</h3><p>Start with the <a href="/books/power-bi/">Power BI book</a> if you learn best by following exercises with real files open in front of you.</p></article>
    </div>
    <p class="note">${esc(powerBi.disclaimer)}</p>
  </div>
</section>
<section class="section section-tint" id="tax-and-policy" aria-labelledby="tax-and-policy-title">
  <div class="container">
    <div class="section-head">
      <h2 id="tax-and-policy-title">Tax, compliance and public policy books</h2>
      <p class="section-intro">Other independently published books by ${esc(site.founder.name)}, on tax compliance in the UK and Nigeria and on institutions and accountability.</p>
    </div>
    <div class="grid-2">${policy.map(bookCardWithEditions)}</div>
    <p class="note">The tax books are general information, not advice for a specific situation.</p>
  </div>
</section>`,
  };
}

export function bookPage(b, { site, books }) {
  const others = books.books.filter((x) => x.group === b.group && x !== b);
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Books', href: '/books/' }, { label: b.shortTitle, href: bookPath(b) }];
  // Section backgrounds alternate; the companion section shifts the ones after it.
  const tint = (tinted) => (tinted !== Boolean(b.companion) ? 'section section-tint' : 'section');
  return {
    path: bookPath(b),
    active: 'books',
    title: b.seoTitle,
    description: b.seoDescription,
    ogType: 'book',
    jsonLd: [bookLd(b, site), crumbLd(site, crumbs)],
    body: html`
<section class="hero book-hero">
  <div class="container">
    ${breadcrumbs(crumbs)}
    <div class="book-highlight">
      ${cover(b)}
      <div>
        <p class="eyebrow">${esc(b.eyebrow)}</p>
        <h1>${esc(b.heading)}</h1>
        ${b.subtitle ? html`<p class="lead">${esc(b.subtitle)}</p>` : ''}
        ${byline(b, site)}
        <p>${esc(b.intro)}</p>
        <div class="actions">
          <a class="btn btn-primary" href="#editions">See Amazon UK editions</a>
          ${b.companion ? html`<a class="btn btn-secondary" href="${esc(b.companion.url)}">Free companion resources</a>` : ''}
          ${recordLink(b)}
        </div>
        ${b.heroNoteHtml ? html`<p class="hero-note">${b.heroNoteHtml}</p>` : ''}
      </div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="section-head"><p class="eyebrow">${b.learnEyebrow || 'What you will learn'}</p><h2>${esc(b.learnHeading)}</h2></div>
    <div class="service-grid">${b.learn.map(([t, d]) => html`<article class="service-card"><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`)}</div>
  </div>
</section>
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><p class="eyebrow">Who it is for</p><h2>${esc(b.audienceHeading)}</h2></div>
    <ul class="ticks">${b.audience.map((a) => html`<li>${icon.check} ${esc(a)}</li>`)}</ul>
    ${b.audienceNoteHtml ? html`<p class="note">${b.audienceNoteHtml}</p>` : ''}
  </div>
</section>
${b.companion ? html`<section class="section">
  <div class="container narrow">
    <h2>${esc(b.companion.heading)}</h2>
    ${b.companion.paragraphs.map((p) => html`<p>${esc(p)}</p>`)}
    <a class="btn btn-primary" href="${esc(b.companion.url)}">${esc(b.companion.label)}</a>
  </div>
</section>` : ''}
<section class="${tint(false)}" id="editions">
  <div class="container">
    <div class="section-head"><p class="eyebrow">Editions</p><h2>Available on Amazon UK</h2><p class="section-intro">See Amazon for current availability and delivery options.</p></div>
    <div class="offer-grid">${b.editions.map((e) => html`<div class="offer"><h3>${e.format}</h3>${editionFacts(e) ? html`<p>${editionFacts(e)}</p>` : ''}<div class="actions">${amazonLink(e, 'btn-secondary')}</div></div>`)}</div>
  </div>
</section>
<section class="${tint(true)}">
  <div class="container">
    <div class="section-head"><p class="eyebrow">Questions</p><h2>Reader questions</h2></div>
    <div class="faq">${b.faqHtml.map(([q, a]) => html`<details><summary>${esc(q)}</summary><p>${a}</p></details>`)}</div>
    ${b.disclaimer ? html`<p class="note">${esc(b.disclaimer)}</p>` : ''}
  </div>
</section>
<section class="${tint(false)}">
  <div class="container">
    <div class="section-head"><p class="eyebrow">By the same author</p><h2>Other books by ${esc(site.founder.name)}</h2><p class="section-intro">Daramola is a data analyst and researcher, and the founder of Jomovate Digital Labs. <a href="/about/">About the author</a>.</p></div>
    <div class="grid-2">${others.map(bookCard)}</div>
    <div class="actions"><a class="btn btn-secondary" href="/books/">All books</a>${authorPageLink(books)}</div>
  </div>
</section>`,
  };
}

const ISBN = /^97[89]-\d{10}$/;
/** An ISBN-13 with a wrong digit would send readers to another book, so the build checks it. */
export function validIsbn(isbn) {
  if (!ISBN.test(isbn)) return false;
  const sum = [...isbn.replace('-', '')].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

export function validateBooks(data, { coverExists = () => true } = {}) {
  const errors = [];
  const seen = new Set();
  for (const b of data.books) {
    const where = `book "${b.slug}"`;
    if (seen.has(b.slug)) errors.push(`${where}: duplicate slug`);
    seen.add(b.slug);
    for (const k of ['slug', 'shortTitle', 'fullTitle', 'heading', 'seoTitle', 'seoDescription', 'intro', 'cardSummary']) if (!b[k]) errors.push(`${where}: missing ${k}`);
    if (!['analytics', 'policy'].includes(b.group)) errors.push(`${where}: unknown group`);
    if (!b.cover?.alt || !coverExists(b.cover.file)) errors.push(`${where}: cover file or alt text missing`);
    if (!b.editions?.length) errors.push(`${where}: no editions`);
    for (const e of b.editions || []) {
      if (!FORMATS[e.format]) errors.push(`${where}: unknown format ${e.format}`);
      if (!/^https:\/\/www\.amazon\.co\.uk\/dp\/[A-Z0-9]{10}$/.test(e.url)) errors.push(`${where}: edition link must be an Amazon UK product URL`);
      if (e.isbn && !validIsbn(e.isbn)) errors.push(`${where}: invalid ISBN ${e.isbn}`);
    }
  }
  return errors;
}
