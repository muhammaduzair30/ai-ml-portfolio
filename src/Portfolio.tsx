import { ArrowDown, ArrowUpRight, ArrowUp, Plus, Download } from 'lucide-react'
import { experiences, personalInfo as me, projects } from './data/portfolioData'
import {useState,useEffect,lazy,Suspense} from 'react'
import {Sun,Moon} from 'lucide-react'
import {Lab} from './Lab'
import {About,Expertise,Architecture} from './Studio'
import {Contact,Connect} from './Contact'
import {ProjectArt} from './ProjectArt'
import './showcase.css'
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
  ["central-ai-wrapper","Central AI Platform (AI Wrapper)","I designed and maintain VeevoTech’s platform for building AI workers. Developers can configure their own workers in the admin panel and connect them to their apps through our Node.js SDK.","For some applications, I set up the worker myself. I choose the model, write its instructions, connect its knowledge base and register the tools it needs to perform tasks like submitting a form in chat. Live examples include the ChargeX WhatsApp assistant and the assistant on veevotech.com."],
  ['docmind-ai','DocMind AI','I built a document Q&A app that lets people search PDFs in their own words. It combines keyword and similarity search so a precise part number and a loosely phrased question can both lead to the right passage.','I split documents along paragraph and sentence boundaries to keep related ideas together. A background worker generates embeddings after upload. Each search stays within the user’s organisation, and I log model version, latency and token use for each call.'],
  ['aiaa-agent','AI Job Application Agent','I built an agent that compares a CV with a job posting, distinguishes missing requirements from optional skills and drafts a tailored CV and cover letter.','Applicants can start with a job URL. Pinecone scores how closely the CV matches the role, then Gemini evaluates the requirements. I cache embeddings by content hash so repeat submissions avoid unnecessary API calls.']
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
      if(!work.some(row=>row[0]===id))setAll(true)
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
      <nav><a href="#work">Work</a><a href="#experience">Experience</a><a href="#lab">Lab</a><a href="#about">About</a><a href="#contact">Contact <ArrowUpRight/></a>
      <button aria-label="Dark mode" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button></nav>
    </header>
    <main>
      <section className="hero">
        <div className="intro">
          <small><i/>{me.role}</small>
          <h1>Muhammad<br/>Uzair<span>.</span></h1>
          <p>I build AI systems that handle live calls, search documents and interpret video. I work on the AI platform at <strong>VeevoTech</strong> in Peshawar, Pakistan.</p>
          <a className="available" href="#hiring">Open to remote roles and international relocation</a>
          <div className="actions"><a className="button" href="#work">View work <ArrowDown/></a><a href={me.cvUrl} download>Download CV <Download/></a></div>
        </div>
        <figure onPointerMove={e=>{
          if(e.pointerType!=='mouse'||e.buttons)return
          const box=e.currentTarget.getBoundingClientRect()
          const x=(e.clientX-box.left)/box.width-.5, y=(e.clientY-box.top)/box.height-.5
          e.currentTarget.style.setProperty('--rotation','rotateX('+(-y*12)+'deg) rotateY('+x*12+'deg)')
        }} onPointerLeave={e=>e.currentTarget.style.removeProperty('--rotation')}>
          <svg aria-hidden="true" viewBox="-270 -245 540 510"><circle r="196" cy="10" fill="var(--accent)"/><g transform="rotate(18)" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.1" strokeLinejoin="round">{mesh}</g></svg>
          <figcaption><a href="#lab-tracking">Try the security demo <ArrowUpRight/></a></figcaption>
        </figure>
      </section>
      <div className="results">
        <a href="#central-ai-wrapper"><strong>&lt;2 s</strong>Voice response time, down from 7.5–9.5 s<ArrowUpRight/></a>
        <a href="#central-ai-wrapper"><strong>75–85%</strong>Fewer prompt tokens in retrieval tests<ArrowUpRight/></a>
        <a href="#enterprise-cctv-vision"><strong>50–80%</strong>Lower idle CPU load in VT Vision<ArrowUpRight/></a>
      </div>
      <section id="work"><h2>{all?'All projects':'Selected work'}<span>.</span></h2>
        {projects.slice(0,all?projects.length:4).map((project,i)=>{
          const {id}=project
          const [,title,summary,detail]=work.find(w=>w[0]===id)??[id,project.title,project.description,project.longDescription]
          return <details key={id} id={id}><summary className={i<4?'feature':''}>
            {i<4?<><ProjectArt index={i}/><div><small>0{i+1} &nbsp; / &nbsp; {['AI workers & orchestration','Computer vision','Document search','Applied NLP'][i]}</small>
              <h3>{title}</h3><p>{summary}</p>
              <b>{['Node.js · Cloudflare Vectorize · RabbitMQ','Python · ByteTrack · WebRTC','FastAPI · pgvector · Gemini','Pinecone · Gemini · Flutter'][i]}</b></div></>:<><small>0{i+1}</small><h3>{title}</h3><p>{summary}</p></>}
            <Plus/></summary>
            <article><div className="split"><div><small>Approach</small><p>{detail}</p></div>
            <div><small>Implementation</small><ul>{project.architectureHighlights.map(h=><li key={h}>{h}</li>)}</ul></div></div>
            {i<3&&<div className="caseEvidence">
              {i===0?<><div><small>Voice turn time · seconds</small><label>Batch prototype · 7.5–9.5 s</label><div className="measure"/><label>Streaming · under 2 s</label><div className="measure fast"/></div><div><p>I connected Asterisk to the OpenAI Realtime API through a Node.js media server. Streaming lets callers interrupt the assistant mid-sentence.</p><a href="#lab-agents">Step through an agent request ↗</a><a href="#lab-voice">Try interrupting a call ↗</a></div></>:
              i===1?<><p>Motion gating lowered idle CPU load by 50–80%. I kept live video at 15–25 FPS while running detection at 1–3 FPS.</p><a href="#lab-tracking">Simulate security rules ↗</a></>:
              <><p>Exact search can find a part number. Similarity search can find the same issue described in different words. Reciprocal rank fusion combines both lists.</p><a href="#lab-retrieval">Search a sample manual ↗</a></>}
            </div>}
            {i<3&&<Architecture index={i}/>}
            <small>{project.technologies.join(' · ')}</small>
            {project.githubUrl && project.githubUrl!==me.github && <a href={project.githubUrl}>View on GitHub <ArrowUpRight/></a>}
            {project.liveUrl && <a href={project.liveUrl}>Launch demo <ArrowUpRight/></a>}</article>
          </details>
        })}
        <button className="more" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Show featured only':'View all nine projects'} {all?<ArrowUp/>:<ArrowDown/>}</button>
      </section>
      <section id="experience"><h2>Experience<span>.</span></h2>
        {experiences.map(job=><details key={job.id}><summary className="row"><small>{job.period}</small><h3>{job.company}</h3><p>{job.role}</p><Plus/></summary>
        <div className="achievements"><p>{job.description}</p>{job.products.map(product=><div key={product.name}><h4>{product.name}</h4><ul>{product.points.map(point=><li key={point}>{point}</li>)}</ul></div>)}</div></details>)}
        <div className="row"><small>2021 – 2025</small><h3>CECOS University</h3><p>BS Computer Science, with distinction</p></div>
      </section>
      <Expertise/>
      <Lab/>
      <About/>
      <section id="hiring" className="split">
        <div><small>For recruiters</small><h2>Working with me<span>.</span></h2><p>Based in Peshawar, Pakistan. Open to remote roles and international relocation.</p>
        <div className="actions"><a className="button" href={me.cvUrl} download>Download CV <Download/></a><a href="#contact">Get in touch <ArrowUpRight/></a></div></div>
        <dl><dt>Current role</dt><dd>{me.role} at VeevoTech</dd>
        <dt>Focus</dt><dd>Language models, computer vision and AI infrastructure</dd>
        <dt>Education</dt><dd>BS Computer Science, CECOS University · Distinction · 3.74/4.00</dd></dl>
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

