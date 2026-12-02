'use client';
import {useEffect,useState} from 'react';
import {role,base} from '@/lib/api';
import Admin from '@/components/admin';
export default function Page(){const [state,setState]=useState('loading');useEffect(()=>{const token=new URLSearchParams(location.hash.slice(1)).get('key');if(token){sessionStorage.setItem('advent_admin',token);history.replaceState(null,'',`${base}/admin/`);}role().then(r=>setState(r==='admin'?'ready':'denied')).catch(()=>setState('denied'));},[]);return state==='ready'?<Admin/>:<main className="setup-page">{state==='denied'?'Necesitas tu enlace privado de administrador.':'Abriendo tu taller…'}</main>;}
