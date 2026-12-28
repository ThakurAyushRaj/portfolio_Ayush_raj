import React from 'react';
import {
  ArrowDownLeft, ArrowUpRight, Bell, BookOpen, Bot, Briefcase, CalendarDays, Check, Database, Download, FileSpreadsheet, Globe, Hash,
  ListTodo, Lock, MapPin, Moon, MousePointer2, Package, Palette, RefreshCw, Search, Server, ShoppingCart, SlidersHorizontal, Star, Sun,
  Timer, TrendingUp, User, UserCheck, Users, Warehouse, X, type LucideIcon,
} from 'lucide-react';
import { Face, Head, Lines, Page, Place, Tick, Tile, Turns, Two, Wire } from './parts';
import { at, lag, type SceneProps } from './place';

// The scenes of the other projects: bot, apps and frontends. The records in the
// ERP and the CRMs in the blog are the ones their public code comes with.

export const Slack: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines><Wire key={step} d="M117 84 H133" s={step >= 0 && step !== 5 ? 'now' : s(0)} delay={0.5} /></Lines>
    <div className="sc-sheet sc-slack" style={at(3, 3, 114, 170)}>
      <Head icon={Hash} title="attendance" />
      {([['entry', '9:30', 'Entry saved'], ['break', '1:15', '45 min break'], ['exit', '6:30', 'Day closed']] as const).map(([word, time, reply], i) => (
        <span key={word} className="sc-slack__msg sc-in" data-s={s(i)}>
          <Face /><code>/{word}</code><span className="sc-sub">{time}</span>
          <span className="sc-slack__reply sc-in" data-s={s(i)} style={lag(0.4)}><Bot />{reply}<Tick s={s(i)} d={0.6} /></span>
        </span>
      ))}
      <span className="sc-slack__msg sc-in" data-s={s(4)}>
        <Face s={s(4)} icon={Bot} /><Two a="Day-end summary" b="Riya worked 8h 15m" />
      </span>
    </div>
    <div className="sc-sheet" style={at(133, 6, 124, 128)}>
      <div className="sc-view sc-table" data-s={step < 5 ? 'now' : undefined}>
        <Head icon={FileSpreadsheet} title="Google Sheets" />
        {['Name', 'Entry', 'Break', 'Exit', 'Hours'].map((h) => <span key={h} className="sc-table__th">{h}</span>)}
        <span className="sc-table__td"><b>Riya</b></span>
        {['9:30', '0:45', '6:30', '8:15'].map((v, i) => (
          <span key={v} className="sc-table__td" data-s={s(i)}><b className="sc-in" data-s={s(i)} style={lag(0.9)}>{v}</b></span>
        ))}
        {['Amit', '9:15', '0:40', '6:35', '8:40', 'Neha', '10:00', '0:30', '7:00', '8:30', 'Varun', '9:45', '1:00', '6:45', '8:00'].map((v, i) => <span key={i} className="sc-table__td"><b>{v}</b></span>)}
      </div>
      {step === 5 && (
        <Page className="sc-table sc-table--month">
          {(now) => (
            <>
              <Head icon={CalendarDays} title="The month of December" />
              {['Name', 'Days', 'Hours'].map((h) => <span key={h} className="sc-table__th">{h}</span>)}
              {['Riya', '21', '173:15', 'Amit', '20', '171:30', 'Neha', '22', '184:00', 'Varun', '19', '152:45'].map((v, i) => <span key={i} className="sc-table__td"><b className={i % 3 ? 'sc-in' : undefined} data-s={now} style={lag(0.2 + Math.floor(i / 3) * 0.25)}>{v}</b></span>)}
            </>
          )}
        </Page>
      )}
    </div>
    {/* A sheet of its own for every month. */}
    <div className="sc-months" style={at(138, 134, 114, 15)}>
      {['Oct', 'Nov', 'Dec'].map((month, i) => <span key={month} data-s={i === 2 ? (step === 5 ? 'now' : 'past') : undefined}>{month}</span>)}
    </div>
    <span className="sc-tag" style={at(140, 157, 110, 16)} data-s={s(3)}>{step >= 3 ? 'exit − entry − break = 8:15' : 'exit − entry − break = hours'}</span>
  </>
);

