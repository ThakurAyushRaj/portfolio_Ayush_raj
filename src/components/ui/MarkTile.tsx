import React from 'react';
import { ToolMark } from '@/components/ui/ToolMark';
import { PROJECT_COVERS } from '@/data/projectCovers';
import { MARK_COLORS } from '@/data/toolMarks';
import { tint } from '@/lib/toolTone';

/**
 * The tools and products that the first section names, as small tiles with
 * their marks, beside his share of a product or in the row of tools. Most are there twice:
 * before that they stand on the loading screen, where they come out of the lens
 * one after another; when it opens, each flies to its own place (SplashScreen).
 * All sizes in it are in em, so that it looks the same at both ends of the way.
 */
const TOOLS = {
  mongodb: 'MongoDB & Mongoose',
  express: 'Express.js',
  react: 'React.js',
  angular: 'Angular',
  node: 'Node.js',
  native: 'React Native',
  flutter: 'Flutter',
  supabase: 'Supabase (PostgreSQL)',
  aws: 'AWS (EC2, S3)',
  openai: 'OpenAI API',
  whatsapp: 'Meta WhatsApp Business API',
};
const PRODUCTS = {
  emr: 'emr-healthcare',
  hrms: 'hrms',
  crm: 'crm-real-estate',
};
export type TileId = keyof typeof TOOLS | keyof typeof PRODUCTS;

export const MarkTile: React.FC<{ id: TileId }> = ({ id }) => {
  if (id in TOOLS) {
    const tool = TOOLS[id as keyof typeof TOOLS];
    return <span className="mk kb-tone" style={tint(MARK_COLORS[tool]?.tone ?? [])}><ToolMark name={tool} /></span>;
  }
  const { icon: Icon, tone } = PROJECT_COVERS[PRODUCTS[id as keyof typeof PRODUCTS]];
  return <span className="mk kb-tone" style={tint(tone)}><Icon className="kb-mark" strokeWidth={2.1} /></span>;
};
