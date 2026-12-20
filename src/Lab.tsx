import {useEffect,useState} from 'react'
import {ArrowUpRight,Pause,Play,RotateCcw} from 'lucide-react'
import './lab.css'

const range=(n:number)=>Array.from({length:n},(_,i)=>i)
function useTimeline(){
  const [frame,seek]=useState(0)
  const [playing,play]=useState(false)
  useEffect(()=>{
    if(!playing)return
    const timer=setInterval(()=>seek(t=>Math.min(t+1,160)),50)
    return ()=>clearInterval(timer)
  },[playing])
  useEffect(()=>{if(frame===160)play(false)},[frame])
  function controls(){
    return <div className="transport">
      <button aria-label={playing?'Pause':'Play'} onClick={()=>{if(frame===160)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}</button>
      <button aria-label="Reset" onClick={()=>{play(false);seek(0)}}><RotateCcw/></button>
      <input type="range" min={0} max={160} value={frame} aria-label="Simulation time" onChange={e=>{play(false);seek(+e.target.value)}}/>
      <output>{(frame/20).toFixed(2)}s</output>
    </div>
  }
  return {frame,controls,play}
}

const colors=['#ff865c','#93e8d0','#b7bcff']
const paths=[
  (t:number)=>[56+3.3*t,218-28*Math.sin(t/46)],
  (t:number)=>[574-2.6*t,110+12*Math.sin(t/23)],
  (t:number)=>[140+.91*t,134+112*t/160]
]
export function Tracker(){
  const {frame,controls}=useTimeline()
  const [gate,setGate]=useState(320)
  const [rule,setRule]=useState('entry')
  const [seconds,setSeconds]=useState(2)
  const line=rule==='line'
  const tracks=paths.map((path,i)=>{
    const [x,y]=path(frame)
    const start=path(0)[0]
    // All three paths move monotonically across the zone, so each has one visit.
    const visit=range(frame+1).filter(t=>{
      const [px,py]=path(t)
      return px>=210&&px<=430&&py>=80&&py<=260
    })
    const dwell=Math.max(0,visit.length-1)/20
    const crossed=line ? (start<gate?x>=gate:x<=gate)
      : rule==='entry' ? visit.length>0 : dwell>=seconds
    const status=line ? (crossed?'Crossed':'No crossing') : crossed ?
      (rule==='entry'?'Entry alert':'Dwell alert') : visit.length ? dwell.toFixed(2)+' s' : 'Outside'
    const trail=range(Math.min(41,frame+1)).map(n=>path(frame-n).join(',')).join(' ')
    return {x,y,crossed,status,trail,color:colors[i],direction:x>=start?'→':'←'}
  })
  return <div className="tracker">
    <select aria-label="Security rule" value={rule} onChange={e=>setRule(e.target.value)}>
      <option value="entry">Restricted zone · entry</option>
      <option value="dwell">Loitering · time in zone</option>
      <option value="line">Tripwire · either direction</option>
    </select>
    <svg viewBox="0 0 640 290" role="img" aria-label="Three simulated tracks evaluated against the selected security rule">
      <rect width="640" height="290" rx="12" fill="#162f30"/>
      <g stroke="#ffffff16">{range(21).map(i=><path key={i} d={'M'+32*i+' 0v290 M0 '+32*i+'h640'}/>)}</g>
      <path d="M0 148H640" stroke="#ffffff39" strokeDasharray="24 16" strokeWidth="3"/>
      {line?<><rect x={gate} width={640-gate} height="290" fill="#ff88550d"/>
      <path d={'M'+gate+' 0v290'} stroke="#ffd192" strokeDasharray="7 6" strokeWidth="2"/></>:<rect x="210" y="80" width="220" height="180" fill="#ff885522" stroke="#ffd192" strokeWidth="2" strokeDasharray="7 6"/>}
      {tracks.map(({x,y,trail,color,crossed},i)=><g key={i} fill={color}>
        <polyline points={trail} fill="none" stroke={color} opacity=".7" strokeWidth="3"/>
        <g transform={'translate('+x+' '+y+')'}>
          <ellipse rx="20" ry="5" opacity=".27"/>
          <circle cy="-52" r="8"/>
          <path d="M-12 -23v-10q0-10 12-10t12 10v10H7L5 0H-5L-7-23Z"/>
          <rect x="-20" y="-65" width="40" height="70" fill="none" stroke={color} strokeWidth={crossed?3:1}/>
          <text x="-20" y="-71" fontSize="15" fontFamily="monospace">ID 0{i+1}</text>
        </g>
      </g>)}
    </svg>
    {controls()}
    {line&&<label>Tripwire position <input aria-label="Tripwire position" type="range" min="190" max="460" value={gate} onChange={e=>setGate(+e.target.value)}/></label>}
    {rule==='dwell'&&<label>Alert after {seconds} s<input aria-label="Dwell threshold" type="range" min="1" max="4" step="0.5" value={seconds} onChange={e=>setSeconds(+e.target.value)}/></label>}
    <div className="readings">{tracks.map((t,i)=><div key={i}><small style={{color:t.color}}>ID 0{i+1} {t.direction}</small>{t.status}</div>)}</div>
  </div>
}

function Voice(){
  const {frame,controls,play}=useTimeline()
  const [at,setAt]=useState(72)
  const [delay,setDelay]=useState(4)
  const end=Math.min(140,at+delay)
  return <div>
    <div className="waves">
      {['Caller','Assistant'].map((name,i)=><div key={name}><small>{name}</small>
        <svg viewBox="0 0 640 76" width="100%">
          {range(160).map(t=>{
            const active=i?t>28&&t<end:t<21||(t>=at&&t<at+32)
            const h=active?6+26*Math.abs(Math.sin(t*5)*Math.cos(t*.22)):1
            return <path key={t} d={'M'+t*4+' '+(38-h)+'v'+h*2} stroke={i?colors[0]:colors[1]} strokeWidth="2.7" opacity={t<=frame?1:.4}/>
          })}
        </svg></div>)}
      <div className="overlap" style={{left:at/1.6+'%',width:(end-at)/1.6+'%'}}/>
      <div className="cursor" style={{left:frame/1.6+'%'}}/>
    </div>
    {controls()}
    <button className="interrupt" onClick={()=>{setAt(frame);play(true)}} disabled={frame<30||frame>115}>Interrupt now</button>
    <p>Play and interrupt between 1.5 and 5.75 seconds, or set the timing below.</p>
    <label>Caller interrupts at {(at/20).toFixed(2)}s<input type="range" min="30" max="115" value={at} onChange={e=>setAt(+e.target.value)}/></label>
    <label>Stop delay · {delay*50} ms<input type="range" min="1" max="24" value={delay} onChange={e=>setDelay(+e.target.value)}/></label>
    <p>Both speak for {Math.min(32,end-at)*50} ms. Playback stops at {(end/20).toFixed(2)}s.</p>
  </div>
}

const passages=[
  ['A','Fault E17 indicates a blocked inlet filter.','water flow blockage'],
  ['B','If the pump runs dry, check the water supply.','water pump dry'],
  ['C','Disconnect power before cleaning the inlet screen.','maintenance safety filter'],
  ['D','The battery indicator flashes while charging.','battery electricity charge']
]
const groups=['blocked clogged blockage stuck','filter screen mesh','water liquid fluid','flow stream pressure','charge charging recharge','electricity power','maintenance cleaning clean','fault error code']
const words=(s:string)=>[...new Set(s.toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>w.length>2&&!['the','and','for','how','what'].includes(w)))]
const vector=(s:string)=>words(s).map(w=>groups.find(g=>g.split(' ').includes(w))||w)
function Search(){
  const [query,setQuery]=useState('clogged screen E17')
  const [weight,setWeight]=useState(50)
  const rows=passages.map(([id,text,tags])=>{
    const exact=words(query).filter(w=>words(text).includes(w))
    const related=vector(query).filter(w=>vector(text+' '+tags).includes(w))
    return {id,text,exact:exact.length,related:related.length}
  })
  const ranked=rows.map(row=>{
    function contribution(key:'exact'|'related'){
      const rank=1+rows.filter(r=>r[key]>row[key]).length
      return row[key]?1/(1+rank):0
    }
    const a=contribution('exact')*(100-weight),b=contribution('related')*weight
    return {...row,a,b,score:a+b}
  }).sort((a,b)=>b.score-a.score)
  const best=ranked[0]
  return <div>
    <input type="search" aria-label="Search sample manual" value={query} maxLength={120} onChange={e=>setQuery(e.target.value)}/>
    <label>Concept weight · {weight}%<input type="range" value={weight} onChange={e=>setWeight(+e.target.value)}/></label>
    <small>Orange · exact terms &nbsp; / &nbsp; Mint · concepts</small>
    {ranked.map(r=><div key={r.id} className="passage"><strong>{r.id}</strong> {r.text}
      <div><span style={{width:r.a*2+'%'}}/><span style={{width:r.b*2+'%'}}/></div></div>)}
    <p aria-live="polite">{best.score?'Context sent to the next stage → passage '+best.id+' · '+best.exact+' exact matches, '+best.related+' related terms.':'No evidence found. Try “recharge” or “E17”.'}</p>
  </div>
}

