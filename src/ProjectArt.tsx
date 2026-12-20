import { BookOpen, Braces, BriefcaseBusiness, Check, MessageSquare, AudioLines, Cpu, UserRound } from 'lucide-react'

const range=(n:number)=>Array.from({length:n},(_,i)=>i)

// Original vector illustrations. No live data or customer screenshots.
function Platform(){
  return <>
    {[MessageSquare,AudioLines,BookOpen,Braces].map((Icon,i)=>{
      const x=i<2?64:336,y=i%2?154:50
      const link=i<2?'M88 '+y+' C134 '+y+' 120 112 156 112':'M244 112 C280 112 266 '+y+' 312 '+y
      return <g key={i}>
        <path d={link} fill="none" stroke="#fda26d" strokeOpacity=".65" strokeWidth="2"/>
        <path className="routePulse" d={link} fill="none" stroke="#ffe4ba" strokeWidth="3" strokeDasharray="6 42" strokeLinecap="round"/>
        <g transform={`translate(${x} ${y})`}>
          <rect x="-24" y="-24" width="48" height="48" rx="13" fill="url(#glass0)" stroke="#ffffff66"/>
          <Icon x="-12" y="-12" size={24} stroke="#fff6eb" strokeWidth={1.6}/>
          <text y="43" textAnchor="middle" fill="#fff6eb" fontSize="13" fontWeight="600">{['Chat','Voice','Knowledge','Tools'][i]}</text>
        </g>
      </g>
    })}
    <g transform="translate(200 112)">
      {[62,70,78].map(r=><circle key={r} r={r} fill="none" stroke="#ffb37855" strokeDasharray={r===70?'2 5':'none'}/>)}
      {range(4).map(i=><g key={i} transform={`rotate(${90*i})`}>{range(9).map(j=><path key={j} d={`M${j*9-36} -43v-10`} stroke="#fbb681" strokeWidth="3"/>)}</g>)}
      <rect x="-46" y="-46" width="92" height="92" rx="17" fill="#3e251d" stroke="#ffb481"/>
      <rect x="-40" y="-40" width="80" height="80" rx="12" fill="url(#accent0)" stroke="#ffdab3"/>
      <Cpu x="-18" y="-28" size={36} stroke="#391909" strokeWidth={1.7}/>
      <text y="28" textAnchor="middle" fontSize="15" fontWeight="750" fill="#2d1409">Worker</text>
    </g>
  </>
}

function Vision(){
  return <>
    <g transform="matrix(1 .35 -1 .35 198 -4)">
      <rect width="340" height="340" fill="#193e40" stroke="#84eed2"/>
      {range(14).map(i=><path key={i} d={`M0 ${i*25}h340 M${i*25} 0v340`} stroke="#a0ffed26"/>)}
      <path d="M0 0H175V80H105V154H0Z M340 340H165V270H255V210H340Z" stroke="#a6ffe570" strokeWidth="3" fill="#102b30"/>
      <rect x="190" y="15" width="135" height="140" fill="#ff833952" stroke="#ffc582" strokeWidth="3" strokeDasharray="9 5"/>
    </g>
    <path d="M23 60L198 -2 374 60V38L198 -24 23 38Z M53 174L144 142V120L53 152Z M258 191L390 145V123L258 169Z" fill="url(#glass1)" stroke="#96e9dc88"/>
    {[[78,140],[289,115],[172,193]].map(([x,y],i)=>{
      const color=i===1?'#ffb462':'#9afae0'
      return <g key={i} transform={`translate(${x} ${y})`} fill={color}>
        <path d="M0 0Q-34 5 -64 30" fill="none" stroke={color} strokeDasharray="3 3"/>
        <ellipse rx="15" ry="5" fillOpacity=".28"/>
        <circle cy="-48" r="6"/>
        <path d="M-9 -20V-33Q-9-41 0-41T9-33V-20H6L4 0H1L0-15L-1 0H-4L-6-20Z"/>
        <rect x="-19" y="-61" width="38" height="66" fillOpacity=".08" stroke={color} strokeOpacity=".6"/>
        <path d="M-19-51v-10h10M9-61h10v10M19-5v10H9M-9 5h-10v-10" stroke={color} strokeWidth="2" fill="none"/>
        <rect x="-19" y="-77" width={i===1?82:38} height="16" rx="2"/>
        <text x="-15" y="-65" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#102b30">{i===1?'ZONE ENTRY':'ID 0'+(i+1)}</text>
      </g>
    })}
  </>
}

