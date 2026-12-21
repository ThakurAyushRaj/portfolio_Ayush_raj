import React, { useState } from 'react';
import { Words } from '@/components/ui/Words';
import { motion, AnimatePresence } from 'framer-motion';
import { gridStagger, riseItem, reflow } from '@/lib/motionVariants';
import { Code2, Server, Database, Smartphone, Cloud, AudioLines, Sparkles, CheckCircle2, Terminal, RotateCw, LayoutGrid } from 'lucide-react';
import { GlassIcons, GlassIconsItem } from '@/components/ui/glass-icons';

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

export const Skills: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [flippedCardTitle, setFlippedCardTitle] = useState<string | null>(null);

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

  const toggleFlip = (title: string) => {
    setFlippedCardTitle(prev => (prev === title ? null : title));
  };

  return (
    <section id="skills" className="py-20 md:py-28 border-t border-fam-line relative">
      {/* Background radial highlight */}
      <div className="absolute top-1/3 left-0 w-[400px] h-[250px] glow-orb glow-emerald rounded-full pointer-events-none -z-10" />

      <div className="space-y-12">
        {/* Header */}
        <div className="space-y-4">
          <div data-reveal="up" className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-fam-accent/10 border border-fam-accent/20 text-xs font-mono text-fam-accent">
            <Sparkles className="w-4 h-4 text-fam-accent" />
            <span>6 skill groups</span>
          </div>
          <h2 data-reveal="words" className="text-4xl sm:text-5xl font-display font-extrabold text-fam-text tracking-tight">
            <Words text="Tech" />{' '}
              <Words text="Stack" start={1} className="text-gradient-emerald" />
          </h2>
          <p data-reveal="up" style={{ '--rd': '0.3s' } as React.CSSProperties} className="text-fam-muted max-w-2xl text-base leading-relaxed">
            Pick a group below to filter. Hover or tap a card to see the tools in it.
          </p>
        </div>

        {/* React Bits GlassIcons Interactive Hub replaces text filter pills */}
        <div className="w-full">
          <GlassIcons items={glassItems} className="my-2" />
        </div>

        {/* Uiverse.io Flip Cards Grid */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          variants={gridStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.12 }}
        >
          <AnimatePresence mode="popLayout">
            {filteredCategories.map((cat) => {
              const isFlipped = flippedCardTitle === cat.title;

              return (
                <motion.div
                  key={cat.title}
                  layout="position"
                  variants={riseItem}
                  exit="exit"
                  transition={reflow}
                >
                  <div
                    className={`flip-card ${isFlipped ? 'flipped' : ''}`}
                    onClick={() => toggleFlip(cat.title)}
                  >
                    <div className="flip-card-inner">
                      {/* FRONT OF THE CARD - ONLY HEADING & SUB-HEADING (DARK GLASS THEME) */}
                      <div className={`flip-card-front flex flex-col justify-between ${cat.topBorderClass}`}>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="Btn cursor-default flex-shrink-0" style={{ transform: 'scale(0.85)', transformOrigin: 'left center' }}>
                              <div className={`BG ${cat.bgClass}`} />
                              <div className="svgContainer">
                                {cat.icon}
                              </div>
                            </div>
                            <span className={`text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full border ${cat.badgeBg}`}>
                              {cat.category}
                            </span>
                          </div>

                          {/* HEADING */}
                          <h3 className="title text-left text-fam-text font-display pt-2 text-xl font-bold tracking-tight">
                            {cat.title}
                          </h3>

                          {/* SUB-HEADING / DESCRIPTION */}
                          <p className="text-xs text-fam-muted leading-relaxed pt-1">
                            {cat.description}
                          </p>
                        </div>

                        {/* CARD FRONT FOOTER HINT */}
                        <div className="pt-4 border-t border-fam-line flex items-center justify-between text-xs font-mono text-fam-muted">
                          <span className="flex items-center gap-1.5 text-fam-accent font-medium">
                            <RotateCw className="w-3.5 h-3.5 animate-spin-slow text-fam-accent" />
                            Hover to see tools
                          </span>
                          <span className="text-[10px] text-fam-muted font-mono">Flip ➔</span>
                        </div>
                      </div>

                      {/* BACK OF THE CARD - DETAILED TECH STACK (DARK GLASS THEME) */}
                      <div className={`flip-card-back ${cat.topBorderClass}`}>
                        <div className="space-y-3 flex-1 flex flex-col justify-between overflow-hidden">
                          <div>
                            <div className="flex items-center justify-between mb-3 border-b border-fam-line pb-2.5">
                              <div className="flex items-center gap-2.5">
                                <div className="Btn cursor-default flex-shrink-0" style={{ transform: 'scale(0.75)', transformOrigin: 'left center' }}>
                                  <div className={`BG ${cat.bgClass}`} />
                                  <div className="svgContainer">
                                    {cat.icon}
                                  </div>
                                </div>
                                <h3 className="text-sm font-bold text-fam-text font-display">
                                  {cat.title}
                                </h3>
                              </div>
                              <span className={`text-[9px] font-mono px-2 py-0.5 rounded border ${cat.badgeBg}`}>
                                {cat.skills.length} Tools
                              </span>
                            </div>

                            {/* DETAILED TECH STACK LIST - EXACT SAME STYLE FOR ALL ITEMS */}
                            <div className="skill-scroll space-y-1.5 overflow-y-auto max-h-[160px] pr-1 pb-1">
                              {cat.skills.map((skill, i) => (
                                <div 
                                  key={i}
                                  className={`flex items-center justify-between p-2 rounded-lg text-xs font-mono transition-colors ${
                                    skill.highlight 
                                      ? 'bg-fam-surface-2 text-fam-text border border-fam-line' 
                                      : 'text-fam-muted hover:text-fam-text dark:hover:text-fam-muted'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-fam-accent shrink-0" />
                                    <span>{skill.name}</span>
                                  </div>
                                  {skill.level && (
                                    <span className="text-[9px] text-fam-muted bg-fam-surface-2 px-2.5 py-0.5 rounded-md border border-fam-line font-sans font-medium">
                                      {skill.level}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* CARD BACK FOOTER */}
                          <div className="pt-2 border-t border-fam-line flex items-center justify-between text-xs font-mono text-fam-muted">
                            <span className="flex items-center gap-1.5 text-fam-accent font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 text-fam-accent" />
                              Tools
                            </span>
                            <span className="text-[10px] text-fam-muted font-mono">Back ↩</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};

