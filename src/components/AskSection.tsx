import { useEffect, useRef, useState } from 'react';
import AskWakeInput from '@/components/ui/ask-wake-input';
import ContactModal from '@/components/ContactModal';
import BorderTrace from '@/components/BorderTrace';
import { useReveal } from '@/hooks/useReveal';

export default function AskSection() {
  const revealRef = useReveal<HTMLElement>();
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  // 'ask' = question + contact details; 'try' = contact details only
  const [mode, setMode] = useState<'ask' | 'try'>('ask');
  // The question typed into the box, held until its send animation finishes
  const submittedRef = useRef('');

  const openModal = (question: string = '', m: 'ask' | 'try' = 'ask') => {
    setMode(m);
    setPendingQuestion(question);
    setModalOpen(true);
  };

  useEffect(() => {
    const handleInquire = () => openModal('');
    const handleTry = () => openModal('', 'try');
    window.addEventListener('wake-inquire', handleInquire);
    window.addEventListener('wake-try', handleTry);
    return () => {
      window.removeEventListener('wake-inquire', handleInquire);
      window.removeEventListener('wake-try', handleTry);
    };
  }, []);

  return (
    <section ref={revealRef} id="ask" className="ask-section">
      <div className="ask-wrap reveal">
        {/* Purple light that turns slowly round behind the white card */}
        <div className="ask-halo" aria-hidden />
        <div className="ask-card ask-card--light">
        <div className="ask-glow-clip" aria-hidden>
          <div className="ask-glow" />
          {/* Wake ribbons running along the foot of the card */}
          <svg className="ask-strands" viewBox="0 0 800 160" preserveAspectRatio="none">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <path
                key={k}
                className={k % 2 ? 'ask-strand ask-strand--m' : 'ask-strand'}
                style={{ '--k': k } as React.CSSProperties}
                d={`M-20 ${118 + k * 5} C 160 ${70 + k * 6}, 320 ${150 - k * 4}, 480 ${104 + k * 3} S 720 ${66 + k * 7}, 820 ${96 + k * 4}`}
              />
            ))}
          </svg>
          <div className="ask-dots" />
        </div>
        {/* Purple lines tracing the border, fading in and out as they travel */}
        <BorderTrace radius={24} duration={14} className="trace--purple" />
        <BorderTrace radius={24} duration={14} delay={-7} className="trace--purple" />
        <BorderTrace radius={24} duration={22} delay={-3} className="trace--purple trace--slow" />
        <div className="ask-inner">
          {/* Typing is free; the form only opens once the question is sent
              (arrow or Enter), with the question already filled in. */}
          <AskWakeInput
            onSubmit={(value) => { submittedRef.current = value; }}
            onAnimationComplete={() => openModal(submittedRef.current)}
          />
        </div>
        </div>
      </div>
      <ContactModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        question={pendingQuestion}
        mode={mode}
      />
    </section>
  );
}
