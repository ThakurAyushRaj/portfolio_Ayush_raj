import React, { useState, useId } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { Mail, Send, Check, Copy, MapPin, Phone } from 'lucide-react';
import { SocialLinksGroup } from '@/components/ui/SocialButton';
import { CreepyButton } from '@/components/ui/CreepyButton';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const subjectId = useId();
  const messageId = useId();

  const directEmail = 'rajayush226@gmail.com';
  const directPhone = '+91 91358 31645';

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(directEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleCopyPhone = () => {
    navigator.clipboard.writeText(directPhone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2500);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }
    if (!formData.message.trim()) {
      newErrors.message = 'Message content is required';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters long';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setErrors({});
    }, 1000);
  };

  return (
    <section id="contact" className="py-12 md:py-16 border-t border-fam-line relative">

      <div className="space-y-8 md:space-y-10">
        {/* Header */}
        <SectionHeader index="05" label="Get in touch" icon={<Mail />} lead="Let's Build" accent="Together">
          Open to Software Development Engineer roles and full-stack project work. Email, call, or send a message below.
        </SectionHeader>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left column: the address large, then the rest as a ruled list */}
          <SpotlightCard className="lg:col-span-5" tilt={1.5}>
            <div className="p-5 sm:p-6 md:p-9 space-y-8">
            <div className="space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted">Reach me directly</p>
              <a
                href={`mailto:${directEmail}`}
                className="contact-mail inline-block font-display text-[clamp(1.35rem,2.3vw,2rem)] leading-[1.15] tracking-[-0.02em] text-fam-text [overflow-wrap:anywhere]"
              >
                {directEmail}
              </a>
              <div className="flex flex-wrap items-center gap-3">
                <CreepyButton
                  onClick={handleCopyEmail}
                  variant="ghost"
                  className="creepy-btn--sm text-xs font-mono font-bold uppercase tracking-wider"
                  coverClassName="px-4"
                  aria-label="Copy email address"
                >
                  {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span aria-live="polite">{copiedEmail ? 'Copied' : 'Copy'}</span>
                </CreepyButton>
                <SocialLinksGroup />
              </div>
              <p className="text-sm text-fam-muted leading-relaxed max-w-md">
                Reach out directly via email, phone, GitHub, LinkedIn, or the contact terminal. I typically respond within 24 hours.
              </p>
            </div>

            <dl className="border-t border-fam-line">
              <div className="contact-row grid grid-cols-[5.25rem_1fr_auto] sm:grid-cols-[7.5rem_1fr_auto] items-center gap-3 py-4 border-b border-fam-line">
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5" /> Phone
                </dt>
                <dd>
                  <a href={`tel:${directPhone.replace(/\s+/g, '')}`} className="font-mono text-sm text-fam-text hover:text-fam-accent transition-colors whitespace-nowrap">
                    {directPhone}
                  </a>
                  <span className="block font-mono text-[11px] text-fam-muted">Phone / WhatsApp</span>
                </dd>
                <dd>
                  <CreepyButton
                    onClick={handleCopyPhone}
                    variant="ghost"
                    className="creepy-btn--sm text-xs font-mono font-bold uppercase tracking-wider"
                    coverClassName="px-4"
                    aria-label="Copy phone number"
                  >
                    {copiedPhone ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span aria-live="polite">{copiedPhone ? 'Copied' : 'Copy'}</span>
                  </CreepyButton>
                </dd>
              </div>
              <div className="contact-row grid grid-cols-[5.25rem_1fr] sm:grid-cols-[7.5rem_1fr] items-center gap-3 py-4 border-b border-fam-line">
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5" /> Location
                </dt>
                <dd className="text-sm text-fam-text">Greater Noida, Uttar Pradesh, India</dd>
              </div>
              <div className="contact-row grid grid-cols-[5.25rem_1fr] sm:grid-cols-[7.5rem_1fr] items-center gap-3 py-4 border-b border-fam-line">
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted">GitHub</dt>
                <dd>
                  <a href="https://github.com/ThakurAyushRaj" target="_blank" rel="noreferrer" className="text-sm text-fam-text hover:text-fam-accent transition-colors break-all">
                    github.com/ThakurAyushRaj <span aria-hidden="true">↗</span>
                  </a>
                </dd>
              </div>
              <div className="contact-row grid grid-cols-[5.25rem_1fr] sm:grid-cols-[7.5rem_1fr] items-center gap-3 py-4 border-b border-fam-line">
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted">LinkedIn</dt>
                <dd>
                  <a href="https://www.linkedin.com/in/ayush-raj-8348a9260" target="_blank" rel="noreferrer" className="text-sm text-fam-text hover:text-fam-accent transition-colors break-all">
                    linkedin.com/in/ayush-raj-8348a9260 <span aria-hidden="true">↗</span>
                  </a>
                </dd>
              </div>
            </dl>
            </div>
          </SpotlightCard>

          {/* Right Column: Cyber Glitch Form Container */}
          <SpotlightCard className="lg:col-span-7" tilt={1.5}>
            <div className="glitch-form-wrapper">
              <div className="glitch-card">
                {/* Header bar */}
                <div className="glitch-card-header">
                  <div className="glitch-card-title">
                    <Send className="w-4 h-4 text-[var(--fam-accent)]" />
                    <span>Send a message</span>
                  </div>
                  <div className="glitch-card-dots">
                    <span className="bg-[#ff5f56]" />
                    <span className="bg-[#fab7aa]" />
                    <span className="bg-[#27c93f]" />
                  </div>
                </div>

                <div className="glitch-card-body p-6 sm:p-8">
                  {isSubmitted ? (
                    <div className="py-10 text-center space-y-4 animate-in fade-in zoom-in-95">
                      <div className="w-16 h-16 rounded-2xl bg-fam-accent/10 text-fam-accent border border-fam-accent/20 flex items-center justify-center mx-auto shadow-lg shadow-fam-accent/10">
                        <Check className="w-8 h-8" />
                      </div>
                      <h3 className="text-2xl font-medium font-display text-fam-text">Message sent</h3>
                      <p className="text-fam-muted text-sm max-w-md mx-auto leading-relaxed font-mono">
                        Thanks for writing. Your message is in my inbox and I'll reply soon.
                      </p>
                      <button
                        onClick={() => setIsSubmitted(false)}
                        className="mt-4 px-6 py-3 rounded-xl bg-fam-surface-2 border border-fam-accent/30 hover:border-fam-accent text-[var(--fam-accent)] text-xs font-mono transition-all min-h-[44px]"
                      >
                        Send Another Transmission
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} noValidate className="space-y-6">
                      <div className="border-b border-fam-accent/20 pb-3 mb-6">
                        <h3 className="text-xl font-medium font-display text-fam-text tracking-wide uppercase">
                          Send a Direct Message
                        </h3>
                        <p className="text-xs font-mono text-fam-muted mt-1">
                          Write to me about a role, a project, or just to say hi.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {/* Name Field - eslam-hany Cyber Input */}
                        <div>
                          <div className="eslam-input-container">
                            <input
                              id={nameId}
                              name="name"
                              type="text"
                              placeholder="Your Full Name *"
                              value={formData.name}
                              onChange={e => setFormData({ ...formData, name: e.target.value })}
                              className="eslam-input"
                              required
                            />
                            <span className="eslam-topline" />
                            <span className="eslam-underline" />
                            <label htmlFor={nameId} className="eslam-label">
                              Your Full Name *
                            </label>
                          </div>
                          {errors.name && (
                            <p role="alert" className="text-xs text-fam-danger font-mono pl-1 pt-1">
                              {errors.name}
                            </p>
                          )}
                        </div>

                        {/* Email Field - eslam-hany Cyber Input */}
                        <div>
                          <div className="eslam-input-container">
                            <input
                              id={emailId}
                              name="email"
                              type="email"
                              placeholder="Email Address *"
                              value={formData.email}
                              onChange={e => setFormData({ ...formData, email: e.target.value })}
                              className="eslam-input"
                              required
                            />
                            <span className="eslam-topline" />
                            <span className="eslam-underline" />
                            <label htmlFor={emailId} className="eslam-label">
                              Email Address *
                            </label>
                          </div>
                          {errors.email && (
                            <p role="alert" className="text-xs text-fam-danger font-mono pl-1 pt-1">
                              {errors.email}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Subject Field - eslam-hany Cyber Input */}
                      <div>
                        <div className="eslam-input-container">
                          <input
                            id={subjectId}
                            name="subject"
                            type="text"
                            placeholder="Subject / Purpose *"
                            value={formData.subject}
                            onChange={e => setFormData({ ...formData, subject: e.target.value })}
                            className="eslam-input"
                            required
                          />
                          <span className="eslam-topline" />
                          <span className="eslam-underline" />
                          <label htmlFor={subjectId} className="eslam-label">
                            Subject / Purpose *
                          </label>
                        </div>
                        {errors.subject && (
                          <p role="alert" className="text-xs text-fam-danger font-mono pl-1 pt-1">
                            {errors.subject}
                          </p>
                        )}
                      </div>

                      {/* Message Field - eslam-hany Cyber Textarea */}
                      <div>
                        <div className="eslam-input-container">
                          <textarea
                            id={messageId}
                            name="message"
                            rows={4}
                            placeholder="Message / Details *"
                            value={formData.message}
                            onChange={e => setFormData({ ...formData, message: e.target.value })}
                            className="eslam-input eslam-textarea"
                            required
                          />
                          <span className="eslam-topline" />
                          <span className="eslam-underline" />
                          <label htmlFor={messageId} className="eslam-label">
                            Message / Details *
                          </label>
                        </div>
                        {errors.message && (
                          <p role="alert" className="text-xs text-fam-danger font-mono pl-1 pt-1">
                            {errors.message}
                          </p>
                        )}
                      </div>

                      {/* Glitch Submit Button */}
                      <CreepyButton
                        type="submit"
                        disabled={isSubmitting}
                        variant="ghost"
                        className="w-full text-sm font-bold font-mono uppercase tracking-[0.2em]"
                        coverClassName="py-4"
                      >
                        <Send className="w-4 h-4" />
                        <span>{isSubmitting ? 'Sending...' : 'Send message'}</span>
                      </CreepyButton>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
};
