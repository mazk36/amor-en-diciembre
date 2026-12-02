'use client';
import {api,base} from '@/lib/api';
import {useCallback,useEffect,useRef,useState} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {Heart,LockKeyhole,Volume2,VolumeX,Sparkles,Gift as GiftIcon,Star,Check,X,LogOut,ChevronDown} from 'lucide-react';
import {type Calendar,type DayState,countdown,nextSurprise,messages} from '@/lib/calendar';
import type {Gift} from '@/lib/content';
import GiftContent from './gift-content';
import {Snow,useMusic} from './effects';
const demoCalendar:Calendar={serverNow:'2026-12-01T17:00:00Z',localDate:'2026-12-01',days:Array.from({length:25},(_,i)=>({day:i+1,state:i===0?'today':'locked'}))};
const sayings=['Mi parte favorita de diciembre eres tú.','Contigo, hasta los días fríos tienen abrigo.','Hay mil formas de decir te amo. Esta es una.','Qué suerte la mía, coincidir contigo.'];
function GiftBox({day,state}:{day:number;state:DayState}){return <div className={`present present-${day%5} ${state==='opened'?'unwrapped':''}`} aria-hidden="true"><div className="present-body"/><div className="present-ribbon"/><div className="present-lid"/><div className="bow"><i/><i/><b/></div>{day%4===0?<Heart className="box-mark" size={18}/>:day%3===0?<Star className="box-mark" size={18}/>:<span className="box-mark">✦</span>}</div>;}
export default function Advent({demo=false}:{demo?:boolean}){
  const [calendar,setCalendar]=useState<Calendar|null>(demo?demoCalendar:null),[clock,setClock]=useState(demo?Date.parse(demoCalendar.serverNow):0);
  const anchor=useRef({server:demo?Date.parse(demoCalendar.serverNow):0,at:0});
  const [music,setMusic]=useState(false),[effects,setEffects]=useState(true),[notice,setNotice]=useState(''),[loading,setLoading]=useState(false);
  const [selected,setSelected]=useState<number|null>(null),[revealing,setRevealing]=useState(false),[gift,setGift]=useState<Gift|null>(null);
  const dialog=useRef<HTMLDialogElement>(null),reduced=useReducedMotion();
  useMusic(music);
  const refresh=useCallback(async()=>{
    if(demo)return;
    try{const res=await api('/api/calendar',{cache:'no-store'});if(res.status===401){location.assign(`${base}/login/`);return;}const data=await res.json();if(!res.ok)throw new Error(data.error);anchor.current={server:Date.parse(data.serverNow),at:performance.now()};setClock(anchor.current.server);setCalendar(data);}catch(e){setNotice(e instanceof Error?e.message:'No pudimos conectar.');}
  },[demo]);
  useEffect(()=>{anchor.current.at=performance.now();void refresh();const interval=setInterval(()=>void refresh(),30000);const visibility=()=>{if(document.visibilityState==='visible')void refresh();};document.addEventListener('visibilitychange',visibility);return()=>{clearInterval(interval);document.removeEventListener('visibilitychange',visibility);};},[refresh]);
  useEffect(()=>{const interval=setInterval(()=>{if(anchor.current.server)setClock(anchor.current.server+performance.now()-anchor.current.at);},1000);return()=>clearInterval(interval);},[]);
  useEffect(()=>{const v=localStorage.getItem('advent-effects');if(v==='off')setEffects(false);},[]);
  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),6500);return()=>clearTimeout(t);},[notice]);
  useEffect(()=>{if(selected!==null&&!dialog.current?.open)dialog.current?.showModal();},[selected]);
  const opened=calendar?.days.filter(d=>d.state==='opened')??[];
  const next=nextSurprise(clock),until=next?countdown(next,clock):null;
  const christmas=countdown(Date.parse('2026-12-25T00:00:00-05:00'),clock);
  async function openDay(day:number,state:DayState){
    if(loading)return;
    if(state==='locked'||state==='missed'){setNotice(messages[state==='locked'?'future':'missed']);return;}
    setLoading(true);setGift(null);setSelected(day);setRevealing(true);
    try{
      let data:{gift:Gift};
      if(demo){data={gift:{title:'El comienzo de algo bonito',color:'#c7a66b',blocks:[{id:'00000000-0000-4000-8000-000000000001',type:'letter',text:'Esta es una carta de ejemplo.\n\nAquí podrás guardar tus propias palabras, sus fotografías y esos pequeños detalles que hacen grande su historia.\n\nConfigura Supabase para comenzar vuestro calendario privado. ♡'}]}};}
      else{const res=await api(`/api/gifts/${day}`,{method:state==='opened'?'GET':'POST',cache:'no-store'});data=await res.json();if(!res.ok)throw new Error((data as unknown as {error:string}).error);}
      if(!reduced&&effects)await new Promise(r=>setTimeout(r,1900));
      setGift(data.gift);setRevealing(false);
    }catch(e){dialog.current?.close();setSelected(null);setRevealing(false);setNotice(e instanceof Error?e.message:'Un momento, amor. Inténtalo otra vez.');}
    finally{setLoading(false);void refresh();}
  }
  function close(){if(loading)return;dialog.current?.close();setSelected(null);setGift(null);}
  async function logout(){await api('/api/auth/logout',{method:'POST'});location.assign(`${base}/login/`);}
  return <div className={`advent ${effects&&!reduced?'effects-on':''}`}>
    <Snow enabled={effects&&!reduced}/><div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <div className="fairy-lights" aria-hidden="true">{Array.from({length:19},(_,i)=><i key={i} style={{animationDelay:`${i*.3}s`}}/>)}</div>
    {demo&&<div className="demo-banner">Vista de ejemplo · 1 de diciembre de 2026 · <a href={`${base}/admin/`}>Configura tu calendario privado</a></div>}
    <header className="site-header"><a className="wordmark" href={`${base}/`}>amor<span>en</span>diciembre <Heart size={16}/></a><nav aria-label="Principal"><a href="#calendario" className="active">Nuestro calendario</a><a href="#recuerdos">Nuestros recuerdos</a></nav><div className="header-controls"><button aria-label={music?'Desactivar música':'Activar música'} aria-pressed={music} onClick={()=>setMusic(!music)}>{music?<Volume2 size={18}/>:<VolumeX size={18}/>}</button><button aria-label={effects?'Desactivar efectos':'Activar efectos'} aria-pressed={effects} onClick={()=>{setEffects(!effects);localStorage.setItem('advent-effects',effects?'off':'on');}}><Sparkles size={18}/></button>{!demo&&<button onClick={logout} aria-label="Cerrar sesión"><LogOut size={17}/></button>}</div></header>
    <main>
      <section className="hero"><div className="hero-spark spark-left" aria-hidden="true">✧</div><div className="hero-spark spark-right" aria-hidden="true">✧</div><span className="eyebrow"><span/> UN DICIEMBRE ESCRITO PARA TI <span/></span><h1>25 días, 25 sorpresas,<br/><em>un solo amor.</em></h1><p>Cada día de diciembre guarda algo especial para ti.<br className="desktop-br"/> Porque no necesito que sea Navidad para recordarte cuánto te amo.</p><div className="hero-bottom"><span className="date-label">1 — 25 DICIEMBRE, 2026</span><span className="mini-heart">♡</span><span className="christmas-label">{clock?christmas.days:'—'} días para Navidad</span></div></section>
      <section className="calendar-wrap" id="calendario"><div className="calendar-heading"><div><span className="eyebrow">UN REGALO. UN DÍA. UN RECUERDO.</span><h2>La magia está en esperarte.</h2></div><div className="countdown"><span>{until?'TU PRÓXIMA SORPRESA EN':'CADA RECUERDO ES NUESTRO'}</span>{until?<div>{String(until.days*24+until.hours).padStart(2,'0')}<b>h</b><i>:</i>{String(until.minutes).padStart(2,'0')}<b>m</b><i>:</i>{String(until.seconds).padStart(2,'0')}<b>s</b></div>:<div className="countdown-end">Feliz Navidad, amor ♡</div>}</div></div>
      <div className="progress-row"><div className="progress-label"><Heart size={14}/><span>{opened.length} de 25 sorpresas descubiertas</span></div><div className="progress-track" role="progressbar" aria-label="Sorpresas descubiertas" aria-valuemin={0} aria-valuemax={25} aria-valuenow={opened.length}><div style={{width:`${opened.length/25*100}%`}}/></div><span className="progress-percent">{Math.round(opened.length/25*100)}% de nuestra historia</span></div>
      {!calendar?<div className="calendar-loading">Preparando un diciembre contigo… <button onClick={()=>void refresh()}>Volver a intentar</button></div>:<div className="calendar-grid">{calendar.days.map(({day,state})=><motion.button key={day} whileHover={reduced?{}:{y:-5}} whileTap={reduced?{}:{scale:.97}} className={`day-card state-${state} ${day===25?'christmas-card':''}`} onClick={()=>void openDay(day,state)} disabled={loading} aria-label={`Día ${day}, ${state==='today'?'abre tu regalo':state==='opened'?'ver recuerdo':state==='missed'?'día pasado sin abrir':'regalo bloqueado'}`}><div className="day-top"><span>{String(day).padStart(2,'0')}</span>{state==='today'?<span className="today-pill">PARA HOY</span>:state==='opened'?<Check size={14}/>:<LockKeyhole size={13}/>}</div><GiftBox day={day} state={state}/><div className="day-bottom">{day===25?<><Star size={12}/> Nuestra Navidad</>:state==='today'?<>Ábreme, amor <Heart size={12}/></>:state==='opened'?<>Volver a este recuerdo <Heart size={12}/></>:state==='missed'?'Un día que pasó':`${day} de diciembre`}</div>{state==='today'&&<span className="card-glint" aria-hidden="true"/>}</motion.button>)}</div>}
      <div className="calendar-footnote"><LockKeyhole size={13}/> Cada regalo tiene su momento. Los recuerdos que abrimos se quedan para siempre.</div></section>
      <section className="memories" id="recuerdos"><span className="eyebrow">LO BONITO SE QUEDA</span><h2>Nuestros recuerdos</h2>{opened.length?<div className="memory-grid">{opened.map(d=><button key={d.day} onClick={()=>void openDay(d.day,'opened')}><Heart size={23}/><span>El regalo del día {d.day}</span><small>Volver a sentirlo</small></button>)}</div>:<><div className="memory-symbol"><Heart size={29} strokeWidth={1}/><Sparkles size={15}/></div><p>Aquí guardaremos cada sorpresa que descubras.<br/>Nuestro pequeño álbum de un diciembre inolvidable.</p></>}</section>
      <section className="love-note"><span>“</span><p>Si pudiera pedirle algo a diciembre,<br/>sería vivir todos mis diciembres contigo.</p><Heart size={17}/></section>
    </main>
    <footer><span>Hecho con amor, solo para ti.</span><button onClick={()=>setNotice(sayings[Math.floor(Math.random()*sayings.length)])} aria-label="Un pequeño mensaje de amor">♡</button><span>Lima, Perú · Navidad 2026</span></footer>
    <AnimatePresence>{notice&&<motion.div className="toast" role="status" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:10}}><Heart size={20}/><p>{notice}</p><button onClick={()=>setNotice('')} aria-label="Cerrar mensaje"><X size={16}/></button></motion.div>}</AnimatePresence>
    <dialog ref={dialog} aria-label={revealing?'Abriendo tu sorpresa':'Tu sorpresa del día'} className={`surprise-dialog ${selected===25?'christmas-reveal':''}`} onCancel={e=>{if(loading)e.preventDefault();else close();}} onClose={()=>{if(!loading){setSelected(null);setGift(null);}}}>
      <button className="modal-close" onClick={close} disabled={loading} aria-label="Cerrar sorpresa"><X size={22}/></button>
      {revealing?<div className={`reveal-stage ${effects&&!reduced?'animated':''}`}><span className="eyebrow">DÍA {selected} · SOLO PARA TI</span><div className="opening-gift"><GiftBox day={selected??1} state="today"/></div><h2>Un poquito de magia…</h2><p>Y muchísimo amor.</p>{effects&&!reduced&&<div className="burst">{Array.from({length:selected===25?48:20},(_,i)=><i key={i} style={{'--angle':`${i*137.5}deg`,'--distance':`${80+i%5*25}px`,'--delay':`${i%5*.08}s`} as React.CSSProperties}>{i%3===0?'♡':'✦'}</i>)}</div>}</div>:gift?<><div className="gift-day-label">{demo?'CARTA DE EJEMPLO · ':''}DICIEMBRE {selected}, 2026</div>{selected===25&&<div className="christmas-confetti" aria-hidden="true">✦ ♡ ✧ ♡ ✦<br/>Feliz Navidad, mi amor</div>}{selected===25&&effects&&!reduced&&<div className="fireworks" aria-hidden="true">{Array.from({length:6},(_,n)=><div className="firework" key={n} style={{'--x':`${15+(n*29)%75}%`,'--y':`${12+(n*17)%65}%`,'--launch':`${n*.4}s`} as React.CSSProperties}>{Array.from({length:16},(_,i)=><i key={i} style={{'--angle':`${i*22.5}deg`,'--distance':`${60+i%3*20}px`} as React.CSSProperties}>{i%4===0?'♡':'·'}</i>)}</div>)}</div>}<GiftContent gift={gift}/><button className="text-button" onClick={close}>Guardar este instante <Heart size={15}/></button></>:null}
    </dialog>
  </div>;
}
