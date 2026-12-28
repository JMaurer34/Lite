import {
  useEffect,
  useRef,
  useState,
  forwardRef,
  type FormEvent,
  type ReactNode,
  type CSSProperties,
} from 'react';

function useIsMobile(breakpoint = 480): boolean {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false,
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoint]);
  return isMobile;
}
import { AnimatePresence, motion } from 'framer-motion';
import { X, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
  question: string;
  /** 'ask' shows the question field; 'try' is the Try Wake form, contact details only */
  mode?: 'ask' | 'try';
}

interface FormState {
  question: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  role: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

const EMPTY: FormState = {
  question: '',
  name: '',
  company: '',
  phone: '',
  email: '',
  website: '',
  role: '',
};

function formatUSPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length < 4) return `(${digits}`;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUSPhone(phone: string): boolean {
  return /^\(\d{3}\) \d{3}-\d{4}$/.test(phone);
}

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 9999,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '1rem',
};

const backdropStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(0,0,0,0.6)',
  backdropFilter: 'blur(0.5rem)',
  WebkitBackdropFilter: 'blur(0.5rem)',
};

const cardStyle: CSSProperties = {
  position: 'relative',
  width: 'min(92vw, 32.5rem)',
  maxHeight: 'calc(100dvh - 2rem)',
  overflowY: 'auto',
  boxSizing: 'border-box',
  padding: '2.5rem 2.25rem',
  borderRadius: '1.75rem',
  border: '1px solid rgba(25,25,25,0.12)',
  background: 'rgba(255,255,255,0.98)',
  color: '#191919',
  fontFamily: 'Inter, system-ui, sans-serif',
  boxShadow: '0 1.5rem 5rem rgba(0,0,0,0.12)',
  backdropFilter: 'blur(1.5rem)',
  WebkitBackdropFilter: 'blur(1.5rem)',
};

const cardStyleMobile: CSSProperties = {
  padding: '1.75rem 1.25rem',
  borderRadius: '1.25rem',
};

const gridStyleMobile: CSSProperties = {
  gridTemplateColumns: '1fr',
  gap: '0.75rem',
};

const glowStyle: CSSProperties = {
  position: 'absolute',
  top: -1,
  left: '50%',
  transform: 'translateX(-50%)',
  height: 120,
  width: '70%',
  borderRadius: '50%',
  background: 'rgba(25,25,25,0.04)',
  filter: 'blur(3rem)',
  pointerEvents: 'none',
};

const closeBtnStyle: CSSProperties = {
  position: 'absolute',
  top: 16,
  right: 16,
  zIndex: 2,
  display: 'grid',
  placeItems: 'center',
  width: 36,
  height: 36,
  borderRadius: '50%',
  border: 'none',
  background: 'rgba(25,25,25,0.06)',
  color: 'rgba(25,25,25,0.6)',
  cursor: 'pointer',
  transition: 'background 0.2s, color 0.2s',
};

const headingStyle: CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 600,
  letterSpacing: '-0.03em',
  color: '#191919',
};

const subHeadingStyle: CSSProperties = {
  marginTop: '0.5rem',
  fontSize: '0.875rem',
  color: 'rgba(25,25,25,0.5)',
};

const formStyle: CSSProperties = {
  marginTop: '1.75rem',
  display: 'flex',
  flexDirection: 'column',
  gap: '1rem',
};

const gridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '1rem',
};

const labelStyle: CSSProperties = {
  display: 'block',
  marginBottom: '0.375rem',
  fontSize: '0.75rem',
  fontWeight: 500,
  letterSpacing: '0.02em',
  color: 'rgba(25,25,25,0.6)',
};

const errorTextStyle: CSSProperties = {
  marginTop: '0.25rem',
  fontSize: '0.75rem',
  color: '#f87171',
};

function inputStyle(hasError: boolean): CSSProperties {
  return {
    width: '100%',
    boxSizing: 'border-box',
    borderRadius: '0.75rem',
    border: `1px solid ${hasError ? 'rgba(239,68,68,0.5)' : 'rgba(25,25,25,0.12)'}`,
    background: 'rgba(25,25,25,0.03)',
    padding: '0.75rem 1rem',
    fontSize: '0.875rem',
    color: '#191919',
    outline: 'none',
    fontFamily: 'inherit',
    transition: 'border-color 0.2s',
  };
}

const submitStyle: CSSProperties = {
  display: 'flex',
  width: '100%',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.5rem',
  borderRadius: '62.4375rem',
  background: '#191919',
  color: '#fff',
  border: 'none',
  padding: '0.875rem 1.5rem',
  fontSize: '0.875rem',
  fontWeight: 600,
  fontFamily: 'inherit',
  cursor: 'pointer',
  transition: 'background 0.2s, opacity 0.2s',
};

const errorBannerStyle: CSSProperties = {
  borderRadius: '0.625rem',
  background: 'rgba(239,68,68,0.1)',
  padding: '0.625rem 1rem',
  fontSize: '0.875rem',
  color: '#f87171',
};

const successContainerStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '1rem',
  padding: '2.5rem 0',
  textAlign: 'center',
};

const successIconBgStyle: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: 56,
  height: 56,
  borderRadius: '50%',
  background: 'rgba(16,185,129,0.15)',
};

