'use client';
import {useEffect,useRef} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import styles from './hero-peel.module.css';

/*
 * The home page graphic: a dated website peels away, in the direction of the
 * brand arrow, to reveal the refreshed site underneath.
 *
 * Everything is drawn in "page units": the site is W x H, and the canvas adds
 * a margin so the curl and the flowers can spill past the browser window.
 */
const W=1000,H=760;
const PAD={left:130,top:330,right:130,bottom:150};
const VIEW_W=W+PAD.left+PAD.right,VIEW_H=H+PAD.top+PAD.bottom;

const ANGLE=26*Math.PI/180;
// `u` is the direction of the peel (up and to the right); `v` runs along the fold.
const U={x:Math.cos(ANGLE),y:-Math.sin(ANGLE)};
const V={x:Math.sin(ANGLE),y:Math.cos(ANGLE)};

const MIN=0,REST=680,MAX=960;
const STRIPS=48;
const LAST_ANGLE=Math.PI*1.5;

type Point=[number,number];
type Art={fresh:HTMLImageElement;old:HTMLImageElement;bloom:HTMLImageElement};

// Colour of the lime underside as it turns through the light.
const LIME:[number,[number,number,number]][]=[[.5,[70,122,48]],[.66,[139,205,92]],[.84,[184,245,138]],[.96,[236,255,216]],[1.08,[190,247,146]],[1.28,[132,196,86]],[1.5,[62,110,44]]];
function lime(turn:number){
  for(let i=1;i<LIME.length;i++){
    const [end,to]=LIME[i],[start,from]=LIME[i-1];
    if(turn<=end){const t=Math.max(0,(turn-start)/(end-start));return `rgb(${from.map((c,k)=>Math.round(c+(to[k]-c)*t)).join(',')})`;}
  }
  return 'rgb(62,110,44)';
}

// Where a fold line (distance q along u from the bottom-left corner) crosses the page.
function span(q:number):Point|null{
  const sin=Math.sin(ANGLE),cos=Math.cos(ANGLE);
  const lo=Math.max(-q*cos/sin,(q*sin/cos)-H/cos);
  const hi=Math.min((W-q*cos)/sin,q*sin/cos);
  return lo<hi?[lo,hi]:null;
}
const at=(q:number,v:number):Point=>[q*U.x+v*V.x,H+q*U.y+v*V.y];

function polygon(ctx:CanvasRenderingContext2D,points:Point[]){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
}

function draw(ctx:CanvasRenderingContext2D,art:Art,peel:number){
  const scale=ctx.canvas.width/VIEW_W;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.setTransform(scale,0,0,scale,PAD.left*scale,PAD.top*scale);

  ctx.drawImage(art.fresh,0,0,W,H);

  // The flowers grow out of the window once the page has cleared them.
  const grow=Math.min(1,Math.max(0,(peel-300)/360));
  if(grow>0){
    const size=1-Math.pow(1-grow,3);
    ctx.save();
    ctx.translate(100,730);
    ctx.rotate((1-size)*-.5);
    ctx.scale(size*.78,size*.78);
    ctx.shadowColor='rgba(60,8,28,.3)';ctx.shadowBlur=14*scale;ctx.shadowOffsetY=6*scale;
    ctx.drawImage(art.bloom,-240,-240,520,420);
    ctx.restore();
  }

  const radius=100*Math.min(1,peel/420);
  // What is left of the old page, still lying flat.
  const far=2000;
  ctx.save();
  polygon(ctx,[at(peel,-far),at(peel,far),at(peel+far,far),at(peel+far,-far)]);
  ctx.clip();
  ctx.drawImage(art.old,0,0,W,H);
  ctx.restore();
  if(peel<2)return;

  // Roll the loose part of the page around a cylinder resting on the fold line.
  const strips:{turn:number;q0:number;q1:number;s0:number;s1:number;quad:Point[]}[]=[];
  for(let i=0;i<STRIPS;i++){
    const a0=i/STRIPS*LAST_ANGLE,a1=(i+1)/STRIPS*LAST_ANGLE;
    const q0=peel-radius*a0,q1=Math.max(0.01,peel-radius*a1);
    if(q0<=0)break;
    const e0=span(q0),e1=span(q1);
    if(!e0||!e1)continue;
    const s0=peel-radius*Math.sin(a0),s1=peel-radius*Math.sin((peel-q1)/radius);
    strips.push({turn:(a0+a1)/2/Math.PI,q0,q1,s0,s1,quad:[at(s0,e0[0]),at(s0,e0[1]),at(s1,e1[1]),at(s1,e1[0])]});
  }
  if(!strips.length)return;

  // One soft shadow for the whole curl, falling on both websites.
  ctx.save();
  ctx.beginPath();ctx.roundRect(0,0,W,H,22);ctx.clip();
  const outline:Point[]=[...strips.map(s=>s.quad[0]),...strips.slice().reverse().map(s=>s.quad[1])];
  for(const [blur,x,y,alpha] of [[70,34,40,.5],[24,6,12,.35]]){
    ctx.shadowColor=`rgba(16,20,18,${alpha})`;ctx.shadowBlur=blur*scale;ctx.shadowOffsetX=x*scale;ctx.shadowOffsetY=y*scale;
    ctx.fillStyle='#456';polygon(ctx,outline);ctx.fill();
  }
  ctx.restore();

  // The printed side, foreshortened as it lifts. Strips overlap slightly to hide seams.
  for(const {turn,q0,q1,s0,s1} of strips){
    if(turn>=.5)break;
    const e0=span(q0),e1=span(q1);
    if(!e0||!e1)continue;
    ctx.save();
    polygon(ctx,[at(s0+1,e0[0]),at(s0+1,e0[1]),at(s1-1,e1[1]),at(s1-1,e1[0])]);ctx.clip();
    const k=(s0-s1)/(q0-q1),shift=s0-k*q0;
    ctx.transform(1+(k-1)*U.x*U.x,(k-1)*U.x*U.y,(k-1)*U.x*U.y,1+(k-1)*U.y*U.y,shift*U.x-(k-1)*U.x*U.y*H,shift*U.y-(k-1)*U.y*U.y*H);
    ctx.drawImage(art.old,0,0,W,H);
    ctx.fillStyle=`rgba(20,28,24,${turn*.7})`;ctx.fillRect(0,0,W,H);
    ctx.restore();
  }

  // The lime underside is one shape with one gradient across the roll.
  const back=strips.filter(s=>s.turn>=.5);
  if(!back.length)return;
  const [x0,y0]=at(peel-radius,0),[x1,y1]=at(peel+radius,0);
  const sheen=ctx.createLinearGradient(x0,y0,x1,y1);
  for(let i=0;i<=40;i++){const turn=.5+i/40;sheen.addColorStop((1-Math.sin(turn*Math.PI))/2,lime(turn));}
  ctx.fillStyle=sheen;
  polygon(ctx,[...back.map(s=>s.quad[0]),back[back.length-1].quad[3],back[back.length-1].quad[2],...back.slice().reverse().map(s=>s.quad[1])]);
  ctx.fill();

  // A fine lit edge gives the page some thickness.
  ctx.strokeStyle='rgba(247,255,238,.85)';ctx.lineWidth=2;ctx.lineJoin='round';
  for(const side of [0,1]){
    ctx.beginPath();
    back.forEach((s,i)=>{const p=s.quad[side],n=s.quad[side?2:3];if(!i)ctx.moveTo(p[0],p[1]);ctx.lineTo(n[0],n[1]);});
    ctx.stroke();
  }
}

