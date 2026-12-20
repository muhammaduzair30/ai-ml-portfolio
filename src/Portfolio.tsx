import { ArrowDown, ArrowUpRight, ArrowUp, Plus, Download } from 'lucide-react'
import { experiences, personalInfo as me, projects } from './data/portfolioData'
import {useState,useEffect,lazy,Suspense} from 'react'
import {Sun,Moon} from 'lucide-react'
import {About,Lab,Architecture} from './Studio'
import {Contact,Connect} from './Contact'
const Assistant=lazy(()=>import('./Assistant'))

// Sweep a circular mesh along a trefoil and draw its faces back to front.
function knot() {
  const {sin, cos, PI, hypot} = Math
  const rings = Array.from({length: 168}, (_, i) => {
    const t = i * PI / 84
    const x = 63*(sin(t)+2*sin(2*t))
    const y = 63*(cos(t)-2*cos(2*t))
    const z = -75*sin(3*t)
    const a = 63*(cos(t)+4*cos(2*t))
    const b = 63*(-sin(t)+4*sin(2*t))
    const c = -225*cos(3*t)
    const r = hypot(a,b), length = hypot(r,c)
    return Array.from({length: 32}, (_, j) => {
      const u = 53*cos(j*PI/16), v = 53*sin(j*PI/16)/length
      return [x + (b*u+a*c*v)/r, y + (-a*u+b*c*v)/r, z-r*v]
    })
  })
  return rings.flatMap((ring,i) => ring.map((p,j) => {
    const next = rings[(i+1)%rings.length], k = (j+1)%ring.length
    const face = [p,ring[k],next[k],next[j]]
    return {depth: face.reduce((sum,q)=>sum+q[2],0),
      points: face.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')}
  })).sort((a,b)=>a.depth-b.depth).map(({points},i)=><polygon key={i} points={points}/>)
}
const mesh = knot()
const work = [
  ['central-ai-wrapper','Shared AI platform','I built a common API for five VeevoTech applications to retrieve documents, remember conversations and handle live calls.','Callers can interrupt the voice assistant mid-sentence. I connected Asterisk to the OpenAI Realtime API through Node.js, cutting turn time from 7.5–9.5 seconds to under 2 seconds.'],
  ['enterprise-cctv-vision','VT Vision','As the sole engineer on this pre-launch platform, I built a system that flags events across camera feeds when someone crosses a virtual line or enters a restricted area.','D-FINE-N locates people in each frame. ByteTrack links detections over time, so the system can check each trajectory against an operator’s boundaries.'],
  ['docmind-ai','DocMind','I combined keyword and semantic search so readers can find passages in PDFs by exact terms or by meaning.','The pipeline parses documents and indexes embeddings in PostgreSQL with pgvector. Gemini Flash uses the retrieved passages to answer questions.'],
  ['aiaa-agent','Résumé matching agent','I built a tool that compares résumés with job descriptions to help recruiters shortlist applicants.','Semantic matching lets the tool compare related skills even when applicants use different wording from the job description.']
]

export default function Portfolio(){
  const [dark,setDark]=useState(()=>localStorage.getItem('theme')==='night')
  const [all,setAll]=useState(false)
  useEffect(()=>{
    document.documentElement.dataset.theme=dark?'night':'day'
    localStorage.setItem('theme',dark?'night':'day')
  },[dark])
  useEffect(()=>{
    function visit(){
      const id=location.hash.slice(1)
      if(!projects.some(p=>p.id===id)) return
      setAll(true)
      requestAnimationFrame(()=>{
        const target=document.getElementById(id)
        if(target instanceof HTMLDetailsElement){
          target.open=true
          target.scrollIntoView()
        }
      })
    }
    visit()
    window.addEventListener('hashchange',visit)
    return ()=>window.removeEventListener('hashchange',visit)
  },[])
  return <div id="top">
    <header><a className="brand" href="#top">MU<span>.</span></a>
      <nav><a href="#work">Work</a><a href="#lab">Lab</a><a href="#about">About</a><a href="#experience">Experience</a><a href="#contact">Contact <ArrowUpRight/></a>
      <button aria-label="Dark mode" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button></nav>
    </header>
    <main>
      <section className="hero">
        <div className="intro">
          <small><i/>{me.role}</small>
          <h1>Muhammad<br/>Uzair<span>.</span></h1>
          <p>I build voice assistants, document search tools and real-time computer vision systems at VeevoTech in Peshawar, Pakistan.</p>
          <div className="actions"><a className="button" href="#work">View work <ArrowDown/></a><a href={me.cvUrl} download>Download CV <Download/></a></div>
        </div>
        <figure aria-hidden="true" onPointerMove={e=>{
          const box=e.currentTarget.getBoundingClientRect()
          const x=(e.clientX-box.left)/box.width-.5, y=(e.clientY-box.top)/box.height-.5
          e.currentTarget.style.setProperty('--rotation','rotateX('+(-y*42)+'deg) rotateY('+x*42+'deg) rotate('+x*26+'deg)')
        }} onPointerLeave={e=>e.currentTarget.style.removeProperty('--rotation')}>
          <svg viewBox="-270 -245 540 510"><g transform="rotate(18)" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.1" strokeLinejoin="round">{mesh}</g></svg>
          <figcaption>Fig. 01 &nbsp; / &nbsp; Trefoil knot</figcaption>
        </figure>
      </section>
      <section id="work"><h2>{all?'All projects':'Selected work'}<span>.</span></h2>
        {projects.slice(0,all?projects.length:4).map((project,i)=>{
          const {id}=project
          const [,title,summary,detail]=work.find(w=>w[0]===id)??[id,project.title,project.description,project.longDescription]
          return <details key={id} id={id}><summary><small>0{i+1}</small><h3>{title}</h3><p>{summary}</p><Plus/></summary>
            <article><div className="split"><div><small>Approach</small><p>{detail}</p></div>
            <div><small>Implementation</small><ul>{project.architectureHighlights.map(h=><li key={h}>{h}</li>)}</ul></div></div>
            {i<3&&<Architecture index={i}/>}
            <small>{project.technologies.join(' · ')}</small>
            {project.githubUrl && project.githubUrl!==me.github && <a href={project.githubUrl}>View on GitHub <ArrowUpRight/></a>}
            {project.liveUrl && <a href={project.liveUrl}>Launch demo <ArrowUpRight/></a>}</article>
          </details>
        })}
        <button className="more" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Show featured only':'View all nine projects'} {all?<ArrowUp/>:<ArrowDown/>}</button>
      </section>
      <Lab/>
      <About/>
      <section id="experience"><h2>Experience<span>.</span></h2>
        {experiences.map(job=><details key={job.id}><summary className="row"><small>{job.period}</small><h3>{job.company}</h3><p>{job.role}</p><Plus/></summary>
        <div className="achievements"><p>{job.description}</p>{job.products.map(product=><div key={product.name}><h4>{product.name}</h4><ul>{product.points.map(point=><li key={point}>{point}</li>)}</ul></div>)}</div></details>)}
        <div className="row"><small>2021 – 2025</small><h3>CECOS University</h3><p>BS Computer Science, with distinction</p></div>
      </section>
      <section id="contact"><h2>Get in touch<span>.</span></h2><p>Open to remote roles and international relocation.</p>
        <Connect/>
        <Contact footer/>
      </section>
    </main>
    <footer><a href={me.github}>GitHub <ArrowUpRight/></a><a href={me.linkedin}>LinkedIn <ArrowUpRight/></a><a href="#top">Back to top <ArrowUp/></a></footer>
    <Suspense><Assistant/></Suspense>
  </div>
}

