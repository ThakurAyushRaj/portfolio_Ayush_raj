import React, { useState, useId } from 'react';
import { Words } from '@/components/ui/Words';
import { Mail, Send, Check, Copy, MapPin, Phone } from 'lucide-react';
import { SocialButton, SocialLinksGroup } from '@/components/ui/SocialButton';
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
    <section id="contact" className="py-20 md:py-28 border-t border-fam-line relative">
      {/* Ambient background light */}
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[300px] glow-orb glow-cyan rounded-full pointer-events-none -z-10" />

      <div className="space-y-12">
        {/* Header */}
        <div className="space-y-4">
          <div data-reveal="up" className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-fam-accent/10 border border-fam-accent/20 text-xs font-mono text-fam-accent">
            <Mail className="w-4 h-4 text-fam-accent" />
            <span>Get in touch</span>
          </div>
          <h2 data-reveal="words" className="text-4xl sm:text-5xl font-display font-extrabold text-fam-text tracking-tight">
            <Words text="Let's Build" />{' '}
              <Words text="Together" start={2} className="text-gradient-blue" />
          </h2>
          <p data-reveal="up" style={{ '--rd': '0.3s' } as React.CSSProperties} className="text-fam-muted max-w-2xl text-base leading-relaxed">
            Open to Software Development Engineer roles and full-stack project work. Email, call, or send a message below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Direct Contact Info Cards */}
          <div data-reveal="up" style={{ '--rd': '0.1s' } as React.CSSProperties} className="lg:col-span-5 space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl glass-panel border border-fam-line space-y-6 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h3 className="text-2xl font-bold font-display text-fam-text whitespace-nowrap">Reach me directly</h3>
                {/* Rotating Gradient Social Buttons in Card Header */}
                <SocialLinksGroup />
              </div>
              <p className="text-sm text-fam-muted leading-relaxed">
                Reach out directly via email, phone, GitHub, LinkedIn, or the contact terminal. I typically respond within 24 hours.
              </p>

              <div className="space-y-4 pt-2">
                {/* Email Item with Copy */}
                <div className="p-4 rounded-xl bg-fam-surface-2 border border-fam-line flex items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3.5 overflow-hidden">
                    <div style={{ transform: 'scale(0.9)', transformOrigin: 'left center' }}>
                      <SocialButton type="email" />
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-xs font-mono text-fam-muted">Email</div>
                      <div className="text-sm font-mono text-fam-text truncate font-semibold">{directEmail}</div>
                    </div>
                  </div>
                  <CreepyButton
                    onClick={handleCopyEmail}
                    variant="ghost"
                    className="creepy-btn--sm flex-shrink-0 text-xs font-mono font-bold uppercase tracking-wider"
                    coverClassName="px-4"
                    aria-label="Copy email address"
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span aria-live="polite">{copiedEmail ? 'Copied' : 'Copy'}</span>
                  </CreepyButton>
                </div>

                {/* Phone Item */}
                <div className="p-4 rounded-xl bg-fam-surface-2 border border-fam-line flex items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3.5 overflow-hidden">
                    <div className="Btn cursor-default flex-shrink-0" style={{ transform: 'scale(0.9)', transformOrigin: 'left center' }}>
                      <div className="BG bg-phone" />
                      <div className="svgContainer">
                        <Phone className="w-5 h-5 text-fam-text" />
                      </div>
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-xs font-mono text-fam-muted">Phone / WhatsApp</div>
                      <a href={`tel:${directPhone.replace(/\s+/g, '')}`} className="text-sm font-mono text-fam-text font-semibold hover:text-fam-accent transition-colors">
                        {directPhone}
                      </a>
                    </div>
                  </div>
                  <CreepyButton
                    onClick={handleCopyPhone}
                    variant="ghost"
                    className="creepy-btn--sm flex-shrink-0 text-xs font-mono font-bold uppercase tracking-wider"
                    coverClassName="px-4"
                    aria-label="Copy phone number"
                  >
                    {copiedPhone ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span aria-live="polite">{copiedPhone ? 'Copied' : 'Copy'}</span>
                  </CreepyButton>
                </div>

                {/* Location Item */}
                <div className="p-4 rounded-xl bg-fam-surface-2 border border-fam-line flex items-center gap-3.5 shadow-sm">
                  <div className="Btn cursor-default flex-shrink-0" style={{ transform: 'scale(0.9)', transformOrigin: 'left center' }}>
                    <div className="BG bg-location" />
                    <div className="svgContainer">
                      <MapPin className="w-5 h-5 text-fam-text" />
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-mono text-fam-muted">Location</div>
                    <div className="text-sm font-medium text-fam-text">Greater Noida, Uttar Pradesh, India</div>
                  </div>
                </div>

                {/* GitHub Item */}
                <div className="p-4 rounded-xl bg-fam-surface-2 border border-fam-line flex items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3.5 overflow-hidden">
                    <div style={{ transform: 'scale(0.9)', transformOrigin: 'left center' }}>
                      <SocialButton type="github" />
                    </div>
                    <div>
                      <div className="text-xs font-mono text-fam-muted">GitHub</div>
                      <a
                        href="https://github.com/ThakurAyushRaj"
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-fam-text hover:text-fam-accent transition-colors"
                      >
                        github.com/ThakurAyushRaj
                      </a>
                    </div>
                  </div>
                </div>

                {/* LinkedIn Item */}
                <div className="p-4 rounded-xl bg-fam-surface-2 border border-fam-line flex items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3.5 overflow-hidden">
                    <div style={{ transform: 'scale(0.9)', transformOrigin: 'left center' }}>
                      <SocialButton type="linkedin" />
                    </div>
                    <div>
                      <div className="text-xs font-mono text-fam-muted">LinkedIn</div>
                      <a
                        href="https://www.linkedin.com/in/ayush-raj-8348a9260"
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-fam-text hover:text-fam-accent transition-colors"
                      >
                        linkedin.com/in/ayush-raj-8348a9260
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Cyber Glitch Form Container */}
          <div data-reveal="up" style={{ '--rd': '0.22s' } as React.CSSProperties} className="lg:col-span-7">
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
                    <span className="bg-[#ffbd2e]" />
                    <span className="bg-[#27c93f]" />
                  </div>
                </div>

                <div className="glitch-card-body p-6 sm:p-8">
                  {isSubmitted ? (
                    <div className="py-10 text-center space-y-4 animate-in fade-in zoom-in-95">
                      <div className="w-16 h-16 rounded-2xl bg-fam-accent/10 text-fam-accent border border-fam-accent/20 flex items-center justify-center mx-auto shadow-lg shadow-fam-accent/10">
                        <Check className="w-8 h-8" />
                      </div>
                      <h3 className="text-2xl font-bold font-display text-fam-text">Message sent</h3>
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
                        <h3 className="text-xl font-bold font-display text-fam-text tracking-wide uppercase">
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
          </div>
        </div>
      </div>
    </section>
  );
};