export const Calendar: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M131 36 V70" s={s(0)} delay={0.3} />
      <Wire d="M99 80 H112" s={s(1)} />
      <Wire d="M150 80 H163" s={s(1)} delay={0.35} />
      <Wire d="M163 98 H150" s={s(2)} />
      <Wire d="M112 98 H99" s={s(2)} delay={0.35} />
    </Lines>
    <Tile box={[107, 3, 48, 33]} s={s(0)} icon={UserCheck} label="Google" />
    <div className="sc-phone sc-todo" style={at(3, 3, 96, 170)}>
      <Head icon={ListTodo} title="To-do" />
      <span className="sc-todo__row"><i className="sc-box"><Check /></i><Two a="Pay the rent" b="Monday" /></span>
      <span className="sc-todo__row"><i className="sc-box" /><Two a="Call the bank" b="no date" /></span>
      {/* One goes to the calendar, the other comes from it. */}
      <span className="sc-todo__row sc-todo__row--new sc-in" data-s={s(1)}><i className="sc-box" /><Two a="Team call" b="Tue at 11:00" /><ArrowUpRight /></span>
      <span className="sc-todo__row sc-todo__row--new sc-in" data-s={s(2)} style={lag(0.75)}><i className="sc-box" /><Two a="Dentist" b="Thu at 5:00" /><ArrowDownLeft /></span>
      <span className="sc-push sc-push--low" data-s={s(3) === 'now' ? 'now' : undefined}><Bell /><Two a="Team call" b="in 10 minutes" /></span>
    </div>
    <div className="sc-tile sc-sync" style={at(112, 70, 38, 38)} data-s={step >= 0 && step < 3 ? 'now' : s(0)}>
      <span style={{ transform: `rotate(${Math.max(step, 0) * 180}deg)` }}><RefreshCw /></span>
    </div>
    <span className="sc-sub sc-under" style={at(104, 114, 54, 10)}>{step === 1 ? 'saves' : step === 2 ? 'fetches' : 'in sync'}</span>
    <div className="sc-sheet sc-cal" style={at(163, 3, 94, 170)}>
      <Head icon={CalendarDays} title="Calendar" />
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => (
        <span key={day} className="sc-cal__day">
          <small>{day}<b>{22 + i}</b></small>
          {day === 'Tue' && <span className="sc-event sc-pop" data-s={s(1)} style={lag(0.8)}><Two a="Team call" b="11:00" /></span>}
          {day === 'Thu' && <span className="sc-event" data-s={s(2)}><Two a="Dentist" b="5:00" /></span>}
        </span>
      ))}
    </div>
  </>
);

// Four pages of one site: the steps go from one to the next.
const LEAF = [0, 0, 1, 2, 3, 3];

