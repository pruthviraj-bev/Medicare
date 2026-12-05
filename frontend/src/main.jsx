import { LanguageProvider, LanguageSelect, useLanguage } from './language';
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import Manager, { initialStaff, initialMedicines } from './Manager';
import Doctor from './Doctor';
import Login from './Login';

const seedResidents = [
  { id: 1, name: 'Lakshmi Devi', age: 78, details: 'Room 101 · Prefers to take medicines with water.', allergies: 'Penicillin' },
  { id: 2, name: 'Arun Kumar', age: 72, details: 'Room 102 · Speak slowly and clearly.', allergies: null },
  { id: 3, name: 'Savitri Bai', age: 85, details: 'Room 103 · Hard of hearing, speak clearly.', allergies: 'Penicillin' },
  { id: 4, name: 'Hari Prasad', age: 79, details: 'Room 104', allergies: null },
  { id: 5, name: 'Meera Rao', age: 74, details: 'Room 105', allergies: null },
];
const seedPrescriptions = [
  { id: 1, resident_id: 1, medicine_name: 'Metformin 500 mg', dosage: '500 mg', quantity_per_dose: 1, instructions: 'After food', times: ['08:00', '20:00'] },
  { id: 2, resident_id: 2, medicine_name: 'Amlodipine 5 mg', dosage: '5 mg', quantity_per_dose: 1, instructions: 'After breakfast', times: ['08:00'] },
  { id: 3, resident_id: 3, medicine_name: 'Levothyroxine 50 mcg', dosage: '50 mcg', quantity_per_dose: 1, instructions: 'Empty stomach', times: ['06:30'] },
  { id: 4, resident_id: 4, medicine_name: 'Metformin 500 mg', dosage: '500 mg', quantity_per_dose: 1, instructions: 'After food', times: ['13:00'] },
  { id: 5, resident_id: 5, medicine_name: 'Amlodipine 5 mg', dosage: '5 mg', quantity_per_dose: 1, instructions: 'After breakfast', times: ['08:00'] },
];
const initialDoses = seedPrescriptions.flatMap(p => p.times.map(time => ({ ...p, id: `${p.id}-${time}`, time, status: time === '06:30' ? 'given' : 'pending', note: '' }))).sort((a,b) => a.time.localeCompare(b.time));
const formatTime = time => new Date(`2000-01-01T${time}`).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });

