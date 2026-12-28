import React from 'react';
import {
  Bot, Brain, Coins, Database, Headphones, Home, Lock, MessageCircle, Mic, NotebookPen, Phone, PhoneOutgoing, Pill, ScrollText,
  Server, SlidersHorizontal, Smartphone, Stethoscope, User, UserCheck, Users, Wrench,
} from 'lucide-react';
import { Face, Head, Lines, Page, Switch, Tick, Tile, Turns, Two, Wire } from './parts';
import { at, lag, type SceneProps } from './place';

// The scenes of the CRM work at aNquest Media (the EMR and the HRMS have files
// of their own). What they show is what the products do (src/data/projects.ts);
// the names and numbers in them are samples.

// The call runs along the top; the panel on the left has what is said, then how
// the agent was tuned; on the right is what it writes into the CRM.
export const Voice: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M156 19 H198" s={s(1)} delay={0.3} />
      <Wire d="M198 33 H156" s={s(1)} delay={0.9} />
      <Wire d="M227 48 V72" s={s(4)} />
    </Lines>
    <Tile box={[3, 3, 54, 45]} s={step === 0 || step === 1 ? 'now' : s(0)} icon={Phone} label="New lead" sub="on Plivo" rings={step === 0} />
    <div className="sc-wave" style={at(62, 8, 31, 27)} data-live={step === 0 ? 'out' : step === 1 ? 'in' : undefined}>
      {[0.4, 0.75, 0.5, 1, 0.65, 0.9, 0.45].map((h, i) => <i key={i} style={{ '--i': i, '--h': h } as React.CSSProperties} />)}
    </div>
    <span className="sc-sub sc-under" style={at(58, 39, 40, 8)}>LiveKit</span>
    <Tile box={[98, 3, 58, 45]} s={step === 3 ? 'now' : s(1)} icon={Mic} label="Sarvam AI" sub="hears, speaks" />
    <Tile box={[198, 3, 59, 45]} s={step === 3 ? 'now' : s(1)} icon={Brain} label="OpenAI" sub="thinks" />
    <div className="sc-sheet" style={at(3, 58, 128, 115)}>
      <div className="sc-view sc-talk" data-s={step < 2 ? 'now' : undefined}>
        <Head icon={PhoneOutgoing} title="The call"><Turns s={s(1)} from="Ringing" to="0:42" /></Head>
        {([[0, 1, 'Hello! You asked about a flat?'], [1, 0.2, 'Yes, 3 BHK in Noida.', true], [1, 1, 'And your budget?'], [1, 1.7, 'Up to 90 lakh.', true]] as const).map(([k, d, text, lead]) => (
          <span key={text} className={`sc-bubble sc-in ${lead ? 'is-lead' : ''}`} data-s={s(k)} style={lag(d)}>{text}</span>
        ))}
      </div>
      {step === 2 && (
        <Page className="sc-tune">
          {(now) => (
            <>
              <Head icon={SlidersHorizontal} title="Tuning" />
              {([['Temperature', 'high', 'low', 0.3], ['Made-up answers', 'some', 'few', 0.9], ['Delay before a reply', 'long', 'short', 1.5]] as const).map(([what, from, to, d], i) => (
                <span key={what} className="sc-knob" data-s={now} style={{ '--to': [0.24, 0.14, 0.2][i], ...lag(d) } as React.CSSProperties}>
                  <small>{what}</small><Turns s={now} from={from} to={to} d={d + 0.2} /><i><b /></i>
                </span>
              ))}
            </>
          )}
        </Page>
      )}
      {step === 3 && (
        <Page className="sc-rows">
          {(now) => (
            <>
              <Head icon={Brain} title="Tried out" />
              {([['OpenAI', 'replies'], ['Sarvam AI', 'speech'], ['LiveKit', 'audio'], ['Plivo', 'phone line'], ['Claude', 'compared too']] as const).map(([name, what], i) => (
                <span key={name} className="sc-row" data-s={i < 4 ? now : now && 'past'}><span className="sc-text">{name}</span><span className="sc-sub">{what}</span>{i < 4 && <Tick s={now} d={0.4 + i * 0.3} />}</span>
              ))}
            </>
          )}
        </Page>
      )}
      {step >= 4 && (
        <Page key="tools" className="sc-rows">
          {(now) => (
            <>
              <Head icon={Wrench} title="What it may do" />
              {([['Write and save notes', 0.1], ['Update the status', 0.4], ['Call again by itself', 0.7]] as const).map(([what, d], i) => (
                <span key={what} className="sc-row" data-s={step === 4 ? now : i === 2 ? 'now' : 'past'}><span className="sc-text">{what}</span><Switch turn s={now && (step === 4 || i === 2 ? 'now' : 'past')} d={d} /></span>
              ))}
            </>
          )}
        </Page>
      )}
    </div>
    <div className="sc-sheet sc-rows sc-note-card" style={at(143, 72, 114, 101)}>
      <Head icon={Home} title="Rahul in the CRM" />
      <div className="sc-row" data-s={s(4)}><NotebookPen /><Two a="Notes" b="3 BHK, Noida, ₹90 lakh" late={s(4)} d={0.9} /></div>
      <div className="sc-row" data-s={s(4)}><span className="sc-text">Status</span><Turns pill s={s(4)} from="New" to="Interested" d={1.4} /></div>
      <div className="sc-row" data-s={s(5)}><PhoneOutgoing /><Two a="Follow-up call" b="Sunday at 11:00" late={s(5)} d={0.4} /><Tick s={s(5)} d={0.9} /></div>
    </div>
    <span className="sc-tag" style={at(166, 53, 44, 14)} data-s={s(4)}>its tools</span>
  </>
);