export const Blog: React.FC<SceneProps> = ({ step, s }) => (
  <div className="sc-sheet sc-browser" style={at(3, 3, 254, 170)}>
    <span className="sc-browser__bar"><i /><i /><i /><span><Lock />Estate Journal</span></span>
    <div className="sc-browser__view">
      <div className="sc-blog" style={{ transform: `translateX(${LEAF[Math.max(step, 0)] * -25}%)` }}>
        <div className="sc-blog__cover">
          <span className="sc-serif">Estate<br /><em>Journal</em></span>
          {(['house', 'shop', 'tower', 'house'] as const).map((kind, i) => (
            <span key={i} className="sc-blog__pic sc-pop" data-s={i === 3 ? s(0) : s(0) && 'past'} style={{ '--x': i, ...lag(0.25 + i * 0.22) } as React.CSSProperties}><Place kind={kind} /></span>
          ))}
          <span className="sc-blog__hand" data-s={s(0)}><MousePointer2 /></span>
          {/* The menu: a bubble grows out of its button. */}
          <div className="sc-blog__menu" data-s={step === 1 ? 'now' : undefined}>
            <i />
            {['20 CRMs', 'Articles', 'Guides'].map((word, i) => <span key={word} className="sc-serif sc-in" data-s={step === 1 ? 'now' : undefined} style={lag(0.5 + i * 0.18)}>{word}</span>)}
          </div>
          <span className="sc-blog__open" data-s={step === 1 ? 'now' : undefined}><i /><i /></span>
        </div>
        <div className="sc-blog__list">
          <span className="sc-blog__find" data-s={s(2)}><Search /><span className="sc-text sc-in" data-s={s(2)} style={lag(0.6)}>boss</span></span>
          <span className="sc-line sc-blog__chips">
            {['All', 'Team CRM', 'AI CRM', 'Email CRM'].map((word, i) => <i key={word} className="sc-chip" data-s={i === 1 ? s(2) : undefined}>{word}</i>)}
          </span>
          <div className="sc-blog__cards">
            {([['Follow Up Boss', 'house'], ['HubSpot CRM', 'tower'], ['Zoho CRM', 'shop']] as const).map(([name, kind], i) => (
              <span key={name} className="sc-post" data-off={(step >= 2 && i !== 0) || undefined}><Place kind={kind} /><b>{name}</b></span>
            ))}
          </div>
        </div>
        <div className="sc-blog__page">
          <div className="sc-blog__name">
            <span><Users /></span>
            <b>Follow Up Boss</b>
            <span className="sc-blog__stars">{[0, 1, 2, 3, 4].map((i) => <i key={i} className="sc-pop" data-s={s(3)} style={lag(0.6 + i * 0.09)}><Star /></i>)}</span>
            <span className="sc-sub">$69 a month</span>
          </div>
          {([['Pros', Check, ['Many integrations', 'Intuitive UI', 'Team features', 'Strong mobile app']], ['Cons', X, ['Pricey if alone', 'Takes learning']]] as const).map(([label, Icon, rows], k) => (
            <div key={label} className="sc-blog__side">
              <span className="sc-label">{label}</span>
              {rows.map((text, i) => <span key={text} className="sc-line sc-in" data-s={k ? s(3) && 'past' : s(3)} style={lag(0.7 + k * 0.4 + i * 0.15)}><Icon /><span className="sc-sub">{text}</span></span>)}
            </div>
          ))}
        </div>
        <div className="sc-blog__read">
          {/* The line that draws itself as the page scrolls. */}
          <svg className="sc-blog__line" viewBox="0 0 40 140" data-s={s(4)}><path pathLength={1} d="M20 2C2 18 38 30 20 48C4 64 36 76 22 94C8 112 30 120 20 138" /></svg>
          <div>
            <span className="sc-serif">What is a CRM?</span>
            {(['A guide: what it is', 'A guide: what it brings', 'All the articles'] as const).map((text, i) => <span key={text} className="sc-line sc-in" data-s={s(4)} style={lag(0.4 + i * 0.35)}><BookOpen /><span className="sc-text">{text}</span></span>)}
            <span className="sc-blog__eyes" data-s={s(5)}><b><i /></b><b><i /></b><span className="sc-text">Read the guide</span></span>
            <span className="sc-blog__cursor" data-s={s(5)}><MousePointer2 /></span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const AttendanceApp: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M106 30 H88" s={s(0)} delay={0.6} />
      <Wire key={`d${step === 2}`} d="M88 104 H106" s={step === 2 ? 'now' : s(1)} delay={0.5} />
      <Wire d="M152 104 H166" s={s(3)} delay={0.2} />
    </Lines>
    <div className="sc-phone sc-app" style={at(3, 3, 85, 170)} data-dark={step === 5 || undefined}>
      <div className="sc-view sc-app__view sc-app__view--in" data-s={step <= 0 ? 'now' : undefined}>
        <span className="sc-face sc-face--lg"><User /></span>
        <span className="sc-btn" data-s={s(0)}>Google sign-in</span>
        <Tick s={s(0)} d={0.7} />
      </div>
      <div className="sc-view sc-app__view" data-s={step >= 1 && step < 5 ? 'now' : undefined}>
        {/* The timer runs from check-in to check-out. */}
        <span className="sc-timer" data-s={step === 1 || step === 2 ? 'now' : s(1)} data-runs={step === 1 || undefined}>
          <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="18" pathLength={1} /></svg>
          <Timer />
          <b>{step >= 2 ? '8h 31m' : '4h 12m'}</b>
        </span>
        <span className="sc-times"><small>In</small><b>9:31</b><small>Out</small><b className="sc-in" data-s={s(2)} style={lag(0.3)}>6:02</b></span>
        <span className="sc-btn" data-s={step === 1 || step === 2 ? 'now' : undefined}>{step >= 2 ? 'Checked out' : 'Check out'}</span>
      </div>
      {step === 5 && (
        <Page className="sc-app__view">
          {(now) => (
            <>
              <span className="sc-face sc-face--lg sc-pop" data-s={now} style={lag(0.1)}><User /></span>
              <Two a="Riya Sharma" b="own photo" />
              <span className="sc-theme" data-s={now}><Sun /><Moon /><i /></span>
              <span className="sc-sub">light or dark</span>
            </>
          )}
        </Page>
      )}
      <span className="sc-push" data-s={s(0) === 'now' ? 'now' : undefined}><Bell /><Two a="Welcome!" b="Signed in" /></span>
    </div>
    <Tile box={[106, 8, 46, 45]} s={s(0)} icon={Server} label="Express" sub="FCM push" />
    <Tile box={[106, 80, 46, 49]} s={step === 2 ? 'now' : s(1)} icon={Database} label="Supabase" sub="daily rows" />
    <div className="sc-sheet sc-month" style={at(166, 3, 91, 170)}>
      <Head icon={CalendarDays} title="December" />
      <div className="sc-month__days">
        {([['M', 7.5], ['T', 8.2], ['W', 4.2], ['T', 7.9], ['F', 8.5]] as const).map(([day, hours], i) => <span key={i}><i className="sc-grow" style={{ height: `${hours * 11.7}%`, ...lag(0.7) }} data-s={i === 4 ? s(3) : 'past'}>{hours}</i><small>{day}</small></span>)}
      </div>
      {[['Present', '20 days'], ['Half', '1 day'], ['Hours', '168h'], ['Earned', '₹27,900']].map(([label, value], i) => (
        <span key={label} className="sc-sum"><span>{label}</span><b className="sc-in" data-s={s(4)} style={lag(0.2 + i * 0.25)}>{value}</b></span>
      ))}
    </div>
  </>
);