function App() {
  const { t } = useLanguage();
  const [night, setNight] = useState(() => {
    try {
      const stored = localStorage.getItem('medicare-theme');
      if (stored) return stored === 'dark';
    } catch {}
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  useEffect(() => {
    const theme = night ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = night ? '#151f30' : '#2059a8';
    try { localStorage.setItem('medicare-theme', theme); } catch {}
  }, [night]);
  const themeToggle = <button type="button" className="theme-toggle" aria-pressed={night} onClick={() => setNight(value => !value)}>{t('Night mode')}<span aria-hidden="true">{night ? 'On' : 'Off'}</span></button>;
  const [session, setSession] = useState(null);
  const [workspace, setWorkspace] = useState('manager');
  const [allResidents, setResidents] = useState(() => seedResidents.map(r => ({...r, caregiver_id:3, is_active:true})));
  const [staff, setStaff] = useState(initialStaff);
  const [medicines, setMedicines] = useState(initialMedicines);
  const [prescriptions, setPrescriptions] = useState(seedPrescriptions);
  const [reports, setReports] = useState([]);
  const residents = allResidents.filter(r => r.is_active && r.caregiver_id === 3);
  function login(next) { setSession(next); setWorkspace(next.user.role); }

  const [page, setPage] = useState('today');
  const [resident, setResident] = useState(null);
  const [returnPosition, setReturnPosition] = useState(0);
  const [doses, setDoses] = useState(initialDoses);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [action, setAction] = useState(null);
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!feedback) return;
    const row = document.getElementById('dose-' + feedback.id);
    row?.focus();
  }, [feedback]);
  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA');
    setDoses(current => {
      const additions = prescriptions.filter(p => p.is_active !== false && (!p.start_date || p.start_date <= today) && (!p.end_date || p.end_date >= today)).flatMap(p => p.times.filter(time => !current.some(d => d.id === `${p.id}-${time}`)).map(time => ({...p, id:`${p.id}-${time}`, time, status:'pending', note:''})));
      return additions.length ? [...current, ...additions].sort((a,b) => a.time.localeCompare(b.time)) : current;
    });
  }, [prescriptions]);
  const assignedDoses = doses.filter(dose => residents.some(person => person.id === dose.resident_id));
  const completed = assignedDoses.filter(dose => dose.status === 'given').length;
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  function timing(dose) {
    if (dose.status !== 'pending') return 'Recorded';
    const [hours, minutes] = dose.time.split(':').map(Number);
    const until = hours * 60 + minutes - minutesNow;
    if (until < 0) return 'Overdue';
    return until <= 15 ? 'Due now' : 'Upcoming';
  }
  const shownDoses = assignedDoses.filter(dose =>
    filter === 'All' || dose.status === filter.toLowerCase() || dose.id === feedback?.id
  );
  const groups = ['Overdue', 'Due now', 'Upcoming', 'Recorded'].map(label => ({
    label, doses: shownDoses.filter(dose => timing(dose) === label),
  }));
  function openResident(person) { setReturnPosition(window.scrollY); setResident(person); window.scrollTo(0, 0); }
  function goBack() { setResident(null); requestAnimationFrame(() => window.scrollTo(0, returnPosition)); }
  function navigate(next) { setResident(null); setPage(next); window.scrollTo(0, 0); }
  function confirm(event) {
    event.preventDefault();
    if (action.status === 'missed' && !note.trim()) return;
    const id = action.dose.id;
    if (!assignedDoses.some(dose => dose.id === id && dose.status === 'pending')) {
      setFeedback({ id, error: true, text: 'This dose is no longer available to record.' });
      setAction(null);
      return;
    }
    if (action.status === 'given') {
      const medicine = medicines.find(m => m.name === action.dose.medicine_name);
      if (!medicine || medicine.stock < action.dose.quantity_per_dose) { setFeedback({ id, error: true, text: 'Insufficient stock. Ask the manager to restock.' }); setAction(null); return; }
      setMedicines(current => current.map(m => m.id === medicine.id ? {...m, stock:m.stock - action.dose.quantity_per_dose} : m));
    }
    setDoses(current => current.map(d => d.id === action.dose.id && d.status === 'pending' ? { ...d, status: action.status, note: note.trim() } : d));
    setFeedback({ id, text: action.status === 'given' ? 'Dose saved as given.' : 'Dose saved as not given.' });
    setAction(null); setNote('');
  }
  if (!session) return <Login onLogin={login} themeToggle={themeToggle} />;
  if (!session.demo) return <main><div className="header-controls">{themeToggle}<LanguageSelect /></div><h1>Welcome, {session.user.name}</h1><p>You signed in successfully as {session.user.role}. The backend currently provides sign-in only. Workspace data endpoints are still pending.</p><div className="actions"><button className="primary" onClick={() => setSession({...session, demo:true})}>Explore with demo data</button><button className="secondary" onClick={() => setSession(null)}>{t('Sign out')}</button></div></main>;
  return <>
    <header className="topbar">
      <span className="brand-lockup">
        <img className="brand-logo" src={import.meta.env.BASE_URL + 'medicare-logo.png'} alt="Medicare" />
        <img className="night-wordmark" src={import.meta.env.BASE_URL + 'medicare-logo.png'} alt="" aria-hidden="true" />
      </span>
      <div className="header-controls">{themeToggle}<LanguageSelect /><button className="signout" onClick={() => setSession(null)}>{t('Sign out')}</button></div>
    </header>
    <div className="demo">Demo workspace · Sample records · Changes last until refresh</div>
    <div className="workspace-switch"><label>Preview role <select value={workspace} onChange={e => { setWorkspace(e.target.value); setAction(null); }}>{["manager", "doctor", "caregiver", ...(workspace === "reports" ? ["reports"] : [])].map(role => <option key={role} value={role}>{t(role === "reports" ? "Manager reports" : role.charAt(0).toUpperCase() + role.slice(1))}</option>)}</select></label></div>
    <div hidden={workspace !== "manager"}><Manager residents={allResidents} setResidents={setResidents} staff={staff} setStaff={setStaff} medicines={medicines} setMedicines={setMedicines} doses={doses} onReports={() => setWorkspace("reports")} /></div>
    {(workspace === "doctor" || workspace === "reports") && <Doctor key={workspace} readOnly={workspace === "reports"} residents={allResidents} prescriptions={prescriptions} setPrescriptions={setPrescriptions} medicines={medicines} reports={reports} setReports={setReports} doses={doses} />}
    <div hidden={workspace !== "caregiver"}>
    <main>
      {resident ? <>
        <button className="back" onClick={goBack}>← Back to {page === 'today' ? 'today’s doses' : 'residents'}</button>
        <section className="person-heading"><span className="large-avatar">{resident.name.split(' ').map(n => n[0]).join('')}</span><div><h1>{resident.name}</h1><p>{resident.age} years · Assigned to you</p></div></section>
        <section className="panel details"><h2>{t('Resident information')}</h2><p>{resident.details}</p><div className={resident.allergies ? 'allergy' : 'muted'}><strong>{t('Allergies')}</strong><p>{resident.allergies || 'No allergies recorded'}</p></div></section>
        <h2 className="section-title">{t('Current prescriptions')}</h2>
        <section className="panel">{prescriptions.filter(p => p.resident_id === resident.id && p.is_active !== false).map(p => <article className="prescription" key={p.id}><h3>{p.medicine_name}</h3><p>{p.dosage} · {p.quantity_per_dose} unit per dose</p><div className="times">{p.times.map(t => <span key={t}>{formatTime(t)}</span>)}</div><p>{p.instructions}</p></article>)}</section>
      </> : page === 'today' ? <>
        <div className="page-heading"><div><p className="eyebrow">YOUR DAILY ROUND</p><h1>{t('Today’s doses')}</h1><p>{new Date().toLocaleDateString('en-IN', {weekday:'long',day:'numeric',month:'long'})}</p></div><span className="round-count">{completed}<span> / {assignedDoses.length} given</span></span></div>
        <div className="progress" aria-label={`${completed} of ${assignedDoses.length} doses given`}><div style={{width:`${completed / (assignedDoses.length || 1) * 100}%`}} /></div>
        <div className="filters" aria-label="Filter doses">{['All','Pending','Given','Missed'].map(f => <button key={f} aria-pressed={filter === f} className={filter === f ? 'selected' : ''} onClick={() => { setFilter(f); setFeedback(null); }}>{t(f)} <span>{f === 'All' ? assignedDoses.length : assignedDoses.filter(d => d.status === f.toLowerCase()).length}</span></button>)}</div>
        {!shownDoses.length && <p className="empty">{t('No matching doses today.')}</p>}
        {groups.filter(group => group.doses.length).map(group => <section key={t(group.label)} className="dose-group">
          <h2>{t(group.label)}</h2>
          <div className="panel dose-list">{group.doses.map(d => {
          const person = residents.find(r => r.id === d.resident_id);
          return <article className="dose" key={d.id} id={'dose-' + d.id} tabIndex={-1}><div className="dose-time"><strong>{formatTime(d.time)}</strong><span className={`status ${d.status}`}>{t(d.status.charAt(0).toUpperCase() + d.status.slice(1))}</span></div><div className="dose-content"><button className="resident-link" onClick={() => openResident(person)}>{person.name}<span>↗</span></button><h3>{d.medicine_name}</h3><p>{d.quantity_per_dose} unit · {d.instructions}</p>{person.allergies && <p className="allergy-text">Allergy · {person.allergies}</p>}{feedback?.id === d.id && <p className={feedback.error ? 'form-error' : 'dose-saved'} role={feedback.error ? 'alert' : 'status'}>{t(feedback.text)}</p>}{d.note && <p>Reason · {d.note}</p>}{d.status === 'pending' && <div className="actions"><button className="primary" onClick={() => {setAction({dose:d,status:'given'});setNote('');}}>{t('Mark as given')}</button><button className="secondary" onClick={() => {setAction({dose:d,status:'missed'});setNote('');}}>{t('Not given')}</button></div>}</div></article>;
          })}</div>
        </section>)}
      </> : <>
        <div className="page-heading"><div><p className="eyebrow">IN YOUR CARE</p><h1>{t('Residents')}</h1><p>{residents.length} residents assigned to you</p></div></div>
        <label className="search">{t('Search residents')}<input type="search" placeholder="Search by name" value={search} onChange={e => setSearch(e.target.value)} /></label>
        <section className="panel">{residents.filter(r => r.name.toLowerCase().includes(search.toLowerCase())).map(r => <button className="resident-row" key={r.id} onClick={() => openResident(r)}><span className="avatar">{r.name.split(' ').map(n => n[0]).join('')}</span><span><strong>{r.name}</strong><small>{r.age} years · {r.details.split(' · ')[0]}</small></span><span className="chevron">›</span></button>)}{!residents.some(r => r.name.toLowerCase().includes(search.toLowerCase())) && <p className="empty">No residents match your search.</p>}</section>
      </>}
    </main>
    <nav className="navigation" aria-label="Main navigation"><button aria-current={page === 'today' ? 'page' : undefined} onClick={() => navigate('today')}>{t('Today’s doses')}</button><button aria-current={page === 'residents' ? 'page' : undefined} onClick={() => navigate('residents')}>{t('Residents')}</button></nav>
    {action && <div className="overlay"><dialog open aria-labelledby="dialog-title" onCancel={() => setAction(null)}><form onSubmit={confirm}><h2 id="dialog-title">{t(action.status === 'given' ? 'Confirm dose given' : 'Record a missed dose')}</h2><p><strong>{residents.find(r => r.id === action.dose.resident_id).name}</strong><br/>{action.dose.medicine_name} · {action.dose.dosage}<br/>Scheduled for {formatTime(action.dose.time)}</p><p>This entry is final once confirmed.</p>{action.status === 'missed' && <label>{t('Reason')}<textarea autoFocus required maxLength={255} value={note} onChange={e => setNote(e.target.value)} placeholder="Why was this dose not given?" /></label>}<div className="actions"><button className="secondary" type="button" onClick={() => setAction(null)}>{t('Cancel')}</button><button autoFocus={action.status === 'given'} className="primary" disabled={action.status === 'missed' && !note.trim()}>{t('Confirm')}</button></div></form></dialog></div>}
    </div>
  </>;
}
createRoot(document.getElementById('root')).render(<LanguageProvider><App /></LanguageProvider>);
