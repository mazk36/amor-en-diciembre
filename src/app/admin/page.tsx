'use client';
import {useEffect,useState} from 'react';
import {role,base} from '@/lib/api';
import Admin from '@/components/admin';
export default function Page(){const [ready,setReady]=useState(false);useEffect(()=>{role().then(r=>{if(r!=='admin')location.replace(`${base}/login/`);else setReady(true);}).catch(()=>location.replace(`${base}/login/`));},[]);return ready?<Admin/>:<main className="setup-page">Preparando tu taller…</main>;}