// The patient's phone is on the right; the doctor and the lead get theirs below it.
export const Whatsapp: React.FC<SceneProps> = ({ step, s }) => {
  const emr = step >= 1 && step <= 3 ? 'now' : s(1);
  return (
    <>
      <Lines>
        <Wire d="M96 70 V98" s={step === 4 ? 'now' : s(0)} delay={0.9} />
        <Wire key={`e${emr === 'now' ? step : 0}`} d="M49 103 C60 103 60 116 71 116" s={emr} />
        <Wire d="M49 154 C60 154 60 130 71 130" s={s(5)} />
        <Wire key={`p${emr === 'now' ? step : 0}`} d="M121 116 H134 V60 H146" s={emr} delay={0.45} />
        <Wire d="M121 126 H128 V136 H146" s={s(2)} delay={0.6} />
        <Wire d="M121 138 H128 V161 H146" s={s(5)} delay={0.45} />
      </Lines>
      <div className="sc-sheet" style={at(3, 3, 128, 67)}>
        <div className="sc-view sc-template" data-s={step < 4 ? (step < 1 ? 'now' : 'past') : undefined}>
          <span className="sc-line"><ScrollText /><span className="sc-label">Template</span><Turns pill s={s(0)} from="In review" to="Approved" d={0.9} /></span>
          <p>Hello <i>name</i>, your appointment with <i>doctor</i> is on <i>date</i> at <i>time</i>.</p>
        </div>
        {step >= 4 && (
          <Page className="sc-rows sc-rule">
            {(now) => (
              <>
                <Head icon={UserCheck} title="The admin decides" />
                <span className="sc-row" data-s={step === 4 ? now : 'past'}><Pill /><span className="sc-text">Prescriptions</span><Switch turn s={now && (step === 4 ? 'now' : 'past')} d={0.4} /></span>
                <span className="sc-row" data-s={step === 4 ? now : 'past'}><Coins /><span className="sc-text">More credits</span><Turns pill s={now && (step === 4 ? 'now' : 'past')} from="Requested" to="Approved" d={1.1} /></span>
              </>
            )}
          </Page>
        )}
      </div>
      <Tile box={[3, 82, 46, 42]} s={emr} icon={Stethoscope} label="EMR" />
      <Tile box={[3, 132, 46, 41]} s={s(5)} icon={Users} label="CRM" />
      <Tile box={[71, 98, 50, 50]} s={step >= 0 ? 'now' : undefined} icon={MessageCircle} label="Meta API" />
      {/* The chat moves up when there is no more room for the next message. */}
      <div className="sc-phone sc-chat" style={at(146, 3, 111, 116)}>
        <Head icon={User} title="Riya, patient" />
        <span className="sc-sub sc-chat__none" data-s={step < 1 ? 'now' : undefined}>no message yet</span>
        <div><div data-up={step >= 3 || undefined}>
          {([['OTP 4829', 'verifies her number', 1, 0.8], ['Appointment', 'Tuesday at 10:30, link', 2, 0.8], ['Prescription', 'open or print', 3, 0.7], ['Dr. Mehta on leave', '24 to 26 December', 3, 1.5]] as const).map(([label, text, k, d]) => (
            <span key={label} className="sc-bubble sc-in" data-s={s(k)} style={lag(d)}>
              <span className="sc-line"><Two a={label} b={text} /><Tick double s={s(k)} d={d + 0.4} /></span>
            </span>
          ))}
        </div></div>
      </div>
      <div className="sc-sheet sc-rows" style={at(146, 123, 111, 50)}>
        {([[Stethoscope, 'Dr. Mehta', 'New booking, 10:30', 2], [Home, 'Rahul, lead', 'Still looking?', 5]] as const).map(([Icon, label, text, k]) => (
          <div key={label} className="sc-row" data-s={s(k)}>
            <Icon /><Two a={label} b={text} late={s(k)} d={1} /><Tick double s={s(k)} d={1.4} />
          </div>
        ))}
      </div>
    </>
  );
};

