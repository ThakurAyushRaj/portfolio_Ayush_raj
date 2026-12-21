import React from 'react';
import { Words } from '@/components/ui/Words';
import { motion } from 'framer-motion';
import { GraduationCap, MapPin, CheckCircle2 } from 'lucide-react';

interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  location: string;
  details?: string;
  highlight?: boolean;
  score?: string;
}

export const Education: React.FC = () => {
  const educationList: EducationItem[] = [
    {
      degree: 'Bachelor of Technology (B.Tech), Computer Science',
      institution: 'IIMT College of Engineering',
      period: '2021 – 2025',
      location: 'Greater Noida, Uttar Pradesh, India',
      details: 'Core engineering coursework in Data Structures & Algorithms, Database Management Systems, Operating Systems, Computer Networks, Object-Oriented Programming, and Full Stack Web Architecture.',
      highlight: true
    },
    {
      degree: 'Class XII (Senior Secondary — Science)',
      institution: 'Bihar School Examination Board (BSEB)',
      period: '2021',
      location: 'Patna, Bihar, India',
      details: 'Specialization in Mathematics, Physics, Chemistry, and Computer Applications with foundational problem-solving principles.',
      highlight: false
    },
    {
      degree: 'Class X (Secondary Education)',
      institution: 'Central Board of Secondary Education (CBSE)',
      period: '2019',
      location: 'New Delhi, India',
      details: 'Comprehensive foundational curriculum in Science, Mathematics, and Computer Science fundamentals.',
      highlight: false
    }
  ];

  return (
    <section id="education" className="py-20 md:py-28 border-t border-fam-line relative">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/4 w-[450px] h-[250px] glow-orb glow-indigo rounded-full pointer-events-none -z-10" />

      <div className="space-y-12">
        {/* Section Header */}
        <div className="space-y-4">
          <div data-reveal="up" className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-fam-accent/10 border border-fam-accent/20 text-xs font-mono text-fam-accent">
            <GraduationCap className="w-4 h-4 text-fam-accent" />
            <span>B.Tech, Computer Science</span>
          </div>
          <h2 data-reveal="words" className="text-4xl sm:text-5xl font-display font-extrabold text-fam-text tracking-tight">
            <Words text="Where I" />{' '}
              <Words text="Studied" start={2} className="text-gradient-purple" />
          </h2>
          <p data-reveal="up" style={{ '--rd': '0.3s' } as React.CSSProperties} className="text-fam-muted max-w-2xl text-base leading-relaxed">
            My engineering degree, and the school years before it.
          </p>
        </div>

        {/* 3 Education Cards in 1 Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {educationList.map((edu, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className={`edu-card relative overflow-hidden rounded-2xl bg-fam-surface-2 border h-64 sm:h-[280px] transition-all group shadow-lg ${
                edu.highlight ? 'border-fam-accent/35 bg-fam-accent/[0.06]' : 'border-fam-line'
              }`}
            >
              {/* Main Card Content */}
              <div className="p-6 h-full flex flex-col justify-start space-y-4">
                <div className="flex items-center justify-between">
                  <div className="Btn cursor-default flex-shrink-0" style={{ transform: 'scale(0.85)', transformOrigin: 'left center' }}>
                    <div className="BG bg-indigo" />
                    <div className="svgContainer">
                      <GraduationCap className="w-5 h-5 text-fam-text" />
                    </div>
                  </div>
                  <span className="text-xs font-mono text-fam-muted bg-fam-surface-2 px-3 py-1 rounded-lg border border-fam-line font-semibold shadow-inner">
                    {edu.period}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold text-fam-text font-display leading-snug">
                    {edu.degree}
                  </h3>
                  <p className="text-sm text-fam-accent font-medium font-sans">
                    {edu.institution}
                  </p>
                  <p className="text-xs text-fam-muted flex items-center gap-1.5 pt-1 font-mono">
                    <MapPin className="w-3.5 h-3.5 text-fam-muted flex-shrink-0" />
                    <span>{edu.location}</span>
                  </p>
                </div>
              </div>

              {/* Uiverse Slide-up Details Overlay */}
              <div className="edu-slide absolute bottom-0 left-0 w-full bg-fam-surface-2 shadow-[0_3px_10px_rgba(0,0,0,0.2)] text-fam-text overflow-hidden h-[3.2em] group-hover:h-[12em] sm:group-hover:h-[10em] transition-[height] duration-500 ease-in-out p-[0.8em] px-5 flex flex-col justify-start border-t border-fam-line">
                <div className="flex items-center justify-between font-bold text-sm text-fam-accent">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Completed & Verified
                  </span>
                  <span className="text-[10px] font-mono text-fam-muted uppercase tracking-widest font-bold">
                    {idx === 0 ? 'DEGREE' : 'SECONDARY'}
                  </span>
                </div>
                
                {edu.details && (
                  <p className="text-[0.8em] text-fam-muted leading-relaxed mt-[1.2em] font-sans opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                    {edu.details}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
