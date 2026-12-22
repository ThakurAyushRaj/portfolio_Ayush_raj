import React, { useState } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { gridStagger, riseItem, reflow } from '@/lib/motionVariants';
import { Code2, Server, Database, Smartphone, Cloud, AudioLines, Sparkles, Terminal, LayoutGrid } from 'lucide-react';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { GlassIcons, GlassIconsItem } from '@/components/ui/glass-icons';
import { GlassIcon } from '@/components/ui/GlassIcon';

interface SkillCategory {
  title: string;
  category: 'Languages' | 'Frontend & Mobile' | 'Backend' | 'Database' | 'AI & Voice' | 'Cloud & Tools';
  icon: React.ReactNode;
  topBorderClass: string;
  badgeBg: string;
  bgClass: string;
  description: string;
  // level is left out where the CV names a skill without a level.
  skills: { name: string; level?: string; highlight?: boolean }[];
}

// Bento spans on large screens for the "All" view, in category order.
const BENTO_SPANS = ['lg:col-span-2', 'lg:col-span-4', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-3'];
// The CV's levels drawn as a 3-step meter.
const LEVEL_SEGMENTS: Record<string, number> = { Advanced: 3, Proficient: 2 };
const meterStagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const meterFill = {
  hidden: { scaleX: 0 },
  show: (seg: number) => ({ scaleX: 1, transition: { duration: 0.45, delay: seg * 0.12, ease: [0.22, 1, 0.36, 1] as const } }),
};

export const Skills: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const glassItems: GlassIconsItem[] = [
    {
      icon: <LayoutGrid className="w-6 h-6 text-fam-text" />,
      color: 'slate',
      label: 'All',
      active: selectedCategory === 'All',
      onClick: () => setSelectedCategory('All')
    },
    {
      icon: <Terminal className="w-6 h-6 text-fam-text" />,
      color: 'blue',
      label: 'Languages',
      active: selectedCategory === 'Languages',
      onClick: () => setSelectedCategory('Languages')
    },
    {
      icon: <Smartphone className="w-6 h-6 text-fam-text" />,
      color: 'purple',
      label: 'Frontend & Mobile',
      active: selectedCategory === 'Frontend & Mobile',
      onClick: () => setSelectedCategory('Frontend & Mobile')
    },
    {
      icon: <Server className="w-6 h-6 text-fam-text" />,
      color: 'green',
      label: 'Backend',
      active: selectedCategory === 'Backend',
      onClick: () => setSelectedCategory('Backend')
    },
    {
      icon: <Database className="w-6 h-6 text-fam-text" />,
      color: 'orange',
      label: 'Databases',
      active: selectedCategory === 'Database',
      onClick: () => setSelectedCategory('Database')
    },
    {
      icon: <AudioLines className="w-6 h-6 text-fam-text" />,
      color: 'red',
      label: 'AI & Voice',
      active: selectedCategory === 'AI & Voice',
      onClick: () => setSelectedCategory('AI & Voice')
    },
    {
      icon: <Cloud className="w-6 h-6 text-fam-text" />,
      color: 'indigo',
      label: 'Cloud & Tools',
      active: selectedCategory === 'Cloud & Tools',
      onClick: () => setSelectedCategory('Cloud & Tools')
    }
  ];

  const categories: SkillCategory[] = [
    {
      title: 'Languages',
      category: 'Languages',
      icon: <Code2 className="w-5 h-5 text-fam-text" />,
      topBorderClass: 'border-t-2 border-t-fam-accent',
      badgeBg: 'bg-fam-accent/10 text-fam-accent border-fam-accent/20',
      bgClass: 'bg-blue',
      description: 'The languages behind my web, mobile and backend work.',
      skills: [
        { name: 'JavaScript (ES6+)', level: 'Advanced', highlight: true },
        { name: 'TypeScript', level: 'Advanced', highlight: true },
        { name: 'Dart', level: 'Proficient', highlight: true },
        { name: 'SQL' }
      ]
    },
    {
      title: 'Frontend & Mobile',
      category: 'Frontend & Mobile',
      icon: <Smartphone className="w-5 h-5 text-fam-text" />,
      topBorderClass: 'border-t-2 border-t-fam-accent',
      badgeBg: 'bg-fam-accent/10 text-fam-accent border-fam-accent/20',
      bgClass: 'bg-purple',
      description: 'Responsive web apps and cross-platform mobile apps.',
      skills: [
        { name: 'React.js', level: 'Advanced', highlight: true },
        { name: 'React Native', level: 'Advanced', highlight: true },
        { name: 'Flutter', level: 'Proficient', highlight: true },
        { name: 'HTML5', level: 'Advanced' },
        { name: 'CSS3', level: 'Advanced' },
        { name: 'Tailwind CSS', level: 'Advanced', highlight: true },
        { name: 'Framer Motion', level: 'Proficient' },
        { name: 'Expo SDK', level: 'Advanced' }
      ]
    },
    {
      title: 'Backend',
      category: 'Backend',
      icon: <Server className="w-5 h-5 text-fam-text" />,
      topBorderClass: 'border-t-2 border-t-fam-accent',
      badgeBg: 'bg-fam-accent/10 text-fam-accent border-fam-accent/20',
      bgClass: 'bg-emerald',
      description: 'Node.js services, REST APIs and webhooks.',
      skills: [
        { name: 'Node.js', level: 'Advanced', highlight: true },
        { name: 'Express.js', level: 'Advanced', highlight: true },
        { name: 'REST APIs', level: 'Advanced', highlight: true },
        { name: 'Webhooks' },
        { name: 'Slack Bot & Google Sheets API', level: 'Advanced' }
      ]
    },
    {
      title: 'Databases',
      category: 'Database',
      icon: <Database className="w-5 h-5 text-fam-text" />,
      topBorderClass: 'border-t-2 border-t-fam-accent',
      badgeBg: 'bg-fam-accent/10 text-fam-accent border-fam-accent/20',
      bgClass: 'bg-amber',
      description: 'Relational and NoSQL schema design for the products I build.',
      skills: [
        { name: 'Supabase (PostgreSQL)', highlight: true },
        { name: 'MongoDB & Mongoose', level: 'Advanced', highlight: true },
        { name: 'MySQL', level: 'Advanced', highlight: true },
        { name: 'Firebase Firestore & Auth', level: 'Advanced', highlight: true },
        { name: 'Firebase Cloud Messaging (FCM)', level: 'Advanced' }
      ]
    },
    {
      title: 'AI & Voice',
      category: 'AI & Voice',
      icon: <AudioLines className="w-5 h-5 text-fam-text" />,
      topBorderClass: 'border-t-2 border-t-fam-accent',
      badgeBg: 'bg-fam-accent/10 text-fam-accent border-fam-accent/20',
      bgClass: 'bg-rose',
      description: 'AI voice calling, telephony and WhatsApp messaging.',
      skills: [
        { name: 'OpenAI API', highlight: true },
        { name: 'Sarvam AI (STT / TTS)', highlight: true },
        { name: 'LiveKit', highlight: true },
        { name: 'Vobiz Voice API', level: 'Advanced', highlight: true },
        { name: 'Meta WhatsApp Business API', level: 'Advanced', highlight: true }
      ]
    },
    {
      title: 'Cloud & Tools',
      category: 'Cloud & Tools',
      icon: <Cloud className="w-5 h-5 text-fam-text" />,
      topBorderClass: 'border-t-2 border-t-fam-accent',
      badgeBg: 'bg-fam-accent/10 text-fam-accent border-fam-accent/20',
      bgClass: 'bg-cyan',
      description: 'Cloud, version control, deployment, and agile teamwork.',
      skills: [
        { name: 'AWS (EC2, S3)', level: 'Proficient', highlight: true },
        { name: 'Git & GitHub', level: 'Advanced', highlight: true },
        { name: 'Vercel', level: 'Advanced' },
        { name: 'Agile / Scrum & Code Reviews', level: 'Advanced', highlight: true },
        { name: 'Postman', level: 'Advanced' },
        { name: 'Facebook Developer Apps', level: 'Advanced' }
      ]
    }
  ];

  const filteredCategories = selectedCategory === 'All'
    ? categories
    : categories.filter(c => c.category === selectedCategory);


  return (
    <section id="skills" className="py-12 md:py-16 border-t border-fam-line relative">

      <div className="space-y-8 md:space-y-10">
        {/* Header */}
        <SectionHeader index="03" label="6 skill groups" icon={<Sparkles />} lead="Tech" accent="Stack">
          Pick a group below to filter the list.
        </SectionHeader>

        {/* React Bits GlassIcons Interactive Hub replaces text filter pills */}
        <div className="w-full">
          <GlassIcons items={glassItems} />
        </div>

        {/* Bento of spotlight cards, every tool listed with its level */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5"
          variants={gridStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.12 }}
        >
          <AnimatePresence mode="popLayout">
            {filteredCategories.map((cat) => {
              const idx = categories.indexOf(cat);
              const span = selectedCategory === 'All' ? BENTO_SPANS[idx] ?? 'lg:col-span-3' : 'md:col-span-2 lg:col-span-6';
              // Two columns only where the card is wide enough for both: the 4-of-6 card on
              // desktop, or a single filtered group spanning the full row from tablets up.
              const cols = selectedCategory !== 'All' ? 'md:grid-cols-2' : span.includes('col-span-4') ? 'lg:grid-cols-2' : '';
              return (
                <motion.div
                  key={cat.title}
                  layout="position"
                  variants={riseItem}
                  exit="exit"
                  transition={reflow}
                  className={span}
                >
                  <SpotlightCard as="article" reveal={false} tilt={2.5} className="h-full">
                    <div className="relative p-6 md:p-8 space-y-6 overflow-hidden rounded-[inherit] h-full">
                      <span className="spot-numeral absolute -right-1 -top-4 text-[7rem] select-none" aria-hidden="true">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="relative flex items-start gap-4">
                        <motion.span
                          className="block w-12 h-12 shrink-0 [&_svg]:w-5 [&_svg]:h-5"
                          whileHover={{ scale: 1.06 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                          aria-hidden="true"
                        >
                          <GlassIcon className="Btn--lg Btn--follow">{cat.icon}</GlassIcon>
                        </motion.span>
                        <div className="space-y-1.5 pr-14">
                          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted">
                            <span className="text-fam-accent tabular-nums mr-2">{String(idx + 1).padStart(2, '0')}</span>
                            {cat.skills.length} tools
                          </p>
                          <h3 className="font-display text-[1.8rem] leading-[1.05] tracking-[-0.02em] text-fam-text">{cat.title}</h3>
                          <p className="text-sm text-fam-muted leading-relaxed">{cat.description}</p>
                        </div>
                      </div>

                      <motion.ul
                        className={`relative grid grid-cols-[minmax(0,1fr)] gap-x-6 ${cols}`}
                        variants={meterStagger}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: true, amount: 0.3 }}
                      >
                        {cat.skills.map((skill) => {
                          const filled = LEVEL_SEGMENTS[skill.level ?? ''] ?? 0;
                          return (
                            <li
                              key={skill.name}
                              className="flex items-center justify-between gap-3 py-2.5 border-b border-fam-line text-sm min-w-0"
                            >
                              <span className={`flex items-center gap-2 min-w-0 ${skill.highlight ? 'text-fam-text' : 'text-fam-muted'}`}>
                                <span
                                  className={`w-1 h-1 rounded-full shrink-0 ${skill.highlight ? 'bg-fam-accent' : 'bg-fam-line-strong'}`}
                                  aria-hidden="true"
                                />
                                <span className="leading-snug">{skill.name}</span>
                              </span>
                              {skill.level && (
                                <span className="flex items-center gap-2 shrink-0">
                                  <span className="sr-only">{skill.level}</span>
                                  <span className="flex gap-[3px]" aria-hidden="true">
                                    {[0, 1, 2].map((seg) => (
                                      <span key={seg} className="relative w-4 h-1.5 rounded-full bg-fam-line overflow-hidden">
                                        {seg < filled && (
                                          <motion.span
                                            className="absolute inset-0 bg-fam-accent origin-left rounded-full"
                                            variants={meterFill}
                                            custom={seg}
                                          />
                                        )}
                                      </span>
                                    ))}
                                  </span>
                                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fam-muted w-[4.6rem] text-right" aria-hidden="true">
                                    {skill.level}
                                  </span>
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </motion.ul>
                    </div>
                  </SpotlightCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};