export const Crm: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire key={Math.min(Math.max(step, 1), 4)} d="M108 46 H122" s={step >= 1 && step < 5 ? 'now' : s(1)} />
      <Wire d="M190 105 V113 H31 V125" s={s(5)} />
      <Wire d="M59 148 H82" s={s(5)} delay={0.5} />
    </Lines>
    <i className="sc-sheet sc-ghost" style={at(10, 3, 91, 40)} />
    <div className="sc-sheet sc-lead sc-drop" style={at(3, 10, 105, 96)} data-s={s(0)}>
      <span className="sc-line"><Home /><Two a="Rahul Verma" b="a new lead" /></span>
      <span className="sc-pairs"><small>Wants</small><b>3 BHK, Noida</b><small>Budget</small><b>₹90 lakh</b><small>Status</small><Turns pill s={s(2)} from="New" to="Interested" d={1.4} /></span>
      <span className="sc-line sc-lead__to sc-in" data-s={s(0)} style={lag(0.9)}><Face s={s(0)} /><span className="sc-text">Assigned to Neha</span></span>
    </div>
    <div className="sc-sheet" style={at(122, 3, 135, 102)}>
      <div className="sc-view sc-rows" data-s={step < 2 ? 'now' : undefined}>
        <Head icon={UserCheck} title="What Neha may use" />
        {([[Phone, 'Browser calls', 0.3], [MessageCircle, 'WhatsApp messages', 0.7], [Users, 'User permissions', 0]] as const).map(([Icon, what, d]) => (
          <span key={what} className="sc-row" data-s={d ? s(1) : undefined}><Icon /><span className="sc-text">{what}</span><Switch turn={d > 0} s={s(1)} d={d} /></span>
        ))}
      </div>
      <div className="sc-view sc-rows" data-s={step >= 2 ? 'now' : undefined}>
        {([[Bot, 'AI agent called', '10:02, asked for the details', 2, 0.4], [Phone, 'Neha called', '10:40, from the browser', 3, 0.4], [MessageCircle, 'WhatsApp follow-up', '“Would Sunday suit you?”', 4, 0.4]] as const).map(([Icon, label, text, k, d]) => (
          <div key={label} className="sc-row" data-s={s(k)}>
            <Icon /><Two a={label} b={text} late={s(k)} d={d} /><Tick s={s(k)} d={d + 0.4} />
          </div>
        ))}
      </div>
    </div>
    <Tile box={[3, 125, 56, 48]} s={s(5)} icon={Server} label="REST APIs" />
    <div className="sc-sheet sc-rows sc-base" style={at(82, 122, 175, 51)} data-s={s(5)}>
      <Head icon={Database} title="Supabase, leads" />
      <span className="sc-pairs"><small>status</small><Turns s={s(5)} from="New" to="Interested" d={1} /></span>
      <span className="sc-pairs"><small>notes</small><Turns s={s(5)} from="none yet" to="3 BHK in Noida, visit on Sunday" d={1.3} /></span>
    </div>
  </>
);

export const Calling: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M65 42 C98 4 162 4 195 42" s={s(0)} />
      <Wire d="M102 80 C84 80 84 66 65 66" s={s(1)} />
      <Wire d="M158 80 C176 80 176 66 195 66" s={s(2)} />
      <Wire d="M130 102 V122" s={s(4)} />
    </Lines>
    <span className="sc-tag" style={at(88, 5, 84, 15)} data-s={s(0)}>Direct, over WebRTC</span>
    <Tile box={[3, 30, 62, 54]} s={step >= 0 && step < 4 ? 'now' : s(0)} icon={step > 0 ? Smartphone : Headphones} label="Agent" sub={step > 0 ? 'own phone' : 'in the browser'} rings={step === 1} nth={step > 0 ? 1 : undefined} />
    <Tile box={[195, 30, 62, 54]} s={step === 0 || step === 2 || step === 3 ? 'now' : s(0)} icon={User} label="Lead" sub={step === 1 ? 'waits' : step > 2 ? 'own phone' : 'phone rings'} rings={step === 0 || step === 2} nth={step > 1 ? 2 : undefined} />
    <Tile box={[102, 57, 56, 45]} s={step > 0 && step < 4 ? 'now' : s(1)} icon={Server} label="Vobiz" sub={step > 1 ? 'joins both' : 'the bridge'} />
    {/* What each of them sees of the other. */}
    {([[3, 'Lead’s number', '98765 43210'], [195, 'Agent’s number', '91234 56789']] as const).map(([x, whose, number], i) => (
      <span key={x} className="sc-plate sc-in" style={{ ...at(x, 90, 62, 24), ...lag(0.1) }} data-s={s(3)}>
        <small>{whose}</small><Turns s={s(3)} from={number} to={<><Lock />hidden</>} d={0.9 + i * 0.35} />
      </span>
    ))}
    <div className="sc-sheet sc-log" style={at(24, 122, 212, 51)} data-s={s(4)}>
      <Head icon={ScrollText} title="Call Detail Record"><Tick s={s(4)} d={1.6} /></Head>
      {[['Ringing', '10:02:05'], ['Answered', '10:02:14'], ['Ended', '3 min 12 s']].map(([word, time], i) => (
        <span key={word} data-s={i === 2 ? s(4) : s(4) && 'past'} style={lag(0.4 + i * 0.4)}><i /><Two a={word} b={time} /></span>
      ))}
    </div>
  </>
);