const STOCK = [['Router', 42, 15], ['Scanner', 11, 20], ['POS unit', 7, 10]] as const;

export const Erp: React.FC<SceneProps> = ({ step, s }) => {
  // In the last step the whole workspace takes another colour.
  const themed = step === 5;
  const quad = (k: number, x: number, y: number, Icon: LucideIcon, label: string, body: React.ReactNode, note?: React.ReactNode) => (
    <div className="sc-tile sc-quad" style={at(x, y, 124, 69)} data-s={themed ? 'now' : s(k)}>
      <Head icon={Icon} title={label}>{note}</Head>
      <div className="sc-quad__body">{body}</div>
    </div>
  );
  return (
    <div className="sc-erp" data-themed={themed || undefined}>
      <div className="sc-sheet" style={at(3, 3, 254, 27)}>
        <div className="sc-view sc-kpis" data-s={themed ? undefined : 'now'}>
          {([['Revenue', '₹4,22,000'], ['Orders', '3'], ['Active staff', '2'], ['Low stock', '2']] as const).map(([what, n], i) => <span key={what} data-s={s(0)}><small>{what}</small><b className="sc-in" data-s={s(0)} style={lag(0.15 + i * 0.25)}>{i === 2 ? <Turns s={s(1)} from={n} to="3" d={1} /> : n}</b></span>)}
        </div>
        {themed && (
          <Page className="sc-hues">
            {(now) => <><Palette /><span className="sc-text">12 themes</span>{Array.from({ length: 12 }, (_, i) => <i key={i} className="sc-pop" data-s={now} data-on={i === 1 || undefined} style={{ '--h': i * 30 + 10, ...lag(0.1 + i * 0.07) } as React.CSSProperties} />)}</>}
          </Page>
        )}
      </div>
      {quad(1, 3, 35, Users, 'Employees', (
        <div className="sc-people">
          {([['Anita Mehta', 'Operations', true], ['Rohan Verma', 'Finance', true], ['Sneha Joshi', 'Supply', false]] as const).map(([name, team, on], i) => (
            <span key={name}><Two a={name} b={team} /><i className="sc-switch" data-on={on || undefined} data-turn={(!on && s(1)) || undefined} data-s={i === 2 ? s(1) : undefined} style={lag(0.7)} /></span>
          ))}
        </div>
      ))}
      {quad(2, 133, 35, Warehouse, 'Inventory', (
        <div className="sc-stock" data-s={s(2)}>
          {STOCK.map(([name, left, level], i) => (
            <span key={name} data-low={left < level || undefined}>
              <small>{name}</small>
              <i style={{ '--w': left / 50, '--at': level / 50 } as React.CSSProperties}><b data-s={left < level ? s(2) : undefined} style={lag(0.15 + i * 0.2)} /></i>
              <b>{left}</b>
            </span>
          ))}
        </div>
      ), <span className="sc-flag sc-pop" data-s={s(2)} style={lag(1.2)}>2 low</span>)}
      {quad(3, 3, 107, ShoppingCart, 'Orders', (
        <div className="sc-stops">
          <Two a="Vertex Logistics" b="₹76,000" />
          <span className="sc-track" data-s={s(3)}><i /><i /><i /><b><Package /></b></span>
          <span className="sc-line">{['Pending', 'Paid', 'Shipped'].map((word) => <span key={word} className="sc-sub">{word}</span>)}</span>
        </div>
      ))}
      {quad(4, 133, 107, TrendingUp, 'Revenue', (
        <div className="sc-columns" data-s={s(4)}>
          {([['Oct', 0.42], ['Nov', 0.6], ['Dec', 0.5], ['Jan', 0.72], ['Feb', 0.95], ['Mar', 0.86]] as const).map(([month, h], i) => (
            <span key={month}><i data-s={themed ? 'now' : i === 4 ? s(4) : undefined} style={{ height: `${h * 82}%`, ...lag(0.1 + i * 0.09) }} /><small>{month}</small></span>
          ))}
        </div>
      ), <span className="sc-flag sc-pop" data-s={s(4)} style={lag(1.1)}><Download />CSV</span>)}
    </div>
  );
};