function Documents(){
  return <>
    <g transform="translate(182 115) rotate(-7)">
      {[-2,-1,0].map(i=><rect key={i} transform={`translate(${i*21} 0) rotate(${i*4})`} x="-76" y="-88" width="152" height="176" rx="7" fill={['#8492b9','#b7c3dc','#fafbff'][i+2]} stroke="#fff" strokeOpacity=".7"/>)}
      <rect x="-59" y="-72" width="72" height="8" rx="2" fill="#232e54"/>
      <path d="M-59-56H36" stroke="#8795b9" strokeWidth="3"/>
      {[17,24,16,30,37,27,42].map((h,i)=><rect key={i} x={i*17-59} y={-5-h} width="12" height={h} rx="1" fill={i===6?'#ed662d':'#7187c4'}/>)}
      {range(8).map(i=><path key={i} d={`M-59 ${8+i*9}h${i%3===2?64:116}`} stroke="#7985a6" strokeWidth="3"/>)}
    </g>
    <path d="M290 154l45 40" stroke="#101a32" strokeWidth="19" strokeLinecap="round"/>
    <path d="M290 151l45 40" stroke="#98b0df" strokeWidth="10" strokeLinecap="round"/>
    <circle cx="252" cy="119" r="57" fill="#101d3e" stroke="#cbdfff" strokeWidth="2"/>
    <circle cx="252" cy="119" r="49" fill="#eff5ff" stroke="#819bd1" strokeWidth="3"/>
    <g transform="translate(252 119) rotate(-7)">
      <rect x="-43" y="-10" width="86" height="20" rx="3" fill="#ffac68"/>
      {[-2,-1,0,1,2].map(i=><path key={i} d={`M${-36+4*i*i} ${i*16}h${72-8*i*i}`} stroke={i?'#8492b3':'#54290e'} strokeWidth="5" strokeLinecap="round"/>)}
    </g>
  </>
}

function Matching(){
  return <>
    {[-1,0,1].map(i=><path key={i} d={`M124 ${112+i*36}C174 ${112+i*36} 160 112 200 112 S226 ${112+i*36} 276 ${112+i*36}`} fill="none" stroke="#ffbb89" strokeWidth="2"/>)}
    {[UserRound,BriefcaseBusiness].map((Icon,i)=><g key={i} transform={`translate(${i?310:90} 112)`}>
      <rect x="-56" y="-76" width="112" height="152" rx="12" fill="url(#glass3)" stroke="#ffffff88"/>
      <circle cy="-39" r="22" fill={i?'#ffd1ab':'#ece6ff'}/>
      <Icon size={24} x="-12" y="-51" stroke="#322642" strokeWidth={1.8}/>
      <text y="2" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff">{i?'Job posting':'Applicant'}</text>
      {[62,49,56].map((w,j)=><g key={j} transform={`translate(-35 ${20+17*j})`}>
        <circle r="4" fill={j===1?'#ffb680':'#cabbe2'}/>
        <path d={`M12 0h${w}`} stroke={j===1?'#ffb680':'#cabbe2'} strokeWidth="4" strokeLinecap="round"/>
      </g>)}
    </g>)}
    <circle cx="200" cy="112" r="36" stroke="#ffc397" strokeDasharray="2 4" fill="#331e33"/>
    <circle cx="200" cy="112" r="27" fill="url(#accent3)" stroke="#ffe9d3"/>
    <Check x="185" y="97" size={30} stroke="#421c18" strokeWidth={3}/>
  </>
}

const scenes=[Platform,Vision,Documents,Matching]
const tones=['#904528','#1c746d','#435d98','#744568']
export function ProjectArt({index}:{index:number}){
  const Scene=scenes[index]
  return <svg className="art" viewBox="0 0 400 224" aria-hidden="true">
    <defs>
      <radialGradient id={'bg'+index} r="75%">
        <stop stopColor={tones[index]}/><stop offset="1" stopColor="#10151e"/>
      </radialGradient>
      <linearGradient id={'glass'+index} x2=".85" y2="1">
        <stop stopColor={tones[index]}/><stop offset="1" stopColor="#161a27"/>
      </linearGradient>
      <linearGradient id={'accent'+index} x2=".35" y2="1">
        <stop stopColor="#ffdb99"/><stop offset="1" stopColor="#ff713b"/>
      </linearGradient>
      <pattern id={'grid'+index} width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="7" cy="7" r=".8" fill="#ffffff30"/>
      </pattern>
    </defs>
    <rect width="400" height="224" fill={`url(#bg${index})`}/>
    <rect width="400" height="224" fill={`url(#grid${index})`}/>
    <Scene/>
  </svg>
}
