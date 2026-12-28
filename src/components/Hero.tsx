export default function Hero() {
  return (
    <main className="hero" id="top">
      <div className="hero-copy">
        {/* H1 */}
        <h1>
          <span className="headline-line appear appear--mask" style={{ '--d': '0.42s' } as React.CSSProperties}>
            Context that powers the
          </span>
          <span className="headline-line appear appear--mask" style={{ '--d': '0.62s' } as React.CSSProperties}>
            <em className="hero-emphasis">modern workforce<span className="hero-period">.</span></em>
          </span>
        </h1>

        {/* Lede */}
        <p className="lede appear appear--soft" style={{ '--d': '0.82s', animationDuration: '1.25s' } as React.CSSProperties}>
          Intelligence delivered across every layer of your organization.
        </p>

        {/* Actions */}
        <div className="hero-actions">
          <a
            href="#balance"
            className="btn btn-solid appear appear--btn"
            style={{ '--d': '0.96s' } as React.CSSProperties}
          >
            Meet Wake
          </a>
          <a
            href="#ask"
            className="btn btn-ghost-hero appear appear--side"
            style={{ '--d': '1.10s' } as React.CSSProperties}
          >
            Ask Wake
          </a>
        </div>
      </div>
    </main>
  );
}
