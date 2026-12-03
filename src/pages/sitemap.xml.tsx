import type { GetServerSideProps } from 'next';

const SITE = 'https://aquagas.co.ke';
const PATHS = ['/', '/shop', '/about', '/how-it-works', '/blog', '/contact', '/founder', '/technology', '/partners', '/investors'];

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const urls = PATHS.map((p) => `  <url><loc>${SITE}${p === '/' ? '' : p}</loc></url>`).join('\n');
  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate');
  res.write(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  res.end();
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