const tasks=[
  ['Check a repair','Look up ticket','Ticket R42 · ready for pickup'],
  ['Change a booking','Check calendar','Tuesday · 14:00 available'],
  ['Find a policy','Search handbook','Returns accepted within 14 days']
]
function Agent(){
  const [task,choose]=useState(1)
  const [stage,setStage]=useState(0)
  const [offline,fail]=useState(false)
  const [cancelled,cancel]=useState(false)
  const approval=task===1
  const steps=['Read request',tasks[task][1],'Check result',...(approval?['Ask for permission']:[]),cancelled?'Cancelled':'Respond']
  const blocked=offline&&stage===1
  const done=stage===steps.length-1
  const message=blocked?'Tool unavailable. No action taken.':cancelled?'The original booking is unchanged.':done&&approval?'Simulation complete. Booking moved to Tuesday at 14:00.':stage===0?tasks[task][0]:stage===1?'Selected tool · '+tasks[task][1]:stage===3&&approval?'Confirm the change to Tuesday at 14:00?':tasks[task][2]
  function reset(){setStage(0);cancel(false);fail(false)}
  return <div>
    <select aria-label="Sample request" value={task} onChange={e=>{choose(+e.target.value);reset()}}>{tasks.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select>
    <ol>{steps.map((s,i)=><li key={i} className={i===stage?'current':i<stage?'passed':''}>{s}</li>)}</ol>
    <p aria-live="polite">{message}</p>
    <div className="agentControls">
      <button onClick={()=>{if(done)reset();else if(blocked)fail(false);else setStage(stage+1)}}>{done?'Restart':blocked?'Restore tool':stage===3&&approval?'Approve':'Next step'}</button>
      {stage<2&&!blocked&&<button onClick={()=>fail(true)} disabled={offline}>{offline?'Failure armed':'Simulate outage'}</button>}
      {stage===3&&approval&&<button onClick={()=>{cancel(true);setStage(stage+1)}}>Decline</button>}
    </div>
  </div>
}

const demos=[
  ['Security','What triggers an alert?','Press play, then switch rules to compare the same tracks. Entry triggers an immediate alert. Loitering depends on time inside the zone. A tripwire checks for a crossing. Alerts remain visible until reset.','enterprise-cctv-vision','VT Vision',Tracker],
  ['Retrieval','Which passage should the model read?','Search a fictional repair manual. A small synonym list stands in for embeddings. Weighted reciprocal ranks combine literal and related matches. Move the slider to see which passage wins before an answer is written.','docmind-ai','DocMind',Search],
  ['Voice','What happens when you interrupt?','The orange band marks overlapping speech. Experiment with the delay between hearing the caller and stopping playback. These illustrative waveforms use no microphone or recorded calls.','central-ai-wrapper','Central AI Platform',Voice],
  ['Agents','When should an agent stop?','Walk through a tool call. A lookup can return an answer immediately, but changing a booking needs approval. Try a service outage and watch where the workflow pauses.','central-ai-wrapper','Central AI Platform',Agent]
] as const

export function Lab(){
  const [active,setActive]=useState(0)
  useEffect(()=>{
    function visit(){
      const i=demos.findIndex(([name])=>location.hash==='#lab-'+(name==='Security'?'tracking':name.toLowerCase()))
      if(i>=0){setActive(i);document.getElementById('lab')?.scrollIntoView()}
    }
    visit()
    window.addEventListener('hashchange',visit)
    return ()=>window.removeEventListener('hashchange',visit)
  },[])
  const [,title,description,id,project,Demo]=demos[active]
  return <section id="lab"><h2>Engineering lab<span>.</span></h2>
    <div className="consoleLab">
      <div className="modes">{demos.map(([name],i)=><button key={name} aria-pressed={i===active} onClick={()=>{setActive(i);history.replaceState(null,'','#lab-'+(name==='Security'?'tracking':name.toLowerCase()))}}>{name}</button>)}</div>
      <div className="experiment"><div><small>0{active+1} / Interactive simulation</small><h3>{title}</h3><p>{description}</p><a href={'#'+id}>Explore {project}<ArrowUpRight/></a></div>
      <div className="instrument"><Demo/></div></div>
    </div>
  </section>
}
