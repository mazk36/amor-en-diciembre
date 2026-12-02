import { z } from 'zod';
export const blockSchema = z.object({
  id:z.string().uuid(),
  type:z.enum(['letter','message','image','video','audio','link','coupon','date','memory']),
  text:z.string().max(12000).default(''),
  url:z.string().max(2000).optional().refine(v=>!v || /^https:\/\//i.test(v),'Usa un enlace HTTPS.'),
  path:z.string().max(300).regex(/^\d{1,2}\/[a-f0-9-]+\.(jpg|png|webp|mp4|webm|mp3|m4a|ogg|wav)$/).optional(),
});
export const giftSchema=z.object({title:z.string().trim().min(1).max(120),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),blocks:z.array(blockSchema).max(40)}).superRefine((gift,ctx)=>{
  for(const [i,b] of gift.blocks.entries()) {
    if(['image','video','audio'].includes(b.type) && !b.path) ctx.addIssue({code:'custom',message:'Falta subir el archivo.',path:['blocks',i]});
    if(b.type==='link' && !b.url) ctx.addIssue({code:'custom',message:'Falta el enlace.',path:['blocks',i]});
  }
});
export type Block=z.infer<typeof blockSchema> & {signedUrl?:string};
export type Gift=Omit<z.infer<typeof giftSchema>,'blocks'> & {blocks:Block[]};
export function embedUrl(raw:string):string|null {
  try {
    const u=new URL(raw);
    if(['youtube.com','www.youtube.com','youtu.be'].includes(u.hostname)) {
      const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');
      if(id && /^[\w-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    }
    if(u.hostname==='open.spotify.com' && /^\/(track|album|playlist)\/[a-zA-Z0-9]+$/.test(u.pathname)) return `https://open.spotify.com/embed${u.pathname}`;
  } catch { /* Display only a validated external HTTPS link. */ }
  return null;
}
