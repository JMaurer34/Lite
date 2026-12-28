import { EVIDENCE } from '../lite.config';

/** Real side-by-side results. Renders nothing until verified entries exist in lite.config.ts. */
export default function Evidence() {
  if (!EVIDENCE.length) return null;
  return (
    <section className="s ev" id="evidence">
      <div>
        <h2 className="reveal">The same question, answered twice.</h2>
        {EVIDENCE.map((e) => (
          <article key={e.question + e.ranOn} className="reveal">
            <h3>{e.question}</h3>
            <div className="ev-pair">
              <div><strong>{e.environment}</strong><p>{e.without}</p></div>
              <div><strong>{e.environment}, with Wake Lite</strong><p>{e.withLite}</p></div>
            </div>
            <p className="ev-method">Run on {e.ranOn}. {e.method}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
