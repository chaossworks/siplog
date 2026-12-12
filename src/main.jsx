import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Plus, X, Pencil, Trash2, Droplets, Zap, Coffee, CupSoda, LogOut, LockKeyhole, ExternalLink } from 'lucide-react';
import './style.css';

const supabase = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
  : null;
const ADMIN_ID = import.meta.env.VITE_ADMIN_USER_ID || '';
const X_URL = 'https://x.com/chaossworks';
const fmt = n => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number(n || 0));
const ago = value => {
  const s = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s} seconds ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} month${mo === 1 ? '' : 's'} ago`;
  return `${Math.floor(mo / 12)} years ago`;
};

function App() {
  const isAdminRoute = window.location.pathname.replace(/\/+$/, '') === '/admin';
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState('');
  const [brands, setBrands] = useState([]);
  const [variants, setVariants] = useState([]);
  const [entries, setEntries] = useState([]);
  const [modal, setModal] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({brand_id:'',variant_id:'',item_name:'',category:'Energy drink',volume_ml:'500',caffeine_mg:'160',is_historical:false,consumed_date:''});
  const [brandForm, setBrandForm] = useState({name:'',category:'Energy drink'});
  const [variantForm, setVariantForm] = useState({brand_id:'',name:'',volume_ml:'500',caffeine_mg:'160'});

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({data}) => { setSession(data.session); setAuthReady(true); });
    const {data: listener} = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  const isAdmin = !!session?.user && !!ADMIN_ID && session.user.id === ADMIN_ID;

  async function load() {
    if (!supabase) return;
    const [b,v,e] = await Promise.all([
      supabase.from('brands').select('*').order('name'),
      supabase.from('variants').select('*').order('name'),
      supabase.from('entries').select('*').order('entered_at',{ascending:false})
    ]);
    const err = b.error || v.error || e.error;
    if (err) setNotice(err.message);
    setBrands(b.data || []); setVariants(v.data || []); setEntries(e.data || []);
  }
  useEffect(() => { if (authReady) load(); }, [authReady]);
  useEffect(() => { const t=setInterval(()=>setEntries(x=>[...x]),15000); return ()=>clearInterval(t); }, []);

  const totals = useMemo(() => {
    const sum = (test, field) => entries.filter(test).reduce((a,e)=>a+Number(e[field]||0),0);
    return {caffeine:sum(()=>true,'caffeine_mg'),energy:sum(e=>/energy/i.test(e.category),'volume_ml'),carbonated:sum(e=>/carbonated/i.test(e.category),'volume_ml')};
  },[entries]);
  const ranking = useMemo(() => {
    const map = new Map();
    entries.forEach(e => {
      const name = brands.find(b=>b.id===e.brand_id)?.name || e.item_name;
      map.set(name,(map.get(name)||0)+Number(e.volume_ml||0));
    });
    return [...map.entries()].sort((a,b)=>b[1]-a[1]);
  },[entries,brands]);

  async function signIn(ev) {
    ev.preventDefault(); setBusy(true);
    const {error}=await supabase.auth.signInWithOtp({email, options:{emailRedirectTo:window.location.origin+'/admin'}});
    setNotice(error ? error.message : 'Sign-in link sent. Open it from this device to access the admin page.');
    setBusy(false);
  }
  async function signOut(){await supabase.auth.signOut(); window.location.href='/';}

  function openNewEntry(){
    setEditing(null);
    setForm({brand_id:brands[0]?.id||'',variant_id:'',item_name:'',category:brands[0]?.category||'Energy drink',volume_ml:'500',caffeine_mg:'160',is_historical:false,consumed_date:''});
    setModal('entry');
  }
  function openEdit(e){
    setEditing(e);
    setForm({brand_id:e.brand_id||'',variant_id:e.variant_id||'',item_name:e.item_name,category:e.category,volume_ml:String(e.volume_ml),caffeine_mg:String(e.caffeine_mg),is_historical:e.is_historical,consumed_date:e.consumed_at?e.consumed_at.slice(0,10):''});
    setModal('entry');
  }
  async function saveEntry(ev){
    ev.preventDefault(); if(!isAdmin)return; setBusy(true);
    const payload={user_id:session.user.id,brand_id:form.brand_id||null,variant_id:form.variant_id||null,item_name:form.item_name||variants.find(v=>v.id===form.variant_id)?.name||brands.find(b=>b.id===form.brand_id)?.name||'Drink',category:form.category,volume_ml:Number(form.volume_ml||0),caffeine_mg:Number(form.caffeine_mg||0),is_historical:!!form.is_historical,consumed_at:form.is_historical&&form.consumed_date?new Date(`${form.consumed_date}T12:00:00`).toISOString():null};
    const result=editing?await supabase.from('entries').update(payload).eq('id',editing.id):await supabase.from('entries').insert(payload);
    setBusy(false); if(result.error){setNotice(result.error.message);return;} setModal(''); await load();
  }
  async function saveBrand(ev){
    ev.preventDefault();if(!isAdmin)return;setBusy(true);
    const {error}=await supabase.from('brands').insert({user_id:session.user.id,name:brandForm.name.trim(),category:brandForm.category});
    setBusy(false);if(error)setNotice(error.message);else{setBrandForm({name:'',category:'Energy drink'});setModal('');await load();}
  }
  async function saveVariant(ev){
    ev.preventDefault();if(!isAdmin)return;setBusy(true);
    const {error}=await supabase.from('variants').insert({user_id:session.user.id,brand_id:variantForm.brand_id,name:variantForm.name.trim(),default_volume_ml:Number(variantForm.volume_ml||0),default_caffeine_mg:Number(variantForm.caffeine_mg||0)});
    setBusy(false);if(error)setNotice(error.message);else{setVariantForm({brand_id:'',name:'',volume_ml:'500',caffeine_mg:'160'});setModal('');await load();}
  }
  async function deleteEntry(e){
    if(!isAdmin||!confirm('Delete this entry?'))return;
    const {error}=await supabase.from('entries').delete().eq('id',e.id);
    if(error)setNotice(error.message);else await load();
  }
  const selectedVariants=variants.filter(v=>v.brand_id===form.brand_id);

  if(!supabase)return <main className="setup"><h1>Siplog.</h1><p>Add your Supabase URL and publishable key to the .env file, then restart Vite.</p></main>;
  if(!authReady)return <main className="setup">Loading Siplog…</main>;

  if(isAdminRoute && !isAdmin) return <main className="auth">
    <a className="brand" href="/">Siplog.</a><p className="eyebrow">PRIVATE ADMIN ACCESS</p><h1>Manage the archive.</h1>
    {!session ? <><p>Sign in with the administrator email to add and edit entries.</p><form onSubmit={signIn}><input type="email" required placeholder="Your admin email" value={email} onChange={e=>setEmail(e.target.value)}/><button disabled={busy}>Send sign-in link</button></form></> : <p>This account does not have administrator access.</p>}
    {notice&&<small className="auth-note">{notice}</small>}<a className="back-link" href="/">← Back to public dashboard</a>
  </main>;

  return <main className="shell">
    <header className="topbar"><div className="brand-group"><a className="brand" href="/">Siplog.</a><a className="x-link" href={X_URL} target="_blank" rel="noreferrer">Find me on X <ExternalLink size={12}/></a></div><div className="top-actions">{isAdmin?<><span>Admin mode</span><button className="text-btn" onClick={signOut}><LogOut size={15}/> Sign out</button></>:<span>Personal archive</span>}</div></header>
    <section className="intro"><p className="eyebrow">A RUNNING RECORD</p><h1>What I've consumed.</h1><p>A personal archive of food, drinks, and questionable beverage decisions.</p></section>
    {notice&&<div className="notice" onClick={()=>setNotice('')}>{notice}<X size={14}/></div>}
    <section className="stats">
      <article className="stat water"><div className="stat-label"><Droplets size={18}/> Water</div><strong>∞ <small>ml</small></strong><p>There is no keeping count.</p></article>
      <article className="stat"><div className="stat-label"><Zap size={18}/> Energy drinks</div><strong>{fmt(totals.energy)} <small>ml</small></strong><p>Recorded volume</p></article>
      <article className="stat"><div className="stat-label"><CupSoda size={18}/> Carbonated drinks</div><strong>{fmt(totals.carbonated)} <small>ml</small></strong><p>Recorded volume</p></article>
      <article className="stat"><div className="stat-label"><Coffee size={18}/> Caffeine</div><strong>{fmt(totals.caffeine)} <small>mg</small></strong><p>Across recorded entries</p></article>
    </section>
    <section className="section"><div className="section-head"><div><p className="eyebrow">THE LEADERBOARD</p><h2>Consumption ranking</h2></div><span className="muted">{ranking.length} brands</span></div>
      <div className="ranking"><div className="rank-row water-rank"><span className="rank-num">∞</span><div className="rank-name"><b>Water</b><small>Forever in first place</small></div><b>∞ ml</b></div>
      {ranking.map(([name,amount],i)=><div className="rank-row" key={name}><span className="rank-num">{String(i+2).padStart(2,'0')}</span><div className="rank-name"><b>{name}</b><small>All variants combined</small></div><b>{fmt(amount)} ml</b></div>)}
      {!ranking.length&&<p className="empty">Your leaderboard will appear after the first entry.</p>}</div>
    </section>
    <section className="section"><div className="section-head"><div><p className="eyebrow">THE PAPER TRAIL</p><h2>Recent entries</h2></div><span className="muted">Latest 10</span></div>
      <div className="entry-list">{entries.slice(0,10).map(e=><div className="entry-row" key={e.id}><div className="entry-symbol"><CupSoda size={18}/></div><div className="entry-main"><b>{e.item_name}</b><small>{e.category}{e.is_historical?' · Historical entry':''} · {ago(e.entered_at)}</small></div><div className="entry-amount"><b>{fmt(e.volume_ml)} ml</b><small>{fmt(e.caffeine_mg)} mg caffeine</small></div>{isAdmin&&<><button className="icon-btn" title="Edit" onClick={()=>openEdit(e)}><Pencil size={15}/></button><button className="icon-btn" title="Delete" onClick={()=>deleteEntry(e)}><Trash2 size={15}/></button></>}</div>)}
      {!entries.length&&<p className="empty">Nothing here yet. The first entry starts the archive.</p>}</div>
    </section>
    {isAdmin&&<section className="section quick-actions"><div><p className="eyebrow">ADMINISTRATION</p><h2>Add something.</h2></div><div className="action-buttons"><button onClick={openNewEntry}><Plus size={17}/> Add entry</button><button className="secondary" onClick={()=>setModal('brand')}><Plus size={16}/> New brand</button><button className="secondary" onClick={()=>{setVariantForm({brand_id:brands[0]?.id||'',name:'',volume_ml:'500',caffeine_mg:'160'});setModal('variant')}}><Plus size={16}/> New variant</button></div></section>}
    <footer><span>Since the first recorded entry. Not since the beginning of time.</span>{!isAdmin&&<a className="admin-link" href="/admin" aria-label="Admin login"><LockKeyhole size={13}/></a>}</footer>
    {modal&&isAdmin&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModal('')}}><div className="modal"><div className="modal-head"><h2>{modal==='entry'?(editing?'Edit entry':'Add an entry'):modal==='brand'?'Add a brand':'Add a variant'}</h2><button className="icon-btn" onClick={()=>setModal('')}><X/></button></div>
      {modal==='entry'&&<form onSubmit={saveEntry} className="form">
        <label>Brand<select value={form.brand_id} onChange={e=>setForm({...form,brand_id:e.target.value,variant_id:''})}><option value="">No brand / custom item</option>{brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label>Variant<select value={form.variant_id} onChange={e=>{const v=variants.find(x=>x.id===e.target.value);setForm({...form,variant_id:e.target.value,item_name:v?.name||form.item_name,volume_ml:v?.default_volume_ml??form.volume_ml,caffeine_mg:v?.default_caffeine_mg??form.caffeine_mg})}}><option value="">Choose variant (optional)</option>{selectedVariants.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
        <label>Display name<input value={form.item_name} onChange={e=>setForm({...form,item_name:e.target.value})} placeholder="e.g. Monster Ultra Violet"/></label>
        <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Energy drink','Carbonated drink','Coffee','Tea','Juice','Water','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
        <div className="two"><label>Volume (ml)<input type="number" min="0" step="any" required value={form.volume_ml} onChange={e=>setForm({...form,volume_ml:e.target.value})}/></label><label>Caffeine (mg)<input type="number" min="0" step="any" value={form.caffeine_mg} onChange={e=>setForm({...form,caffeine_mg:e.target.value})}/></label></div>
        <label className="check"><input type="checkbox" checked={form.is_historical} onChange={e=>setForm({...form,is_historical:e.target.checked})}/> This is a historical/backfilled entry</label>
        {form.is_historical&&<label>Approximate consumption date (optional)<input type="date" value={form.consumed_date} onChange={e=>setForm({...form,consumed_date:e.target.value})}/><small className="hint">Leave blank if unknown. The entry timestamp remains the date it was added.</small></label>}
        <button disabled={busy}>{editing?'Save changes':'Add to archive'}</button>
      </form>}
      {modal==='brand'&&<form onSubmit={saveBrand} className="form"><label>Brand name<input required value={brandForm.name} onChange={e=>setBrandForm({...brandForm,name:e.target.value})} placeholder="e.g. Red Bull"/></label><label>Category<select value={brandForm.category} onChange={e=>setBrandForm({...brandForm,category:e.target.value})}>{['Energy drink','Carbonated drink','Coffee','Tea','Juice','Water','Other'].map(x=><option key={x}>{x}</option>)}</select></label><button disabled={busy}>Save brand</button></form>}
      {modal==='variant'&&<form onSubmit={saveVariant} className="form"><label>Brand<select required value={variantForm.brand_id} onChange={e=>setVariantForm({...variantForm,brand_id:e.target.value})}><option value="">Choose brand</option>{brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><label>Variant name<input required value={variantForm.name} onChange={e=>setVariantForm({...variantForm,name:e.target.value})} placeholder="e.g. Ultra / Sugarfree / Pipeline Punch"/></label><div className="two"><label>Default volume (ml)<input type="number" min="0" value={variantForm.volume_ml} onChange={e=>setVariantForm({...variantForm,volume_ml:e.target.value})}/></label><label>Default caffeine (mg)<input type="number" min="0" value={variantForm.caffeine_mg} onChange={e=>setVariantForm({...variantForm,caffeine_mg:e.target.value})}/></label></div><small className="hint">Defaults are suggestions; override them for each entry.</small><button disabled={busy}>Save variant</button></form>}
    </div></div>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
