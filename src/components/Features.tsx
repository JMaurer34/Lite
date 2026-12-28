import { useReveal } from '@/hooks/useReveal';

export function FeaturesOutro() {
  const ref = useReveal<HTMLDivElement>();

  return (
    <div ref={ref} className="features-outro" id="consultation">
      <div className="features-outro-inner">
        <h2 className="features-learn-title reveal">
          Stop watching data.<br />
          <em>Start directing it.</em>
        </h2>
        <p className="features-learn-desc reveal">
          The modern workforce needs more than connected systems and intelligent tools.
          It needs the context to bring everything together. Wake delivers the
          intelligence that allows people and technology to work in unison.
        </p>
        <div className="features-learn-actions reveal">
          <button
            type="button"
            className="btn btn-solid"
            onClick={() => window.dispatchEvent(new Event('wake-try'))}
          >
            Try Wake
          </button>
          <a href="#workforce" className="btn btn-ghost-hero">Learn Wake</a>
        </div>
      </div>
    </div>
  );
}
