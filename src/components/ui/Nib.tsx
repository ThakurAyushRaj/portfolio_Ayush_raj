/** The pen nib of the page's connector; its point is at the bottom. */
export const Nib = () => (
  <svg viewBox="0 0 16 26" aria-hidden="true">
    <path className="tb-nib__body" d="M8 26 1.4 12.4C1.4 7.6 4 4 5 0h6c1 4 3.6 7.6 3.6 12.4Z" />
    <path className="tb-nib__slit" d="M8 25V13.6" />
    <circle className="tb-nib__hole" cx="8" cy="12" r="1.7" />
  </svg>
);
