'use client';
import {useEffect,useRef} from 'react';
export function Snow({enabled}:{enabled:boolean}){return enabled&&<div className="snow" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,animationDelay:`-${i*.91}s`,animationDuration:`${12+i%7}s`,opacity:.12+(i%4)*.09,width:i%3===0?4:2,height:i%3===0?4:2}}/>)}</div>;}
// An original, quiet bell melody generated locally. No audio requests or tracking.
export function useMusic(enabled:boolean){
  const ref=useRef<AudioContext|null>(null);
  useEffect(()=>{
    if(!enabled)return;
    const ctx=new AudioContext();ref.current=ctx;void ctx.resume();
    let timer:ReturnType<typeof setTimeout>;
    const melody=[523.25,659.25,783.99,659.25,587.33,698.46,880,783.99,659.25,587.33,523.25,392];
    function play(){if(ctx.state==='closed')return;const start=ctx.currentTime+.1;melody.forEach((note,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=note;gain.gain.setValueAtTime(0,start+i*.65);gain.gain.linearRampToValueAtTime(.075,start+i*.65+.02);gain.gain.exponentialRampToValueAtTime(.0001,start+i*.65+1.6);osc.connect(gain);gain.connect(ctx.destination);osc.start(start+i*.65);osc.stop(start+i*.65+1.7);});timer=setTimeout(play,12000);}
    play();return()=>{clearTimeout(timer);void ctx.close();ref.current=null;};
  },[enabled]);
}
