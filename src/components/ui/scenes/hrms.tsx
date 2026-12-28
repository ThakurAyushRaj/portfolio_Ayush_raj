import React from 'react';
import {
  Award, Building2, Cake, CalendarOff, ClipboardCheck, FileText, Fingerprint, Globe, Contact2, KeyRound, LayoutDashboard, LogIn, LogOut, Megaphone,
  MessageSquareText, PenLine, Shuffle, UserPlus, Users, type LucideIcon,
} from 'lucide-react';
import { Item, Page, Place, Tick, Turns, Two, Week } from './parts';
import { at, lag, type SceneProps, type State } from './place';

// The HRMS: an employee's way through it, from the first day's figures to the
// notices. A row of signs along the top, and a page for each.

const LEAVES: { icon: LucideIcon; title: string; sub: string; look?: string; body: (s: State) => React.ReactNode }[] = [
  {
    icon: LayoutDashboard, title: 'Dashboard', sub: 'each sees what their permissions allow',
    body: (s) => (
      <>
        <span className="sc-stats">
          {([['42', 'present'], ['3', 'on leave'], ['2', 'late']] as const).map(([n, what], i) => <span key={what}><b className="sc-pop" data-s={i ? s && 'past' : s} style={lag(0.1 + i * 0.2)}>{n}</b><small>{what}</small></span>)}
        </span>
        <Item face a="Amit Verma" b="Developer" s={s} d={0.4}><span className="sc-flag">Active</span></Item>
        <Item face a="Nisha Rao" b="Designer, was inactive" s={s} d={0.55} hot><Turns pill s={s} from="Inactive" to="Active" d={1.2} /></Item>
      </>
    ),
  },
  {
    icon: Fingerprint, title: 'Attendance', sub: 'Amit’s shift is 9:30 to 6:30', look: 'sc-hr__clock',
    body: (s) => (
      <>
        <span className="sc-finger" data-s={s}><span className="sc-finger__print"><Fingerprint />{s === 'now' && <i className="sc-scan" />}</span><span className="sc-label">Biometric</span></span>
        <div className="sc-page">
          <Item icon={LogIn} a="In at 9:26" b="on time" s={s} d={0.7} hot><Tick s={s} d={1.1} /></Item>
          <Item icon={LogOut} a="Out at 6:31" b="9h 05m in all" s={s} d={1.2} />
          <Week s={s} />
        </div>
      </>
    ),
  },
  {
    icon: CalendarOff, title: 'Leave', sub: 'approved leave goes into the attendance',
    body: (s) => (
      <>
        <Item face a="Amit Verma, casual leave" b="Friday and Saturday" s={s} d={0.1} hot><Turns pill s={s} from="Requested" to="Approved" d={0.6} /></Item>
        <Item icon={ClipboardCheck} a="Casual leave left" b="of 12 days" s={s} d={0.3}><span className="sc-big"><Turns s={s && 'past'} from="8" to="6" d={1.1} /></span></Item>
        <Item icon={Fingerprint} a="The week" s={s} d={0.5}><Week s={s} leave /></Item>
      </>
    ),
  },
  {
    icon: Building2, title: 'Departments', sub: 'and the documents of everyone',
    body: (s) => (
      <>
        <span className="sc-stats">
          {([['18', 'Technology'], ['12', 'Sales'], ['4', 'HR']] as const).map(([n, what], i) => <span key={what}><b className="sc-pop" data-s={s && 'past'} style={lag(0.1 + i * 0.15)}>{n}</b><small>{what}</small></span>)}
        </span>
        <Item icon={FileText} a="Offer letter" b="signed copy" s={s} d={0.5}><Tick s={s && 'past'} d={0.7} /></Item>
        <Item icon={FileText} a="ID proof" b="front and back, just uploaded" s={s} d={0.8} hot><Tick s={s} d={1.3} /></Item>
      </>
    ),
  },
  {
    icon: UserPlus, title: 'Recruitment', sub: 'from the career page into the HRMS',
    body: (s) => (
      <>
        <span className="sc-hr__post">
          <span className="sc-chip"><Globe />Career page</span>
          <i><b className="sc-hr__run" data-s={s} /></i><span className="sc-label">POST</span><i /><span className="sc-chip">HRMS</span>
        </span>
        <Item face a="Nisha Rao, React developer" b="from the career page" s={s} d={0.7} hot><Turns pill s={s} from="New" to="Shortlisted" d={1.4} /></Item>
        <Item face a="Varun Sen, designer" b="entered by hand" s={s} d={0.3}><span className="sc-flag">On hold</span></Item>
        <Item icon={Shuffle} a="Round robin" b="the next HR gets the next one" s={s} d={1} />
      </>
    ),
  },
  {
    icon: MessageSquareText, title: 'Interviews', sub: 'Nisha Rao, round by round',
    body: (s) => (
      <>
        <span className="sc-rounds">
          {([['Round 1', 'Tue, Neha', '8/10'], ['Round 2', 'Wed, Arjun', '7/10'], ['Round 3', 'Fri, Priya', '9/10']] as const).map(([round, who, mark], i) => (
            <span key={round} className="sc-in" data-s={i === 2 ? s : s && 'past'} style={lag(0.1 + i * 0.35)}><small>{round}</small><b>{mark}</b><small>{who}</small></span>
          ))}
        </span>
        <Item icon={PenLine} a="“Clear, and quick to learn.”" b="every review is saved" s={s} d={1.1} />
        <Item icon={Award} a="Final CTC, ₹9.6 lakh" b="completes the hiring" s={s} d={1.35} hot><Turns pill s={s} from="Round 3" to="Hired" d={1.7} /></Item>
      </>
    ),
  },
  {
    icon: ClipboardCheck, title: 'Onboarding', sub: 'a checklist for Nisha’s first day',
    body: (s) => (
      <>
        {([[Users, 'Details', 'already there, from the hiring'], [Contact2, 'Employee ID', 'EMP-118'], [FileText, 'Papers', 'collected'], [KeyRound, 'Password', 'to sign in to the HRMS']] as const).map(([Icon, a, b], i) => (
          <Item key={a} icon={Icon} a={a} b={b} s={s} d={0.1 + i * 0.1} hot={i === 3}><span className="sc-box"><Tick s={i === 3 ? s : s && 'past'} d={0.4 + i * 0.35} /></span></Item>
        ))}
      </>
    ),
  },
  {
    icon: Award, title: 'Appraisal', sub: 'from performance and attendance', look: 'sc-hr__clock',
    body: (s) => (
      <>
        <span className="sc-hike"><span className="sc-sub">suggested</span><Turns s={s} from="8%" to="10%" d={1.4} /><small>salary hike,<br />changed by HR</small></span>
        <div className="sc-page">
          <Item icon={ClipboardCheck} a="New login page" b="due 12 Dec, done 11 Dec" s={s} d={0.1}><Tick s={s && 'past'} d={0.4} /></Item>
          <Item icon={ClipboardCheck} a="Payslip export" b="due 18 Dec, done 18 Dec" s={s} d={0.3}><Tick s={s && 'past'} d={0.6} /></Item>
          <Item icon={Fingerprint} a="Attendance" b="21 of 22 days" s={s} d={0.5} />
          <Item icon={Award} a="Applied by itself" b="and kept in the history" s={s} d={1.7} hot />
        </div>
      </>
    ),
  },
  {
    icon: Megaphone, title: 'Notices', sub: 'and feedback, by name or without',
    body: (s) => (
      <>
        <Item icon={Megaphone} a="Office closed on Friday" b="shown from 22 to 25 December" s={s} d={0.1} hot><span className="sc-flag sc-pop" data-s={s} style={lag(0.6)}>High</span></Item>
        <Item icon={Cake} a="Happy birthday, Nisha!" b="with photos" s={s} d={0.4}>
          <span className="sc-hr__photos">{(['house', 'tower', 'shop'] as const).map((kind, i) => <i key={kind} className="sc-pop" data-s={s && 'past'} style={lag(0.7 + i * 0.15)}><Place kind={kind} /></i>)}</span>
        </Item>
        <Item icon={MessageSquareText} a="“The new shift helps a lot.”" b="feedback, sent anonymously" s={s} d={1.1} />
      </>
    ),
  },
];

export const Hrms: React.FC<SceneProps> = ({ step }) => {
  const view = Math.max(step, 0);
  const leaf = LEAVES[view];
  return (
    <div className="sc-sheet sc-hr" style={at(3, 3, 254, 170)}>
      <div className="sc-hr__nav">
        <i style={{ transform: `translateX(${view * 100}%)` }} />
        {LEAVES.map(({ icon: Icon, title }, i) => <span key={title} data-s={view === i ? 'now' : view > i ? 'past' : undefined}><Icon /></span>)}
      </div>
      <span className="sc-hr__title"><Two a={leaf.title} b={leaf.sub} /></span>
      <div className="sc-hr__main"><Page key={view} still={step < 0} className={`sc-page ${leaf.look ?? ''}`}>{leaf.body}</Page></div>
    </div>
  );
};
