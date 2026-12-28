import { useReveal } from '@/hooks/useReveal';

const steps = [
  { name: 'Connects', desc: 'The tools and systems your organization already runs on.' },
  { name: 'Interprets', desc: 'Operational data, read in the context of how your organization works.' },
  { name: 'Delivers', desc: 'Context to people and technology, where they already work.' },
];

export default function GhostOrbSection() {
  const ref = useReveal<HTMLDivElement>();

  return (
    <div ref={ref} className="ghost-os-section" id="ghost-os">
      <section className="ghost-os-intro">
        <p className="ghost-os-eyebrow reveal">Ghost OS</p>
        <h2 className="ghost-os-title reveal">
          The intelligence engine<br />
          <em>behind Wake.</em>
        </h2>
        <p className="ghost-os-lede reveal">
          Ghost OS is the intelligence engine that gives Wake its understanding of your
          organization. It connects the tools you use, interprets operational data, and
          delivers the context people and technology need to work in unison.
        </p>
        <ol className="ghost-steps">
          {steps.map((s) => (
            <li key={s.name} className="ghost-step reveal">
              <h3>{s.name}</h3>
              <p>{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