const HOMES = [['3 BHK flat', '₹90 lakh', 'tower'], ['Villa', '₹55 lakh', 'house'], ['Shop', '₹1.2 crore', 'shop']] as const;

export const PropertyApp: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M36 107 V147 H58" s={s(1)} />
      <Wire d="M124 147 H156" s={s(1)} delay={0.5} />
    </Lines>
    <div className="sc-sheet sc-browser sc-site" style={at(3, 3, 137, 104)} data-s={s(0)}>
      <span className="sc-browser__bar"><i /><i /><i /><span><Globe />the website</span></span>
      <div className="sc-site__grid">
        {(['tower', 'house', 'shop', 'tower'] as const).map((kind, i) => <span key={i} className="sc-pop" data-s={s(0) && 'past'} style={lag(0.1 + i * 0.12)}><Place kind={kind} /><small>{['₹90 lakh', '₹55 lakh', '₹1.2 crore', '₹72 lakh'][i]}</small></span>)}
      </div>
    </div>
    <Tile box={[58, 122, 66, 50]} s={s(1)} icon={Server} label="REST APIs" sub="one backend" />
    <div className="sc-phone" style={at(156, 3, 101, 170)}>
      <span className="sc-listing__none" data-s={step < 2 ? 'now' : undefined}><Two a={step < 1 ? 'No app yet' : 'The app connects'} b={step < 1 ? 'only on the web' : 'to the same backend'} /></span>
      {step === 2 && (
        <Page className="sc-listing sc-home">
          {(now) => (
            <>
              <span className="sc-line"><MapPin /><Two a="Homes in Noida" b="the home page" /></span>
              <span className="sc-home__big sc-pop" data-s={now} style={lag(0.2)}><Place kind="house" /><Two a="Villa with a garden" b="₹55 lakh" /></span>
              <span className="sc-home__two">{(['tower', 'shop'] as const).map((kind, i) => <span key={kind} className="sc-pop" data-s={now && 'past'} style={lag(0.6 + i * 0.25)}><Place kind={kind} /><small>{['₹90 lakh', '₹1.2 crore'][i]}</small></span>)}</span>
            </>
          )}
        </Page>
      )}
      <div className="sc-view sc-listing" data-s={step === 3 || step === 4 ? 'now' : undefined}>
        <span className="sc-listing__search" data-s={s(4)}><Search /><Turns s={s(4)} from="Search homes" to="3 BHK, Noida" d={0.2} /><SlidersHorizontal /></span>
        <span className="sc-listing__tabs" data-s={s(3)}><i /><span><User />Individual</span><span><Briefcase />Business</span></span>
        {HOMES.map(([what, price, kind], i) => (
          <span key={what} className="sc-listing__card sc-in" data-s={i === 0 ? (step === 4 ? 'now' : s(3) && 'past') : s(3) && 'past'} data-off={(step === 4 && i > 0) || undefined} style={lag(0.2 + i * 0.16)}>
            <Place kind={kind} /><Two a={what} b={price} />
          </span>
        ))}
      </div>
      {step === 5 && (
        <Page className="sc-app__view">
          {(now) => (
            <>
              <span className="sc-face sc-face--lg sc-pop" data-s={now} style={lag(0.1)}><User /></span>
              <Two a="Rahul Verma" b="Individual user" />
              {([[User, 'Name and photo'], [MapPin, 'Contact details'], [ListTodo, 'My listings']] as const).map(([Icon, what], i) => <span key={what} className="sc-line sc-home__row sc-in" data-s={now} style={lag(0.4 + i * 0.25)}><Icon /><span className="sc-text">{what}</span></span>)}
            </>
          )}
        </Page>
      )}
    </div>
  </>
);
