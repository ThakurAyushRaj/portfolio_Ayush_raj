import React from 'react';
import { Github, Mail, ArrowUp, FileText } from 'lucide-react';
import { SocialLinksGroup } from '@/components/ui/SocialButton';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { smoothScrollTo } from '@/lib/smoothScroll';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    smoothScrollTo(0);
  };

  return (
    <footer className="site-footer border-t border-fam-line bg-fam-surface-2 pt-16 pb-12 relative overflow-hidden">
      {/* Top Gradient Divider Line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-fam-accent/45 to-transparent" />

      {/* Visual background ambient glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[600px] h-[180px] glow-orb glow-blue pointer-events-none -z-10" />

      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-12">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand & Mission */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img 
                src="/image_77dcd00e-removebg-preview.png" 
                alt="AR Logo" 
                className="w-[3.2rem] h-[3.2rem] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
              />
              <span className="font-display font-extrabold text-[1.4rem] tracking-tight text-fam-text">
                Ayush Raj
              </span>
            </div>
            <p className="text-fam-muted text-sm max-w-sm leading-relaxed">
              Software Development Engineer and full-stack developer building MERN platforms, React Native solutions, and CRM, EMR, and HRMS products.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-fam-surface-2 border border-fam-line text-xs font-mono text-fam-muted shadow-sm">
              <span className="w-2 h-2 rounded-full bg-fam-accent animate-pulse" />
              <span>Greater Noida, UP, India • Open to remote work</span>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-mono font-semibold text-fam-muted uppercase tracking-wider">Navigation</div>
            <ul className="space-y-2 text-sm text-fam-muted font-medium">
              <li><a href="#hero" className="hover:text-fam-accent transition-colors">Home</a></li>
              <li><a href="#experience" className="hover:text-fam-accent transition-colors">Experience</a></li>
              <li><a href="#projects" className="hover:text-fam-accent transition-colors">Projects</a></li>
              <li><a href="#skills" className="hover:text-fam-accent transition-colors">Skills</a></li>
              <li><a href="#education" className="hover:text-fam-accent transition-colors">Education</a></li>
              <li><a href="#contact" className="hover:text-fam-accent transition-colors">Contact</a></li>
            </ul>
          </div>

          {/* Social & Connect */}
          <div className="md:col-span-4 space-y-4">
            <div className="text-xs font-mono font-semibold text-fam-muted uppercase tracking-wider">Connect</div>
            
            {/* Uiverse Rotating Gradient Social Buttons */}
            <div className="pt-1 pb-2">
              <SocialLinksGroup />
            </div>

            <div className="flex flex-col gap-2.5">
              <a
                href="https://github.com/ThakurAyushRaj"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 p-3 rounded-xl bg-fam-surface-2 hover:bg-fam-surface-2 border border-fam-line text-xs font-mono text-fam-muted hover:text-fam-text transition-colors w-max min-h-[42px]"
              >
                <Github className="w-4 h-4 text-fam-accent" />
                <span>github.com/ThakurAyushRaj</span>
              </a>

              <a
                href="mailto:rajayush226@gmail.com"
                className="inline-flex items-center gap-3 p-3 rounded-xl bg-fam-surface-2 hover:bg-fam-surface-2 border border-fam-line text-xs font-mono text-fam-muted hover:text-fam-text transition-colors w-max min-h-[42px]"
              >
                <Mail className="w-4 h-4 text-fam-accent" />
                <span>rajayush226@gmail.com</span>
              </a>

              <a
                href="/Ayush_Raj_CV.pdf"
                download="Ayush_Raj_CV.pdf"
                className="inline-flex items-center gap-3 p-3 rounded-xl bg-fam-surface-2 hover:bg-fam-surface-2 border border-fam-line text-xs font-mono text-fam-muted hover:text-fam-text transition-colors w-max min-h-[42px]"
              >
                <FileText className="w-4 h-4 text-fam-accent" />
                <span>Download resume</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-fam-line flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-fam-muted">
          <p>© {new Date().getFullYear()} Ayush Raj. Engineered with React, TypeScript & Tailwind CSS.</p>

          <CreepyButton
            onClick={scrollToTop}
            variant="ghost"
            className="creepy-btn--sm text-xs font-mono"
            coverClassName="px-4"
            aria-label="Scroll back to top"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </CreepyButton>
        </div>
      </div>
    </footer>
  );
};
