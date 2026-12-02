import {describe,it,expect} from 'vitest';
import {dayState,limaDate,nextSurprise,countdown} from '../src/lib/calendar';
import {giftSchema,embedUrl} from '../src/lib/content';
describe('December 2026 in Lima',()=>{
 it('starts locked before December',()=>{for(let d=1;d<=25;d++)expect(dayState(d,new Date('2026-12-01T04:59:59Z'),[])).toBe('locked');});
 it('unlocks at 10 p.m. Lima, not midnight or device time',()=>{expect(dayState(1,new Date('2026-12-02T02:59:59Z'),[])).toBe('locked');expect(dayState(1,new Date('2026-12-02T03:00:00Z'),[])).toBe('today');expect(dayState(2,new Date('2026-12-03T02:59:59Z'),[])).toBe('locked');expect(dayState(2,new Date('2026-12-03T03:00:00Z'),[])).toBe('today');});
 it('never unlocks a missed day and preserves opened memories after Christmas',()=>{expect(dayState(1,new Date('2026-12-02T05:00:00Z'),[])).toBe('missed');expect(dayState(1,new Date('2027-01-01T00:00:00Z'),[1])).toBe('opened');});
 it('has exactly one current day for all 25 dates',()=>{for(let d=1;d<=25;d++){const now=new Date(`2026-12-${String(d).padStart(2,'0')}T22:30:00-05:00`);expect(Array.from({length:25},(_,i)=>dayState(i+1,now,[])).filter(s=>s==='today')).toHaveLength(1);}});
 it('counts down to 10 p.m. Lima and ends after the last release',()=>{expect(nextSurprise(Date.parse('2026-12-25T21:59:59-05:00'))).toBe(Date.parse('2026-12-26T03:00:00Z'));expect(nextSurprise(Date.parse('2026-12-26T03:00:00Z'))).toBe(null);expect(countdown(2000,3000)).toEqual({days:0,hours:0,minutes:0,seconds:0});});
});
describe('content validation',()=>{
 const base={title:'Para ti',color:'#c7a66b'};const id='00000000-0000-4000-8000-000000000001';
 it('requires real uploads for multimedia',()=>expect(giftSchema.safeParse({...base,blocks:[{id,type:'image',text:''}]}).success).toBe(false));
 it('rejects script links and arbitrary storage paths',()=>{expect(giftSchema.safeParse({...base,blocks:[{id,type:'link',text:'',url:'javascript:alert(1)'}]}).success).toBe(false);expect(giftSchema.safeParse({...base,blocks:[{id,type:'image',text:'',path:'../../secrets'}]}).success).toBe(false);});
 it('never embeds unknown hosts or HTML',()=>{expect(embedUrl('https://youtube.com.evil.com/watch?v=abcdefghijk')).toBe(null);expect(embedUrl('https://youtu.be/abcdefghijk')).toBe('https://www.youtube-nocookie.com/embed/abcdefghijk');expect(embedUrl('https://open.spotify.com/track/abc123')).toBe('https://open.spotify.com/embed/track/abc123');});
});
