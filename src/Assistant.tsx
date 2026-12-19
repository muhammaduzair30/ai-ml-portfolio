import {useEffect, useRef, useState} from 'react'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import {Contact,whatsapp} from './Contact'
import {ArrowUp, Sparkles, X} from 'lucide-react'
import {personalInfo as me, projects} from './data/portfolioData'
import {streamChatViaServer, type EmailProposal} from './services/groqService'
import {rank} from './Studio'

type Turn={role:'user'|'assistant';content:string; draft?:EmailProposal; local?:boolean}
const sources:Record<string,string>={
  bio:'about',skills:'skills','case-study-cctv':projects[1].id,'case-study-central-ai':projects[0].id,
  'case-study-docmind':projects[2].id,'edge-flutter-superpower':'experience','contact-availability':'contact',
  'experience-veevotech':'experience', ...Object.fromEntries(projects.map(p=>[p.id,p.id]))
}

export default function Assistant(){
  const dialog=useRef<HTMLDialogElement>(null)
  const log=useRef<HTMLDivElement>(null)
  const [history,setHistory]=useState<Turn[]>([])
  const [input,setInput]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{if(log.current) log.current.scrollTop=log.current.scrollHeight},[history])
  function ask(question:string){
    if(busy||!question.trim()) return
    const turns:Turn[]=[...history,{role:'user',content:question.trim()}]
    setInput('')
    setBusy(true)
    function reply(content:string, local=false, draft?:EmailProposal){
      setHistory([...turns,{role:'assistant',content,local,draft}])
    }
    const wantsDraft=/\b(draft|compose|write|send|prepare)\b/i.test(question)&&/\b(e-?mail|message|mail)\b/i.test(question)
    if(!wantsDraft && /\b(whats\s?app|e-?mail|phone|contact|connect|reach him|get in touch)\b/i.test(question)){
      reply('Email '+me.email+' or start a WhatsApp conversation at '+me.phone+'. [#contact-availability]')
      setBusy(false)
      return
    }
    const starter={name:'',email:'',subject:'Portfolio inquiry',message:'Hi Uzair,\n\nI came across your portfolio and would like to discuss '}
    function fallback(reason='The chat service returned an empty reply.'){
      if(wantsDraft){
        reply(reason+' Here’s a starting point. Review and complete the message before sending.',true,starter)
        setBusy(false)
        return
      }
      const match=rank(question)[0]?.p
      reply(reason+'\n\n'+(match?match.description+' [#'+match.id+']':'Browse the projects below or contact Uzair directly. [#contact-availability]'),true)
      setBusy(false)
    }
    reply('Searching…')
    void streamChatViaServer({
      messages:turns.filter((t,i)=>!t.local && !turns[i+1]?.local).slice(-8).map(({role,content})=>({role,content:content.slice(0,800)})),
      onChunk:text=>reply(text),
      onComplete:(text,action)=>{
        const draft=action?.type==='PROPOSE_EMAIL'?action.payload:wantsDraft?{...starter,message:text||starter.message}:undefined
        if(!text&&!draft) return fallback()
        reply(text||'Review your draft below.',false,draft)
        setBusy(false)
      },onError:fallback
    })
  }
  function link(id:string){
    return <a key={id} href={'#'+id} onClick={()=>{
      dialog.current?.close()
      if(location.hash==='#'+id) window.dispatchEvent(new HashChangeEvent('hashchange'))
    }}>{projects.find(p=>p.id===id)?.title||id} ↗</a>
  }
  return <>
    <button className="ask" onClick={()=>dialog.current?.showModal()}><Sparkles size={17}/>Ask Uzair AI</button>
    <dialog ref={dialog} aria-label="Ask Uzair AI">
      <div className="bar"><strong>Ask Uzair AI</strong><button onClick={()=>dialog.current?.close()} aria-label="Close assistant"><X/></button></div>
      <div className="log" ref={log} aria-live="polite">
        {!history.length && <><h3>What would you like to know?</h3><p>Explore Uzair’s work, technical skills and availability.</p>
          {['How does the voice assistant handle interruptions?','Show me his computer vision projects.','What roles is he open to?'].map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}</>}
        {history.map(({role,content,local,draft},i)=>{
          const ids=[...new Set(Array.from(content.matchAll(/\[#([\w-]+)\]/g),m=>sources[m[1]]).filter(Boolean))]
          return <div key={i} className={role}>
            {local&&<small>{draft?'Email template':'Local search'}</small>}
            {role==='user'?content:<Markdown remarkPlugins={[gfm]} components={{
              img:()=>null,
              a:({href,children})=>{
                if(href?.startsWith('#'))return link(sources[href.slice(1)]||href.slice(1))
                if(href==='mailto:'+me.email)return <a href={'https://mail.google.com/mail/?view=cm&to='+me.email} target="_blank" rel="noopener noreferrer">{children}</a>
                if(!href?.startsWith('https://'))return <>{children}</>
                if(!URL.canParse(href))return <>{children}</>
                const url=new URL(href)
                if(!['github.com','linkedin.com','www.linkedin.com','wa.me','muhammaduzair30.vercel.app','muhammaduzair30.github.io','chargex.pk','veevotech.com'].includes(url.hostname))return <>{children}</>
                return <a href={url.hostname==='wa.me'?whatsapp:href} target="_blank" rel="noopener noreferrer">{children}</a>
              }
            }}>{content.replace(/\[#[\w-]+\]/g,'')}</Markdown>}
            {ids.filter(id=>id!=='contact').map(link)}
            {local&&link('work')}
            {draft&&<blockquote><strong>{draft.subject}</strong><p>{draft.message}</p></blockquote>}
            {role==='assistant'&&(draft||ids.includes('contact'))&&<Contact draft={draft}/>}
          </div>
        })}
      </div>
      <div className="shortcuts"><Contact/><a href={me.cvUrl} download>CV ↓</a></div>
      <form onSubmit={e=>{e.preventDefault();ask(input)}}>
        <input aria-label="Question" maxLength={800} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask about Uzair…"/>
        <button disabled={busy||!input.trim()} aria-label="Send question"><ArrowUp size={19}/></button>
      </form>
      <div className="notice">Questions go to Groq. Avoid sharing sensitive details.</div>
    </dialog>
  </>
}
