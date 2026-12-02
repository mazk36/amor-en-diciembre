'use client';
import {createClient} from '@supabase/supabase-js';
import {giftSchema} from './content';
import {messages} from './calendar';
export const base='/amor-en-diciembre';
export function dbClient(){
 const token=typeof window==='undefined'?'':sessionStorage.getItem('advent_admin')||'';
 return createClient('https://wkcokjikdcdjggpdoqoo.supabase.co',process.env.NEXT_PUBLIC_SUPABASE_KEY!,{global:{headers:token?{'x-advent-admin':token}:{}},auth:{persistSession:false}});
}
export async function role(){const {data,error}=await dbClient().rpc('is_link_admin');return !error&&data?'admin':null;}
async function signed(gift:any){const db=dbClient();return {...gift,blocks:await Promise.all(gift.blocks.map(async(b:any)=>{if(!b.path)return b;const {data,error}=await db.storage.from('surprises').createSignedUrl(b.path,300);if(error)throw error;return {...b,signedUrl:data.signedUrl};}))};}
const result=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json'}});
export async function api(path:string,opts:RequestInit={}){try{
 const db=dbClient();
 if(path==='/api/auth/logout'){sessionStorage.removeItem('advent_admin');return result({ok:true});}
 if(path==='/api/calendar'){const {data,error}=await db.rpc('public_calendar');if(error)throw error;return result(data);}
 const g=path.match(/^\/api\/gifts\/(\d+)$/);if(g){const {data,error}=await db.rpc('public_gift',{gift_day:Number(g[1]),do_open:opts.method==='POST'});if(error)throw error;if(data.error)return result({error:messages[data.error as keyof typeof messages]??'Regalo no disponible.'},409);return result({...data,gift:await signed(data.gift)});}
 if(await role()!=='admin')return result({error:'Acceso denegado.'},403);
 const a=path.match(/^\/api\/admin\/days\/(\d+)$/);if(a){const day=Number(a[1]);if(opts.method==='PUT'){const p=JSON.parse(opts.body as string),parsed=giftSchema.safeParse(p.gift);if(!parsed.success)throw new Error(parsed.error.issues[0]?.message);if(p.mode==='publish'&&!parsed.data.blocks.length)throw new Error('Agrega una sorpresa antes de publicar.');for(const b of parsed.data.blocks)if(b.path&&!b.path.startsWith(`${day}/`))throw new Error('Archivo de otro día.');const update={draft:parsed.data,...(p.mode==='publish'?{published:parsed.data}:{}),updated_at:new Date().toISOString()};const {data,error}=await db.from('surprises').update(update).eq('day',day).eq('updated_at',p.expectedUpdatedAt).select('updated_at').maybeSingle();if(error)throw error;if(!data)throw new Error('Este día cambió en otra ventana. Vuelve a seleccionarlo.');return result({updatedAt:data.updated_at});}
 const {data,error}=await db.from('surprises').select('*').eq('day',day).single();if(error)throw error;const openings=await db.rpc('public_openings_admin',{gift_day:day});if(openings.error)throw openings.error;return result({...data,draft:await signed(data.draft),openings:openings.data});}
 if(path==='/api/admin/upload'){const {day,type,size}=JSON.parse(opts.body as string);const ext:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm','audio/mpeg':'mp3','audio/mp4':'m4a','audio/ogg':'ogg','audio/wav':'wav','audio/webm':'webm'};if(!ext[type]||size>52428800)throw new Error('Archivo no permitido o mayor de 50 MB.');const path=`${day}/${crypto.randomUUID()}.${ext[type]}`;const {data,error}=await db.storage.from('surprises').createSignedUploadUrl(path);if(error)throw error;return result({path,url:data.signedUrl});}
 return result({error:'Ruta desconocida'},404);
 }catch(e){return result({error:e instanceof Error?e.message:'Error de conexión con Supabase.'},400);}}
