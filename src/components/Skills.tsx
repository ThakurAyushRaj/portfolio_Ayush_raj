import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
      icon: <LayoutGrid className="w-6 h-6 text-white" />,
      color: 'slate',
      label: 'All',
      active: selectedCategory === 'All',
      onClick: () => setSelectedCategory('All')
    },
    {
      icon: <Terminal className="w-6 h-6 text-white" />,
      color: 'blue',
      label: 'Languages',
      active: selectedCategory === 'Languages',
      onClick: () => setSelectedCategory('Languages')
    },
    {
      icon: <Smartphone className="w-6 h-6 text-white" />,
      color: 'purple',
      label: 'Frontend & Mobile',
      active: selectedCategory === 'Frontend & Mobile',
      onClick: () => setSelectedCategory('Frontend & Mobile')
    },
    {
      icon: <Server className="w-6 h-6 text-white" />,
      color: 'green',
      label: 'Backend',
      active: selectedCategory === 'Backend',
      onClick: () => setSelectedCategory('Backend')
    },
    {
      icon: <Database className="w-6 h-6 text-white" />,
      color: 'orange',
      label: 'Databases',
      active: selectedCategory === 'Database',
      onClick: () => setSelectedCategory('Database')
    },
    {
      icon: <AudioLines className="w-6 h-6 text-white" />,
      color: 'red',
      label: 'AI & Voice',
      active: selectedCategory === 'AI & Voice',
      onClick: () => setSelectedCategory('AI & Voice')
    },
    {
      icon: <Cloud className="w-6 h-6 text-white" />,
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
      icon: <Code2 className="w-5 h-5 text-zinc-800 dark:text-white" />,
      topBorderClass: 'border-t-2 border-t-blue-500',
      badgeBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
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
      icon: <Smartphone className="w-5 h-5 text-zinc-800 dark:text-white" />,
      topBorderClass: 'border-t-2 border-t-purple-500',
      badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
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
      icon: <Server className="w-5 h-5 text-zinc-800 dark:text-white" />,
      topBorderClass: 'border-t-2 border-t-emerald-500',
      badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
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
      icon: <Database className="w-5 h-5 text-zinc-800 dark:text-white" />,
      topBorderClass: 'border-t-2 border-t-amber-500',
      badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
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
      icon: <AudioLines className="w-5 h-5 text-zinc-800 dark:text-white" />,
      topBorderClass: 'border-t-2 border-t-rose-500',
      badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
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
      icon: <Cloud className="w-5 h-5 text-zinc-800 dark:text-white" />,
      topBorderClass: 'border-t-2 border-t-cyan-500',
      badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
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
    <section id="skills" className="py-24 border-t border-zinc-200 dark:border-zinc-900/80 relative">
      {/* Background radial highlight */}
      <div className="absolute top-1/3 left-0 w-[400px] h-[250px] glow-orb glow-emerald rounded-full pointer-events-none -z-10" />

      <div className="space-y-12">
        {/* Header */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-600 dark:text-amber-400">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>6 skill groups</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-display font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Tech <span className="text-gradient-emerald">Stack</span>
          </h2>
          <p className="text-zinc-600 dark:text-zinc-300 max-w-2xl text-base leading-relaxed">
            Pick a group below to filter. Hover or tap a card to see the tools in it.
          </p>
        </div>

        {/* React Bits GlassIcons Interactive Hub replaces text filter pills */}
        <div className="w-full">
          <GlassIcons items={glassItems} className="my-2" />
        </div>

        {/* Uiverse.io Flip Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="sync">
            {filteredCategories.map((cat, idx) => {
              const isFlipped = flippedCardTitle === cat.title;

              return (
                <motion.div
                  key={cat.title}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.25, 1, 0.5, 1] }}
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
                          <h3 className="title text-left text-zinc-900 dark:text-white font-display pt-2 text-xl font-bold tracking-tight">
                            {cat.title}
                          </h3>

                          {/* SUB-HEADING / DESCRIPTION */}
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed pt-1">
                            {cat.description}
                          </p>
                        </div>

                        {/* CARD FRONT FOOTER HINT */}
                        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
                          <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium">
                            <RotateCw className="w-3.5 h-3.5 animate-spin-slow text-blue-600 dark:text-blue-400" />
                            Hover to see tools
                          </span>
                          <span className="text-[10px] text-zinc-500 font-mono">Flip ➔</span>
                        </div>
                      </div>

                      {/* BACK OF THE CARD - DETAILED TECH STACK (DARK GLASS THEME) */}
                      <div className={`flip-card-back ${cat.topBorderClass}`}>
                        <div className="space-y-3 flex-1 flex flex-col justify-between overflow-hidden">
                          <div>
                            <div className="flex items-center justify-between mb-3 border-b border-zinc-200 dark:border-zinc-800/80 pb-2.5">
                              <div className="flex items-center gap-2.5">
                                <div className="Btn cursor-default flex-shrink-0" style={{ transform: 'scale(0.75)', transformOrigin: 'left center' }}>
                                  <div className={`BG ${cat.bgClass}`} />
                                  <div className="svgContainer">
                                    {cat.icon}
                                  </div>
                                </div>
                                <h3 className="text-sm font-bold text-zinc-900 dark:text-white font-display">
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
                                      ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700/50' 
                                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-300'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />
                                    <span>{skill.name}</span>
                                  </div>
                                  {skill.level && (
                                    <span className="text-[9px] text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 px-2.5 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-700 font-sans font-medium">
                                      {skill.level}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* CARD BACK FOOTER */}
                          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
                            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              Tools
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono">Back ↩</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

