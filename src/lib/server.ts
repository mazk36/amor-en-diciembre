import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { Gift } from './content';
export const configured=()=>Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
export async function supabase() {
  if(!configured()) throw new ApiError('Conecta tu proyecto de Supabase para continuar.',503);
  const jar=await cookies();
  return createServerClient(process.env.SUPABASE_URL!,process.env.SUPABASE_ANON_KEY!,{cookies:{
    getAll:()=>jar.getAll(),
    setAll:(items)=>{try { items.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'})); } catch { /* Server components cannot refresh cookies; APIs perform refresh. */ }}
  }});
}
export class ApiError extends Error { constructor(message:string,public status=400){super(message);} }
export async function authorize(role?:'admin'|'partner') {
  const db=await supabase();
  const {data:{user},error}=await db.auth.getUser();
  if(error || !user) throw new ApiError('Inicia sesión para entrar a nuestro calendario.',401);
  const {data:member}=await db.from('members').select('role').eq('user_id',user.id).single();
  if(!member || (role && member.role!==role)) throw new ApiError('No tienes acceso a esta sección.',403);
  return {db,user,role:member.role as 'admin'|'partner'};
}
export function sameOrigin(req:Request) {
  const origin=req.headers.get('origin');
  const expected=process.env.APP_URL ? new URL(process.env.APP_URL).origin : new URL(req.url).origin;
  if(origin!==expected) throw new ApiError('Solicitud no permitida.',403);
}
export function response(data:unknown,status=200) {return NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie'}});}
export function failure(e:unknown) {
  if(e instanceof ApiError) return response({error:e.message},e.status);
  console.error('Request failed:', e instanceof Error ? e.message : 'unknown');
  return response({error:'No pudimos completar la solicitud. Inténtalo otra vez.'},500);
}
export async function signGift(db:Awaited<ReturnType<typeof supabase>>,gift:Gift):Promise<Gift> {
  return {...gift,blocks:await Promise.all(gift.blocks.map(async b=>{
    if(!b.path) return b;
    const {data,error}=await db.storage.from('surprises').createSignedUrl(b.path,300);
    if(error) throw new ApiError('No pudimos cargar un archivo. Vuelve a abrir el recuerdo.',502);
    return {...b,signedUrl:data.signedUrl};
  }))};
}
export function parseDay(value:string) {const day=Number(value);if(!Number.isInteger(day)||day<1||day>25) throw new ApiError('Día inválido.');return day;}
