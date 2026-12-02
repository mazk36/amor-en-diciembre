'use client';
import {api,base} from '@/lib/api';
import {useState} from 'react';
import {Heart,LockKeyhole} from 'lucide-react';
export default function Login(){
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const form=new FormData(e.currentTarget);
    try{const res=await api('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(form))});const data=await res.json();if(!res.ok)throw new Error(data.error);location.assign(data.role==='admin'?`${base}/admin/`:`${base}/`);}catch(e){setError(e instanceof Error?e.message:'No pudimos conectar.');}finally{setBusy(false);}
  }
  return <main className="login-page"><a className="brand" href={`${base}/`}>a<span>♡</span>d</a><div className="login-card"><Heart size={30} strokeWidth={1}/><span className="eyebrow">UN DICIEMBRE SOLO NUESTRO</span><h1>Hay algo bonito<br/>esperándote.</h1><p>Entra con tu invitación y deja que comience la magia.</p><form onSubmit={submit}><label>Tu correo<input name="email" type="email" required autoComplete="username"/></label><label>Tu contraseña<input name="password" type="password" required autoComplete="current-password"/></label><button className="gold-button" disabled={busy}>{busy?'Entrando…':'Entrar a nuestro diciembre'}<Heart size={16}/></button>{error&&<p role="alert" className="form-error">{error}</p>}</form><small><LockKeyhole size={13}/> Este rinconcito es solo para nosotros.</small></div></main>;
}
