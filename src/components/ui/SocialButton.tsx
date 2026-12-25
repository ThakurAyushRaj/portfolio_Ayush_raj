import React from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';

const LINKS = [
  { href: 'mailto:rajayush226@gmail.com', label: 'Send direct email', Icon: Mail },
  { href: 'https://github.com/ThakurAyushRaj', label: 'Ayush Raj GitHub Profile', Icon: Github },
  { href: 'https://www.linkedin.com/in/ayush-raj-8348a9260', label: 'Ayush Raj LinkedIn Profile', Icon: Linkedin },
];

export const SocialLinksGroup: React.FC = () => (
  <div data-parts className="socials flex items-center gap-3.5">
    {LINKS.map(({ href, label, Icon }) => (
      <GlassButton
        key={href}
        icon={<Icon />}
        href={href}
        {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })}
        aria-label={label}
        data-tip={label}
      />
    ))}
  </div>
);
