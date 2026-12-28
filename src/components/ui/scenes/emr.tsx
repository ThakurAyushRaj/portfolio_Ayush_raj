import React from 'react';
import {
  Boxes, CalendarDays, CalendarOff, Coins, FileCheck2, Globe, KeyRound, LifeBuoy, ListPlus, MapPin, MessageCircle, MonitorSmartphone, Package,
  Pill, Receipt, ScrollText, ShieldCheck, Star, Stethoscope, Ticket, Truck, Undo2, Users, type LucideIcon,
} from 'lucide-react';
import { Face, Head, Item, Page, Switch, Tick, Turns, Two } from './parts';
import { at, lag, type SceneProps, type State } from './place';

// The EMR: nine pages of one app, one for each of its parts. The names and
// numbers are samples; what happens is what the product does.

const SLOTS = ['9:30', '10:00', '10:30', '11:00', '11:30', '12:00', '4:00', '4:30', '5:00', '5:30', '6:00', '6:30'];
const TAKEN = ['9:30', '11:00', '12:00', '4:30', '6:00'];

interface Leaf {
  icon: LucideIcon;
  nav: string;
  title: string;
  sub: string;
  /** Its class, and with a pulse beside the patient's name. */
  look?: string;
  pulse?: boolean;
  body: (s: State) => React.ReactNode;
}

const LEAVES: Leaf[] = [
  {
    icon: CalendarDays, nav: 'Patients', title: 'Riya Sharma', sub: 'Patient, 29', look: 'sc-emr__book', pulse: true,
    body: (s) => (
      <>
        <span className="sc-line"><Globe /><span className="sc-text">Dr. Mehta’s page</span><span className="sc-sub">booking</span></span>
        <div className="sc-emr__slots">
          {SLOTS.map((time) => (
            <i key={time} data-taken={TAKEN.includes(time) || undefined}>
              {time === '10:30' && <b className="sc-pop" data-s={s} style={lag(0.7)}>{time}</b>}{time}
            </i>
          ))}
        </div>
        <span className="sc-bubble sc-in" data-s={s} style={lag(1.3)}>
          <span className="sc-line"><MessageCircle /><span className="sc-text">Booked for 10:30, with the link</span><Tick double s={s} d={1.7} /></span>
        </span>
      </>
    ),
  },
  {
    icon: Pill, nav: 'Prescribe', title: 'Riya Sharma', sub: 'Patient, 29', pulse: true,
    body: (s) => (
      <>
        <span className="sc-line sc-emr__rx">
          <span className="sc-serif">Rx</span><span className="sc-sub">for this spot</span>
          {/* Or written by hand, on a canvas. */}
          <svg className="sc-emr__hand" viewBox="0 0 60 20" data-s={s}><path pathLength={1} d="M3 14C8 2 12 2 11 11C10 17 17 12 19 8C21 5 23 9 21 12C24 15 28 5 31 6C33 7 28 13 32 13C36 13 38 3 42 4C45 5 38 15 43 14C48 13 50 8 57 10" /></svg>
        </span>
        {/* The one in stock comes first and is taken; its details then fill in. */}
        <Item icon={Package} a="Paracetamol 650" b="in stock here, batch B12" s={s} d={0.15} hot><Tick s={s} d={0.8} /></Item>
        <Item icon={Globe} a="Cefixime 200" b="not in stock, from the global list" s={s} d={0.35} />
        <span className="sc-emr__dose">
          {['1-0-1', '5 days', 'After food'].map((word, i) => <i key={word}><b className="sc-in" data-s={s} style={lag(1.1 + i * 0.2)}>{word}</b></i>)}
        </span>
      </>
    ),
  },
  {
    icon: Stethoscope, nav: 'Doctors', title: 'Dr. Mehta', sub: 'own spots, own schedule',
    body: (s) => (
      <>
        <Item icon={MapPin} a="City Clinic" b="Monday to Friday, 9:30 to 1:00" s={s} d={0.1} />
        <Item icon={MapPin} a="Lake Hospital" b="Saturday, 4:00 to 7:00" s={s} d={0.25} />
        <Item icon={CalendarOff} a="On leave, 24 to 26 December" b="all patients get the dates" s={s} d={0.6} hot><Tick double s={s} d={1.2} /></Item>
        <Item icon={Star} a="“Explains everything well.”" b="review from a verified number" s={s} d={1} />
      </>
    ),
  },
  {
    icon: Users, nav: 'Staff', title: 'Staff', sub: 'Cardiology department',
    body: (s) => (
      <>
        {([['Dr. Mehta', 'Doctor'], ['Karan', 'Compounder'], ['Pooja', 'Pharmacist'], ['Rohit', 'Pathology, a new account']] as const).map(([name, role], i) => (
          <Item key={name} face a={name} b={role} s={s} d={0.1 + i * 0.18} hot={i === 3}><Switch on={i < 3} turn={i === 3} s={s} d={1.2} /></Item>
        ))}
      </>
    ),
  },
  {
    icon: Boxes, nav: 'Stock', title: 'Inventory', sub: 'of this spot alone', look: 'sc-emr__two',
    body: (s) => (
      <>
        <div className="sc-page">
          <Item icon={Truck} a="Purchase" b="100 strips came in" s={s} d={0.1} />
          <Item icon={Undo2} a="A return" b="puts 2 back" s={s} d={0.3} />
          <Item icon={Pill} a="Syrup" b="6 left" s={s} d={0.5}><span className="sc-flag">Low</span></Item>
        </div>
        <div className="sc-emr__stock">
          <span className="sc-sub">Paracetamol left</span>
          <span className="sc-emr__left"><Turns s={s} from="48" to="38" d={0.9} /></span>
          <span className="sc-gauge" data-s={s}><i /><b /></span>
          <span className="sc-flag sc-pop" data-s={s} style={lag(1.6)}>Low: under 40</span>
        </div>
      </>
    ),
  },
  {
    icon: Receipt, nav: 'Billing', title: 'Riya Sharma', sub: 'bill 1042', look: 'sc-emr__two', pulse: true,
    body: (s) => (
      <>
        <div className="sc-emr__slip">
          <Head icon={Receipt} title="Bill" />
          {[['Consultation', '₹500'], ['Paracetamol × 10', '₹32'], ['Cough syrup × 1', '₹95']].map(([what, price], i) => (
            <span key={what} className="sc-sum sc-in" data-s={s && 'past'} style={lag(0.1 + i * 0.2)}><span>{what}</span><b>{price}</b></span>
          ))}
          <span className="sc-sum sc-sum--all sc-in" data-s={s} style={lag(0.8)}><span>Total</span><b>₹627</b></span>
        </div>
        <div className="sc-page">
          <Item icon={FileCheck2} a="Paid" b="₹627" s={s} d={1.1} hot><Tick s={s} d={1.5} /></Item>
          <Item icon={ListPlus} a="Direct bill" b="no Rx" s={s} d={0.5} />
          <Item icon={Undo2} a="Returns" b="on record" s={s} d={0.7} />
        </div>
      </>
    ),
  },
  {
    icon: MessageCircle, nav: 'WhatsApp', title: 'WhatsApp', sub: 'the admin decides what goes out',
    body: (s) => (
      <>
        <Item icon={CalendarDays} a="Appointment made" b="to the patient, at once" s={s} d={0.1}><Switch on /></Item>
        <Item icon={Pill} a="Prescription" b="to the patient, with its link" s={s} d={0.25} hot><Switch turn s={s} d={1} /></Item>
        <Item icon={ScrollText} a="New template" b="asked of the super admin" s={s} d={0.4}><Turns pill s={s && 'past'} from="Requested" to="Approved" d={1.5} /></Item>
        <Item icon={Coins} a="Used this month" b="1,240 of 2,000 credits" s={s} d={0.55}><span className="sc-gauge sc-gauge--plain"><i /></span></Item>
      </>
    ),
  },
  {
    icon: ShieldCheck, nav: 'Super admin', title: 'Super admin', sub: 'above all admins',
    body: (s) => (
      <>
        <Item icon={MapPin} a="City Clinic" b="subscription plan" s={s} d={0.1}><span className="sc-flag">Paying</span></Item>
        <Item icon={MapPin} a="Lake Hospital" b="subscription plan" s={s} d={0.25}><Turns pill s={s && 'past'} from="On a demo" to="Paying" d={1.5} /></Item>
        <Item icon={Pill} a="Global medicine list" b="suggestions for everyone" s={s} d={0.4} hot><Turns pill s={s} from="Uploading" to="Uploaded" d={0.9} /></Item>
        <Item icon={KeyRound} a="OTP at login" b="on or off, for each admin" s={s} d={0.55}><Switch on /></Item>
      </>
    ),
  },
  {
    icon: LifeBuoy, nav: 'Support', title: 'Support', sub: 'tickets and sessions',
    body: (s) => (
      <>
        <Item icon={Ticket} a="Ticket 214, from Pooja" b="“The label does not print.”" s={s} d={0.1} hot><Turns pill s={s} from="Open" to="Solved" d={1} /></Item>
        <Item icon={MonitorSmartphone} a="Karan’s session" b="ended by the admin" s={s} d={0.4}><Turns pill s={s && 'past'} from="Active" to="Ended" d={1.4} /></Item>
        <span className="sc-emr__time sc-in" data-s={s} style={lag(0.6)}>
          <Two a="Pooja’s timeline" b="" />
          <span>{([['9:02', 'signed in'], ['9:40', 'bill'], ['10:15', 'return']] as const).map(([time, what], i) => <i key={time} className="sc-pop" data-s={i === 2 ? s : s && 'past'} style={lag(0.9 + i * 0.2)}><b>{time}</b>{what}</i>)}</span>
        </span>
      </>
    ),
  },
];

