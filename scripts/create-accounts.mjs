import {createClient} from '@supabase/supabase-js';
const required=['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','ADMIN_EMAIL','ADMIN_PASSWORD','PARTNER_EMAIL','PARTNER_PASSWORD'];
for(const name of required)if(!process.env[name])throw new Error(`Falta ${name}. Ejecuta node --env-file=.env.local scripts/create-accounts.mjs`);
if(process.env.ADMIN_EMAIL===process.env.PARTNER_EMAIL)throw new Error('Usa dos correos distintos.');
for(const key of ['ADMIN_PASSWORD','PARTNER_PASSWORD'])if(process.env[key].length<14)throw new Error(`${key} debe tener al menos 14 caracteres.`);
const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
for(const [role,prefix] of [['admin','ADMIN'],['partner','PARTNER']]){
 const {data:existing,error:lookup}=await db.from('members').select('user_id').eq('role',role).maybeSingle();if(lookup)throw lookup;if(existing){console.log(`Cuenta ${role}: ya existe, no se modifica.`);continue;}
 const {data,error}=await db.auth.admin.createUser({email:process.env[`${prefix}_EMAIL`],password:process.env[`${prefix}_PASSWORD`],email_confirm:true});
 if(error)throw error;
 const {error:grant}=await db.from('members').insert({user_id:data.user.id,role});
 if(grant){await db.auth.admin.deleteUser(data.user.id);throw grant;}
 console.log(`Cuenta ${role} creada correctamente.`);
}
console.log('Retira la clave service_role y las contraseñas del entorno de ejecución.');
