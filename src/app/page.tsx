'use client';
import {useEffect,useState} from 'react';
import {role,base} from '@/lib/api';
import Advent from '@/components/advent';
export default function Page(){const [ready,setReady]=useState(false);useEffect(()=>{role().then(r=>{if(!r)location.replace(`${base}/login/`);else if(r==='admin')location.replace(`${base}/admin/`);else setReady(true);}).catch(()=>location.replace(`${base}/login/`));},[]);return ready?<Advent/>:<main className="setup-page">Preparando nuestro calendario…</main>;}