export default function ContactModal({ open, onClose, question, mode = 'ask' }: ContactModalProps) {
  const isTry = mode === 'try';
  const isMobile = useIsMobile();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const firstFieldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY, question });
      setErrors({});
      setStatus('idle');
      requestAnimationFrame(() => {
        const input = firstFieldRef.current?.querySelector('input');
        input?.focus();
      });
    }
  }, [open, question]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && status !== 'submitting') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, status, onClose]);

  const validate = (): boolean => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = 'Name is required';
    if (!form.company.trim()) next.company = 'Company is required';
    if (!form.phone.trim()) next.phone = 'Phone is required';
    else if (!isValidUSPhone(form.phone)) next.phone = 'Enter a valid US phone number';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!isValidEmail(form.email)) next.email = 'Enter a valid email address';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setStatus('submitting');

    const leadData = {
      name: form.name.trim(),
      company: form.company.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      website: form.website.trim() || null,
      role: form.role.trim() || null,
      // Try Wake requests are labelled so the team can tell them apart
      question: isTry ? 'Try Wake request' : form.question.trim() || null,
    };

    const { error } = await supabase.from('leads').insert(leadData);
    if (error) {
      setStatus('error');
      return;
    }

    try {
      const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-lead-emails`;
      await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify(leadData),
      });
    } catch {
      // Lead is already saved in the database; email failure should not affect the visitor
    }

    setStatus('success');
    setTimeout(onClose, 2200);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          style={overlayStyle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div
            style={backdropStyle}
            onClick={() => status !== 'submitting' && onClose()}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            style={isMobile ? { ...cardStyle, ...cardStyleMobile } : cardStyle}
          >
            <div style={glowStyle} aria-hidden />

            <button
              type="button"
              onClick={() => status !== 'submitting' && onClose()}
              aria-label="Close"
              style={closeBtnStyle}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(25,25,25,0.12)';
                e.currentTarget.style.color = '#191919';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(25,25,25,0.06)';
                e.currentTarget.style.color = 'rgba(25,25,25,0.6)';
              }}
            >
              <X size={16} strokeWidth={2.25} />
            </button>

            {status === 'success' ? (
              <div style={successContainerStyle}>
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  style={successIconBgStyle}
                >
                  <CheckCircle2 size={28} strokeWidth={2} color="#34d399" />
                </motion.div>
                <h2 style={{ ...headingStyle, fontSize: '1.25rem' }}>Thanks — we'll be in touch</h2>
                <p style={{ ...subHeadingStyle, maxWidth: '17.5rem' }}>
                  A member of the Wake team will reach out shortly to continue the conversation.
                </p>
              </div>
            ) : (
              <>
                <h2 style={headingStyle}>{isTry ? 'Try Wake' : "Let's talk"}</h2>
                <p style={subHeadingStyle}>
                  {isTry
                    ? "Tell us a bit about yourself and we'll be in touch to get you started."
                    : "Tell us a bit about yourself and we'll follow up."}
                </p>

                <form onSubmit={handleSubmit} style={formStyle} noValidate>
                  {!isTry && (
                  <Field label="Your question">
                    <textarea
                      value={form.question}
                      onChange={(e) => setForm({ ...form, question: e.target.value })}
                      placeholder="What would you like to ask Wake?"
                      rows={2}
                      style={{ ...inputStyle(false), resize: 'vertical', minHeight: 64, lineHeight: 1.45 }}
                    />
                  </Field>
                  )}
                  <div style={isMobile ? { ...gridStyle, ...gridStyleMobile } : gridStyle}>
                    <Field
                      label="Name"
                      required
                      error={errors.name}
                      ref={firstFieldRef}
                    >
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Jane Doe"
                        style={inputStyle(!!errors.name)}
                      />
                    </Field>

                    <Field label="Company" required error={errors.company}>
                      <input
                        type="text"
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        placeholder="Acme Inc."
                        style={inputStyle(!!errors.company)}
                      />
                    </Field>

                    <Field label="Phone" required error={errors.phone}>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: formatUSPhone(e.target.value) })
                        }
                        placeholder="(555) 123-4567"
                        style={inputStyle(!!errors.phone)}
                      />
                    </Field>

                    <Field label="Email" required error={errors.email}>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="jane@acme.com"
                        style={inputStyle(!!errors.email)}
                      />
                    </Field>

                    <Field label="Website" error={errors.website}>
                      <input
                        type="url"
                        value={form.website}
                        onChange={(e) => setForm({ ...form, website: e.target.value })}
                        placeholder="acme.com"
                        style={inputStyle(false)}
                      />
                    </Field>

                    <Field label="Role" error={errors.role}>
                      <input
                        type="text"
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                        placeholder="Head of Operations"
                        style={inputStyle(false)}
                      />
                    </Field>
                  </div>

                  {status === 'error' && (
                    <p style={errorBannerStyle}>
                      Something went wrong. Please try again.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={status === 'submitting'}
                    style={{
                      ...submitStyle,
                      opacity: status === 'submitting' ? 0.6 : 1,
                      cursor: status === 'submitting' ? 'default' : 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      if (status !== 'submitting') e.currentTarget.style.background = '#2a2a2a';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#191919';
                    }}
                  >
                    {status === 'submitting' ? (
                      <>
                        <Loader2 size={16} strokeWidth={2.5} className="animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      'Submit'
                    )}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}

const Field = forwardRef<HTMLDivElement, FieldProps>(function Field(
  { label, required, error, children },
  ref,
) {
  return (
    <div ref={ref}>
      <label style={labelStyle}>
        {label}
        {required && <span style={{ marginLeft: '0.125rem', color: 'rgba(25,25,25,0.4)' }}>*</span>}
      </label>
      {children}
      {error && <p style={errorTextStyle}>{error}</p>}
    </div>
  );
});
