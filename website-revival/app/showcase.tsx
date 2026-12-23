'use client';
import {useEffect,useRef,useState} from 'react';
import type {CSSProperties,MouseEvent,PointerEvent} from 'react';
import styles from './showcase.module.css';

type Site={id:string;name:string;about:string;url:string;address:string;action:string;status:string;glow:string};

const sites:Site[]=[
  {id:'queerly',name:'Queerly Supported',about:'Affirming NDIS support for the LGBTQIA+ community',url:'https://queerly-supported-redesign.vercel.app/',address:'Queerly Supported',action:'View the redesign',status:'Redesign preview',glow:'#8a4f93'},
  {id:'hiah',name:'Help Is At Hand',about:'Free advocacy and support for all Australians',url:'https://helpisathand.org.au/',address:'helpisathand.org.au',action:'Visit the website',status:'Live website',glow:'#0f8580'},
  {id:'app',name:'The Help Is At Hand App',about:'Support and information, designed for your phone',url:'https://app.helpisathand.org.au/',address:'app.helpisathand.org.au',action:'Open the app',status:'Live app, best on a phone',glow:'#3f7fa6'},
  {id:'residences',name:'The Residences Cleaning',about:'Private housekeeping, NDIS and aged care cleaning',url:'https://prestigehomecleaning.com.au/',address:'prestigehomecleaning.com.au',action:'Visit the website',status:'Live website',glow:'#a98a3c'},
  {id:'adventure',name:'Adventure Legal',about:'Legal advice from Sydney, Australia-wide',url:'https://adventure-legal-design-preview.vercel.app/',address:'Adventure Legal',action:'View the redesign',status:'Redesign preview',glow:'#4b7484'},
];
const SWIPE=36;

// Shortest way around the ring from the active site: -2, -1, 0, 1 or 2.
function place(index:number,active:number){
  const steps=(index-active+sites.length)%sites.length;
  return steps>sites.length/2?steps-sites.length:steps;
}

export function Showcase(){
  const [active,setActive]=useState(0);
  const [stopped,setStopped]=useState(false);
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  const [visible,setVisible]=useState(false);
  const root=useRef<HTMLElement>(null);
  const start=useRef<number|null>(null);
  const swiped=useRef(false);
  const site=sites[active];
  const playing=visible&&!stopped&&!hovered&&!focused;

  useEffect(()=>{
    if(!root.current)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.35});
    observer.observe(root.current);
    return()=>observer.disconnect();
  },[]);

  const turn=(by:number)=>setActive(current=>(current+by+sites.length)%sites.length);

  function down(event:PointerEvent){start.current=event.clientX;swiped.current=false;}
  function up(event:PointerEvent){
    if(start.current===null)return;
    const distance=event.clientX-start.current;
    start.current=null;
    if(Math.abs(distance)<SWIPE)return;
    swiped.current=true;
    turn(distance<0?1:-1);
  }
  // The front site opens; a site further round the ring comes to the front first.
  function open(event:MouseEvent,index:number){
    if(swiped.current||index!==active)event.preventDefault();
    if(!swiped.current&&index!==active)setActive(index);
    swiped.current=false;
  }

  return <section ref={root} className={styles.showcase} data-playing={playing} style={{'--glow':site.glow} as CSSProperties} aria-roledescription="carousel" aria-label="Websites by Website Revival"
    onPointerEnter={event=>event.pointerType==='mouse'&&setHovered(true)} onPointerLeave={()=>setHovered(false)}
    onFocus={event=>setFocused(event.target.matches(':focus-visible'))} onBlur={()=>setFocused(false)}>
    <div className={styles.stage} onPointerDown={down} onPointerUp={up} onPointerCancel={()=>{start.current=null;}} onDragStart={event=>event.preventDefault()}>
      {sites.map((item,index)=>{
        const position=place(index,active);
        return <a key={item.id} className={styles.window} data-position={position} href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.name}: ${item.action.toLowerCase()} (opens in a new tab)`} aria-hidden={position!==0} tabIndex={position===0?0:-1} onClick={event=>open(event,index)}>
          <span className={styles.bar} aria-hidden="true"><i/><i/><i/><span>{item.address}</span></span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/showcase/${item.id}-desktop.webp`} alt="" width={1240} height={744} fetchPriority={index===0?'high':'low'}/>
        </a>;
      })}
      <a className={styles.phone} href={site.url} target="_blank" rel="noopener noreferrer" aria-hidden="true" tabIndex={-1} onClick={event=>open(event,active)}>
        {sites.map((item,index)=>
          // eslint-disable-next-line @next/next/no-img-element
          <img key={item.id} data-position={place(index,active)} src={`/showcase/${item.id}-phone.webp`} alt="" width={440} height={940} fetchPriority="low"/>)}
      </a>
    </div>
    <div className={styles.details}>
      <div key={site.id} className={styles.words}>
        <p className={styles.name}>{site.name}</p>
        <p className={styles.about}>{site.about}</p>
        <p className={styles.status}>{site.status}</p>
      </div>
      <a className={styles.visit} href={site.url} target="_blank" rel="noopener noreferrer">{site.action} <span aria-hidden="true">↗</span><span className={styles.hidden}> for {site.name}, opens in a new tab</span></a>
    </div>
    <div className={styles.controls}>
      {sites.map((item,index)=><button key={item.id} type="button" className={styles.dot} aria-label={`Show ${item.name}`} aria-current={index===active} onClick={()=>setActive(index)}>
        <span>{index===active&&<i key={active} onAnimationEnd={()=>turn(1)}/>}</span>
      </button>)}
      <button type="button" className={styles.toggle} onClick={()=>setStopped(!stopped)} aria-label={stopped?'Play the rotation':'Pause the rotation'}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d={stopped?'M4 2.5v11l9-5.500z':'M4 2.500h3v11H4zM9 2.500h3v11H9z'}/></svg>
      </button>
    </div>
  </section>;
}