export const Emr: React.FC<SceneProps> = ({ step }) => {
  const view = Math.max(step, 0);
  const leaf = LEAVES[view];
  return (
    <div className="sc-sheet sc-emr" style={at(3, 3, 254, 170)}>
      <div className="sc-emr__nav">
        <span className="sc-emr__spot"><MapPin /><Two a="City Clinic" b="one spot" /></span>
        <div>
          <i className="sc-emr__pill" style={{ transform: `translateY(${view * 100}%)` }} />
          {LEAVES.map(({ icon: Icon, nav }, i) => <span key={nav} data-s={view === i ? 'now' : undefined}><Icon />{nav}</span>)}
        </div>
      </div>
      <div className="sc-emr__main">
        <div className="sc-emr__who">
          <Face icon={leaf.pulse ? undefined : leaf.icon} />
          <Two a={leaf.title} b={leaf.sub} />
          {leaf.pulse && (
            <svg className="sc-emr__pulse" viewBox="0 0 80 22" key={step}>
              <path pathLength={1} d="M2 12 H20 L25 7 L30 12 H36 L41 2 L48 20 L53 12 H60 L64 9 L68 12 H78" />
            </svg>
          )}
        </div>
        <Page key={view} still={step < 0} className={`sc-page ${leaf.look ?? ''}`}>{leaf.body}</Page>
      </div>
    </div>
  );
};
