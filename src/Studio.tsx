import { useState } from 'react'
import { ArrowRight, Plus } from 'lucide-react'
import { skillCategories, systemBlueprints } from './data/portfolioData'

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

const icons=['huggingface','opencv','tensorflow','fastapi','flutter','python']
export function Expertise(){
  return <section className="split expertise">
    <div><h2>Technical expertise<span>.</span></h2><p>I work across the stack, from Python inference services and Node.js APIs to Flutter apps. Select a discipline to see the tools and methods I use.</p></div>
    <div id="skills"><small>Technical skills</small>{skillCategories.map((group,i)=><details key={group.category}>
      <summary><img width="25" height="25" src={'/skills_icons/'+icons[i]+'.svg'} alt=""/>{group.category}<Plus size={18}/></summary>
      <p>{group.skills.map(s=>s.name).join(' · ')}</p>
    </details>)}</div>
  </section>
}
export function About(){
  return <section id="about">
    <div><h2>About me<span>.</span></h2>
      <p>I started with mobile and desktop apps. Today I work on the models and services behind them, and I still like to follow a feature all the way to the person using it.</p>
      <p>On a voice call, that means asking what happens when a caller interrupts. On a camera feed, it means figuring out whether a person crossed a boundary or simply stood near it. Those details guide how I build and test systems.</p>
    </div>
  </section>
}
