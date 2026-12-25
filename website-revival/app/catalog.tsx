import Link from 'next/link';
import data from './data.json';
import groups from './catalog.json';

type Listing = {title: string; short: string; from: string};
export type CatalogItem = Listing & {
  summary: string;
  prices: string[][];
  copy: string[];
  includes?: string[];
  note?: string;
};
type CatalogGroup = {title: string; from: string; summary: string; existing?: Listing[]; items: CatalogItem[]};

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const catalog: CatalogGroup[] = groups;
export const catalogItems = catalog.flatMap(g => g.items);
export const findCatalogItem = (k?: string | null) => catalogItems.find(i => slug(i.title) === k);

const priceLabel = (p: unknown) => (typeof p === 'number' ? '$' + p : p === 'quote' ? 'Request a quote' : String(p));
const core = data.services.map(([title, price, summary]) => ({
  title: String(title),
  from: priceLabel(price),
  summary: String(summary),
}));
const grouped = catalog.flatMap(g => (g.existing ?? []).map(e => e.title));
const websites = core.filter(s => !grouped.includes(s.title));
const listings = (g: CatalogGroup): Listing[] => [...(g.existing ?? []), ...g.items];
const groupTiles = (g: CatalogGroup) => [...core.filter(s => g.existing?.some(e => e.title === s.title)), ...g.items];

/** Footer: every service by its short name, plus the tailored package offer. */
export const serviceLinks = [
  ['Website refresh', '/services/website-refresh-redesign'],
  ['New websites', '/services/new-website-design'],
  ['Annual website care', '/services/annual-website-care'],
  ...catalog.flatMap(listings).map(s => [s.short, '/services/' + slug(s.title)]),
  ['Tailored packages', '/quote?service=package'],
];

function Tile({href, from, title, summary, cta}: {href: string; from: string; title: string; summary: string; cta: string}) {
  return (
    <Link className="tile" href={href}>
      <span className="eyebrow">{from}</span>
      <h3>{title}</h3>
      <p>{summary}</p>
      <b>{cta} ↗</b>
    </Link>
  );
}

/** Tailored multi-service offer, shown after the services. The home page uses the short version. */
export function PackageOffer({short = false}: {short?: boolean}) {
  return (
    <section className="tile feature package-offer">
      <h2>Multiple Services? Let Us Create an Affordable Package Just for You!</h2>
      {!short && <p>At Website Revival, we understand that every business is different. Your needs, priorities and budget are unique, and we believe your digital services should reflect that.</p>}
      <p>If you require multiple services, we would be delighted to prepare an affordable, individually tailored quotation that delivers exceptional value without unnecessary expenses.</p>
      {!short && (
        <>
          <p>Every agreed service, inclusion, delivery frequency, responsibility and associated cost will be clearly detailed in your individual service agreement, ensuring complete transparency and clarity from the outset.</p>
          <p>Whether you require occasional assistance or comprehensive ongoing management of your business&apos;s online presence, we will work with you to develop a package that suits your specific business needs and budget.</p>
        </>
      )}
      <h3 className="accent">Tailored Services. Transparent Pricing. Affordable Solutions.</h3>
      {!short && <p>No unnecessary extras. No hidden costs. Just professional services designed around your business.</p>}
      <Link className="btn" href="/quote?service=package">Request a tailored package ↗</Link>
    </section>
  );
}

/** Home page: the website services, then every other service by name, under its group. */
export function Services() {
  return (
    <>
      <div className="grid">
        {websites.map(s => <Tile key={s.title} {...s} href={'/services/' + slug(s.title)} cta="Explore service" />)}
      </div>
      <h3 className="more-services">More ways to grow your business</h3>
      <div className="service-lists">
        {catalog.map(g => (
          <div className="tile" key={g.title}>
            <h3><Link href={'/services#' + slug(g.title)}>{g.title}</Link></h3>
            <ul>
              {listings(g).map(s => (
                <li key={s.title}>
                  <Link href={'/services/' + slug(s.title)}><span>{s.short}</span><b>{s.from}</b></Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <PackageOffer short />
    </>
  );
}

/** Services page: every service, under its group. */
export function AllServices() {
  const sections = [
    {title: 'Websites', summary: 'Refresh what you have, start from scratch, or have your website looked after.', tiles: websites},
    ...catalog.map(g => ({title: g.title, summary: g.summary, tiles: groupTiles(g)})),
  ];
  return (
    <>
      <nav className="service-jump" aria-label="Service categories">
        {sections.map(s => <a key={s.title} href={'#' + slug(s.title)}>{s.title}</a>)}
      </nav>
      {sections.map((s, i) => (
        <section className="service-group" id={slug(s.title)} key={s.title}>
          <h2>{s.title}</h2>
          <p>{s.summary}</p>
          <div className={i ? 'grid services-grid' : 'grid'}>
            {s.tiles.map(t => (
              <Tile key={t.title} from={t.from} title={t.title} summary={t.summary} href={'/services/' + slug(t.title)} cta="Explore service" />
            ))}
          </div>
        </section>
      ))}
      <PackageOffer />
    </>
  );
}

export function PriceList() {
  return (
    <div className="service-detail">
      <p className="eyebrow">Complete pricing summary</p>
      <h2>Professional services. Affordable prices.</h2>
      <p>No unnecessary agency fees. Choose a service for the full details.</p>
      {catalog.map(g => (
        <div className="tile price-group" key={g.title}>
          <h3>{g.title}</h3>
          <table>
            <tbody>
              {groupTiles(g).map(s => (
                <tr key={s.title}>
                  <td><Link href={'/services/' + slug(s.title)}>{s.title}</Link></td>
                  <td>{s.from}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

export function CatalogDetail({item}: {item: CatalogItem}) {
  return (
    <>
      {item.copy.map(p => <p className="article" key={p}>{p}</p>)}
      <div className="detail-grid">
        {item.prices.map(([label, price]) => (
          <div className="tile" key={label}>
            <h3>{price.replace('/month', '')}{price.endsWith('/month') && <small> per month</small>}</h3>
            <p>{label}</p>
          </div>
        ))}
      </div>
      {item.includes && (
        <div className="tile">
          <h3>What&apos;s included</h3>
          <ul className="includes">{item.includes.map(x => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      <div className="tile detail-quote">
        <h3>Ready to get started?</h3>
        <p>Tell us what you need and we will be in touch. All prices are in Australian dollars, and third-party charges are separate.</p>
        <Link className="btn" href={'/quote?service=' + slug(item.title)}>Request this service ↗</Link>
      </div>
      {item.note && <p className="muted" style={{marginTop: 18}}>{item.note}</p>}
    </>
  );
}