function load(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;});}

export function HeroPeel(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const slider=useRef<HTMLInputElement>(null);
  const peel=useRef(MIN);
  const paint=useRef<()=>void>(()=>{});
  const frame=useRef(0);
  const drag=useRef<{x:number;from:number}|null>(null);

  function set(value:number){
    peel.current=Math.min(MAX,Math.max(MIN,value));
    if(slider.current)slider.current.value=String(Math.round(peel.current/MAX*100));
    paint.current();
  }

  useEffect(()=>{
    const element=canvas.current,ctx=element?.getContext('2d');
    if(!element||!ctx)return;
    let active=true,observer:ResizeObserver|undefined;
    Promise.all(['/hero/new.webp','/hero/old.webp','/hero/bloom.webp'].map(load)).then(([fresh,old,bloom])=>{
      if(!active)return;
      const art={fresh,old,bloom};
      paint.current=()=>draw(ctx,art,peel.current);
      const resize=()=>{
        const width=Math.round(element.clientWidth*Math.min(2,window.devicePixelRatio||1));
        if(!width||width===element.width)return;
        element.width=width;element.height=Math.round(width*VIEW_H/VIEW_W);
        paint.current();
      };
      const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(still)peel.current=REST;
      resize();
      set(peel.current);
      element.dataset.ready='true';
      observer=new ResizeObserver(resize);observer.observe(element);
      if(still)return;
      let start=0;
      const step=(now:number)=>{
        start||=now;
        const t=Math.min(1,Math.max(0,(now-start-500)/2100));
        set(REST*(t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2));
        if(t<1)frame.current=requestAnimationFrame(step);
      };
      frame.current=requestAnimationFrame(step);
    }).catch(()=>{/* The still image underneath stays in place. */});
    return()=>{active=false;cancelAnimationFrame(frame.current);observer?.disconnect();};
  },[]);

  function down(event:ReactPointerEvent<HTMLDivElement>){
    if(event.button)return;
    cancelAnimationFrame(frame.current);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current={x:event.clientX,from:peel.current};
  }
  function move(event:ReactPointerEvent<HTMLDivElement>){
    if(!drag.current)return;
    set(drag.current.from+(event.clientX-drag.current.x)*VIEW_W/(canvas.current?.clientWidth||VIEW_W));
  }
  const up=()=>{drag.current=null;};

  return <figure className={styles.figure}>
    <div className={styles.stage}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.still} src="/hero/old.webp" alt="" width={W} height={H} fetchPriority="high"/>
      <canvas ref={canvas} className={styles.canvas} width={VIEW_W} height={VIEW_H} role="img" aria-label="A dated florist website peeling away to reveal a bright, modern redesign underneath"/>
      <div className={styles.handle} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}/>
      <input ref={slider} className={styles.slider} type="range" min={0} max={100} defaultValue={0} aria-label="Peel back the old website" onChange={event=>{cancelAnimationFrame(frame.current);set(Number(event.target.value)/100*MAX);}}/>
    </div>
    <figcaption className={styles.caption}>Drag the page to peel it back. Illustrative concept, not client work.</figcaption>
  </figure>;
}
