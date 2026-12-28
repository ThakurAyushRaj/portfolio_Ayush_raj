import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { AttendanceApp, Blog, Calendar, Erp, PropertyApp, Slack } from '@/components/ui/scenes/apps';
import { Emr } from '@/components/ui/scenes/emr';
import { Hrms } from '@/components/ui/scenes/hrms';
import { Calling, Crm, Voice, Whatsapp } from '@/components/ui/scenes/products';
import type { SceneProps, State } from '@/components/ui/scenes/place';
import type { FlowStep } from '@/data/projects';
import { useFlow, useSeenAtRest } from '@/lib/useFlow';

/**
 * Project scenes: every project acts out how it works, one step at a time
 * (the voice agent calls a lead and takes notes, the Slack bot fills a sheet),
 * with a step for each of its features, at the same speed on its card and in the
 * dialog (--sc-ms is the time of a step, --sc-rate that of what arrives in it).
 *
 * After patterns seen on 21st: feature cards that show a small piece of the
 * product at work ("Bento Cards" and "Bento Card Payment", ShadcnStudio) and a
 * workflow whose steps light up under it (n8n's site), with Magic UI's
 * "Animated Beam" and "Animated List" as models for the light on the lines and
 * the rows that arrive one by one. Everything is redrawn in the site's tokens.
 *
 * A scene is a picture of 260 x 176 units: its font size follows the width of
 * its box, so 1em is always 10 units and nothing is ever laid out again for
 * another size. Parts carry data-s ("now" or "past") for the step they belong
 * to; index.css ("Project scenes") does the rest with transforms and opacity.
 * A panel never shows grey bars or stays empty: it says what would stand there,
 * with sample names and numbers. The scenes themselves are in ./scenes. They are
 * decoration (aria-hidden); the same steps are written out as text in the
 * project's dialog.
 */

const SCENES: Record<string, React.FC<SceneProps>> = {
  'emr-healthcare': Emr,
  hrms: Hrms,
  'ai-voice-calling': Voice,
  'whatsapp-automation': Whatsapp,
  'crm-real-estate': Crm,
  'slack-bot': Slack,
  'in-app-calling-bridge': Calling,
  'calendar-todo-app': Calendar,
  'blog-website': Blog,
  'attendance-tracker-app': AttendanceApp,
  'erp-website': Erp,
  'real-estate-app': PropertyApp,
};

/** The step a card stands still at when nothing may move: the one that shows most. The share pictures (tools/share-cards.mjs) are taken there too. */
const COVER: Record<string, number> = {
  'emr-healthcare': 1,
  hrms: 5,
  'slack-bot': 4,
  'blog-website': 2,
  'attendance-tracker-app': 4,
  'erp-website': 4,
  'real-estate-app': 4,
};

const Stage: React.FC<{ id: string; step: number }> = React.memo(({ id, step }) => {
  const Scene = SCENES[id];
  if (!Scene) return null;
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene__stage">
        <Scene step={step} s={(k) => (step === k ? 'now' : step > k ? 'past' : undefined)} />
      </div>
    </div>
  );
});
Stage.displayName = 'Stage';

/** The bar of one step. While the step plays it fills up; its end is the clock. */
export const StepBar: React.FC<{ state: State; onEnd: () => void }> = ({ state, onEnd }) => (
  <span className="sc-rail" data-s={state}>
    <i onAnimationEnd={onEnd} />
  </span>
);

const stateOf = (i: number, step: number): State => (step === i ? 'now' : step > i ? 'past' : undefined);

/** A card's scene: it plays while it is on screen, with the step named below. */
export const CardScene: React.FC<{ id: string; flow: FlowStep[]; offbeat?: boolean }> = ({ id, flow, offbeat }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(ref, 0.5);
  const { step, next } = useFlow(flow.length, seen, COVER[id]);
  const shown = Math.max(step, 0);
  return (
    <div ref={ref} className="pc-scene" data-playing={seen || undefined} data-offbeat={offbeat || undefined} aria-hidden="true">
      <Stage id={id} step={step} />
      <div className="pc-scene__foot">
        <span className="pc-scene__count">{shown + 1}/{flow.length}</span>
        <span className="pc-scene__title" key={shown}>{flow[shown].title}</span>
        <span className="pc-scene__rail">
          {flow.map((item, i) => <StepBar key={item.title} state={stateOf(i, step)} onEnd={next} />)}
        </span>
      </div>
    </div>
  );
};

// The dialog lands before its scene starts.
const LAND_MS = 420;

// More steps than this stand beside the scene by their titles alone.
const ROOM = 6;

/** The dialog's version: the scene large, and beside it its steps in a list, each a button. */
export const HowItWorks: React.FC<{ id: string; flow: FlowStep[] }> = ({ id, flow }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(ref, 0.3);
  const [landed, setLanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const { step, setStep, next, reduce } = useFlow(flow.length, landed, 0);
  useEffect(() => {
    const timer = window.setTimeout(() => setLanded(true), LAND_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const brief = flow.length > ROOM;

  return (
    <>
      <div className="pm-chapter">
        <h4>How it works</h4>
        <small>Illustration with sample data</small>
        {!reduce && (
          <GlassButton
            size="sm"
            icon={paused ? <Play /> : <Pause />}
            onClick={() => setPaused((was) => !was)}
            aria-label={paused ? 'Play the animation' : 'Pause the animation'}
          />
        )}
      </div>
      <div ref={ref} className="flow" data-playing={(seen && landed && !paused) || undefined} data-brief={brief || undefined}>
        <div className="flow__stage">
          <Stage id={id} step={step} />
          {/* What the current step does, where the list has no room for it. */}
          {brief && <p className="flow__say">{flow[Math.max(step, 0)].detail}</p>}
        </div>
        <ol className="flow__steps">
          {flow.map((item, i) => (
            <li key={item.title}>
              {/* Picking a step holds the scene there, to read it in peace. */}
              <button
                type="button"
                className="flow__step"
                aria-current={step === i ? 'step' : undefined}
                onClick={() => {
                  setPaused(true);
                  setStep(i);
                }}
              >
                <span className="flow__no" aria-hidden="true">{i + 1}</span>
                <span className="flow__title">{item.title}</span>
                <span className={brief ? 'sr-only' : 'flow__detail'}>{item.detail}</span>
                <StepBar state={stateOf(i, step)} onEnd={next} />
              </button>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
};
