'use client';
import type {Gift} from '@/lib/content';
import {embedUrl} from '@/lib/content';
import {Heart,Ticket,CalendarHeart,Play} from 'lucide-react';
export default function GiftContent({gift}:{gift:Gift}){return <div className="gift-content" style={{'--gift-accent':gift.color} as React.CSSProperties}>
  <span className="eyebrow">CON TODO MI AMOR</span><h2>{gift.title}</h2><div className="little-divider">✦ ♡ ✦</div>
  {gift.blocks.map(b=>{const embed=b.url?embedUrl(b.url):null;return <section key={b.id} className={`content-block block-${b.type}`}>
    {b.type==='image'&&b.signedUrl&&<figure><img src={b.signedUrl} alt={b.text||'Un recuerdo nuestro'} loading="lazy"/>{b.text&&<figcaption>{b.text}</figcaption>}</figure>}
    {b.type==='video'&&b.signedUrl&&<><video src={b.signedUrl} controls playsInline preload="metadata"/>{b.text&&<p>{b.text}</p>}</>}
    {b.type==='audio'&&b.signedUrl&&<><Play size={22}/><p>{b.text||'Un pedacito de mi voz para ti'}</p><audio controls src={b.signedUrl} preload="metadata"/></>}
    {b.type==='link'&&b.url&&<>{b.text&&<p>{b.text}</p>}{embed?<iframe src={embed} title={b.text||'Nuestra canción'} allow="encrypted-media; fullscreen; picture-in-picture" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>:<a href={b.url} target="_blank" rel="noopener noreferrer" className="gold-button">Descubrir este detalle <Heart size={16}/></a>}</>}
    {b.type==='coupon'&&<Ticket size={28}/>}{b.type==='date'&&<CalendarHeart size={28}/>}
    {!['image','video','audio','link'].includes(b.type)&&<p>{b.text}</p>}
  </section>;})}<div className="letter-signature">Siempre tú. Siempre nosotros.</div>
</div>;}
