import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// Header links, in page order. Items with an id are sections on this page (and
// light up while you read them); Hub goes to the Resource Hub page.
const NAV: { id?: string; href: string; label: string }[] = [
  { id: 'balance', href: '#balance', label: 'Utility' },
  { id: 'value', href: '#value', label: 'Intelligence' },
  { id: 'ghost-os', href: '#ghost-os', label: 'Ghost OS' },
  { id: 'ask', href: '#ask', label: 'Ask' },
  { href: '/resources', label: 'Hub' },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false); // glass backing once the page moves
  const [dark, setDark] = useState(false);         // over the navy sections
  const [active, setActive] = useState('');
  // Phones: the logo stays pinned until the hero headline scrolls up to it
  const [handedOff, setHandedOff] = useState(false);
  // Phones and tablets: the section links live in a menu sheet
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
      const ghost = document.getElementById('ghost-os');
      setDark(!!ghost && ghost.getBoundingClientRect().top <= 40);
      // The active link is the last section whose top has passed the header
      let current = '';
      for (const { id } of NAV) {
        if (!id) continue;
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id;
      }
      setActive(current);
      const headline = document.querySelector('.hero h1');
      const bar = document.querySelector('.header-bar');
      if (headline && bar) {
        setHandedOff(headline.getBoundingClientRect().top <= bar.getBoundingClientRect().bottom + 6);
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    // The outer header keeps the space in the hero layout; the bar is fixed
    <header className="header">
      <div className={`header-bar${scrolled ? ' is-scrolled' : ''}${dark ? ' is-dark' : ''}${handedOff ? ' is-handed-off' : ''}`}>
        <a href="#top" className="logo appear appear--scale" aria-label="Wake — back to top" style={{ '--d': '0.08s' } as React.CSSProperties}>
          <img
            src={`${import.meta.env.BASE_URL}wake-logo.png`}
            alt="Wake"
            className="logo-mark"
          />
        </a>
        <nav className="header-nav appear appear--soft" aria-label="Sections" style={{ '--d': '0.3s' } as React.CSSProperties}>
          {NAV.map(({ id, href, label }) => (
            <a key={label} href={href} className={id && active === id ? 'is-active' : undefined}>{label}</a>
          ))}
        </nav>
        <button
          type="button"
          className="menu-btn appear appear--soft"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
          style={{ '--d': '0.3s' } as React.CSSProperties}
        >
          <span /><span />
        </button>
      </div>
      {createPortal(
        <div className={`menu-sheet${menuOpen ? ' is-open' : ''}`} aria-hidden={!menuOpen}>
          <div className="menu-sheet-top">
            <img src={`${import.meta.env.BASE_URL}wake-logo.png`} alt="Wake" className="menu-sheet-logo" />
            <button type="button" className="menu-close" aria-label="Close menu" onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
              <span /><span />
            </button>
          </div>
          <nav className="menu-sheet-nav" aria-label="Sections">
            {NAV.map(({ href, label }, i) => (
              <a
                key={label}
                href={href}
                tabIndex={menuOpen ? 0 : -1}
                style={{ '--i': i } as React.CSSProperties}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>,
        document.body,
      )}
    </header>
  );
}
