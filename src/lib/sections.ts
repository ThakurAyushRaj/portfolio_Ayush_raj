import { headFor, type SectionId } from '@/lib/activeSection';
import { smoothScrollTo } from '@/lib/smoothScroll';

/** The page's sections as the header, the phone menu and the footer list them. */
export const SECTION_LINKS: { id: SectionId; name: string }[] = [
  { id: 'hero', name: 'About' },
  { id: 'experience', name: 'Experience' },
  { id: 'projects', name: 'Projects' },
  { id: 'skills', name: 'Skills' },
  { id: 'education', name: 'Education' },
  { id: 'contact', name: 'Contact' },
];

/** Go to a section; the navigation points at it from the first moment. */
export const goToSection = (id: SectionId) => {
  const el = document.getElementById(id);
  if (!el) return;
  headFor(id);
  smoothScrollTo(id === 'hero' ? 0 : el);
};
