// Resource Hub and Privacy point at pages the dev team will add.
const LINKS = [
  { href: '#top', label: 'Home' },
  { href: '/resources', label: 'Resource Hub' },
  { href: '/privacy', label: 'Privacy' },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <nav className="site-footer-nav" aria-label="Footer">
        {LINKS.map((l) => (
          <a key={l.label} href={l.href}>{l.label}</a>
        ))}
      </nav>
      <p className="site-footer-legal">© {new Date().getFullYear()} Wake LLC</p>
    </footer>
  );
}
