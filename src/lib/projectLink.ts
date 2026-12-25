// "Show me that project": a tool or a line of work history names a project,
// and the Projects section brings its card on screen (clearing its filter if
// the card is filtered out). An event, so neither side imports the other.
const EVENT = 'portfolio:show-project';

export const showProject = (id: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));

/** Returns an unsubscribe. */
export function onShowProject(show: (id: string) => void): () => void {
  const listen = (event: Event) => show((event as CustomEvent<string>).detail);
  window.addEventListener(EVENT, listen);
  return () => window.removeEventListener(EVENT, listen);
}
