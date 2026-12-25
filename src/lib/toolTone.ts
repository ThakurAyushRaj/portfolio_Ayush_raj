import { MARK_COLORS } from '@/data/toolMarks';
import type { PlacedTool } from '@/data/skills';

/** A colour by day and by night, for .kb-tone (index.css) to choose from as --tone. */
export const tint = ([day, night = day]: string[]): Record<string, string> => ({ '--day': day, '--night': night });

/** A tool's own colour, or its group's where it has none. */
export const toolTone = (tool: PlacedTool) => tint(MARK_COLORS[tool.name]?.tone ?? tool.group.tone);
