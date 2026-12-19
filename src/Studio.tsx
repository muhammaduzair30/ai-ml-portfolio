import { useState } from 'react'
import { ArrowRight, Plus } from 'lucide-react'
import { projects, skillCategories, systemBlueprints } from './data/portfolioData'

const tokens = (s:string) => new Set(s.toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>w.length>2 && !'what how the and his uzair does for are with can show about has'.split(' ').includes(w)))
const documents = projects.map(p=>tokens([p.title,p.longDescription,p.description,...p.technologies,...p.architectureHighlights].join(' ')))

export function rank(query:string) {
  const terms = [...tokens(query)]
  return projects.map((p,i)=>{
    const matches = terms.filter(t=>documents[i].has(t))
    const score = matches.reduce((sum,t)=>sum+Math.log(10/(1+documents.filter(d=>d.has(t)).length)),0)
    return {p,matches,score}
  }).filter(r=>r.matches.length).sort((a,b)=>b.score-a.score)
}

export function Architecture({index}:{index:number}) {
  const [step,setStep]=useState(0)
  const {diagram}=systemBlueprints[index]
  const node=diagram[step]
  return <div className="flow">
    <small>System architecture · Select a stage</small>
    <div className="steps">{diagram.map((n,i)=><button key={n.id} aria-pressed={i===step} onClick={()=>setStep(i)}>
      <small>0{i+1} {i<diagram.length-1 && <ArrowRight size={14}/>}</small>{n.name}
    </button>)}</div>
    <p aria-live="polite"><strong>{node.tech}</strong> — {node.description}</p>
  </div>
}

function Crossing(){
  const [position,setPosition]=useState(36)
  const y=(x:number)=>70+32*Math.sin(x/15)
  const points=Array.from({length:position+1},(_,i)=>[i*3,y(i)].join(',')).join(' ')
  return <div>
    <svg viewBox="0 0 300 140" width="100%" aria-label="A tracked point crosses a boundary halfway along its path">
      {Array.from({length:15},(_,i)=><path key={i} d={'M'+i*20+' 0v140 M0 '+i*20+'h300'} stroke="currentColor" opacity=".1"/>)}
      <path d="M150 0v140" stroke="var(--accent)" strokeDasharray="4 3"/>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2"/>
      <circle cx={position*3} cy={y(position)} r="5" fill="var(--accent)"/>
    </svg>
    <input type="range" min="0" max="100" value={position} aria-label="Track position" onChange={e=>setPosition(+e.target.value)}/>
    <small>Frame {position} / 100 · {position>=50?'Crossing recorded at frame 50':'No crossing yet'}</small>
  </div>
}

export function Lab(){
  const [vision,setVision]=useState(false)
  const [q,setQ]=useState('real time tracking')
  const results=rank(q)
  return <section id="lab"><h2>Engineering lab<span>.</span></h2>
    <div className="split">
      <div><div className="tabs">{['Search ranking','Tripwire detection'].map((label,i)=><button key={label} aria-pressed={vision===!!i} onClick={()=>setVision(!!i)}>{label}</button>)}</div>
      <h3>{vision?'When does a track cross the line?':'Which project fits a query?'}</h3>
      <p>{vision?'Scrub through a simulated track. The detector compares the point’s position with the orange boundary, recording the first frame on the other side. This isolates the event logic that follows object tracking.':'Try “Flutter”, “voice” or “YOLOv8”. This local search ranks the nine projects by matching words. Rarer words carry more weight. Each result shows which terms matched.'}</p></div>
      <div className="bench">{vision?<Crossing/>:<>
        <input type="search" aria-label="Search project text" placeholder="Enter keywords" value={q} onChange={e=>setQ(e.target.value)}/>
        {results.slice(0,3).map(({p,matches})=><a key={p.id} href={'#'+p.id}>{p.title}<small>{matches.join(' · ')}</small></a>)}
        {!results.length && <p>Try a technology or a topic like video.</p>}
      </>}</div>
    </div>
  </section>
}

const icons=['huggingface','opencv','tensorflow','fastapi','flutter','python']
export function About(){
  return <section id="about" className="split">
    <div><h2>About me<span>.</span></h2>
      <p>I started with mobile and desktop apps. Today I work on the models and services behind them, and I still like to follow a feature all the way to the person using it.</p>
      <p>On a voice call, that means asking what happens when a caller interrupts. On a camera feed, it means figuring out whether a person crossed a boundary or simply stood near it. Those details guide how I build and test systems.</p>
    </div>
    <div id="skills"><small>Technical skills</small>{skillCategories.map((group,i)=><details key={group.category}>
      <summary><img width="25" height="25" src={'/skills_icons/'+icons[i]+'.svg'} alt=""/>{group.category}<Plus size={18}/></summary>
      <p>{group.skills.map(s=>s.name).join(' · ')}</p>
    </details>)}</div>
  </section>
}
