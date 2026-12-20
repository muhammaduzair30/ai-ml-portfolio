import {useRef,useState} from 'react'
import {ArrowUpRight, Mail, MessageCircle, X} from 'lucide-react'
import {personalInfo as me} from './data/portfolioData'
import {sendEmailViaServer,type EmailProposal} from './services/groqService'

export const whatsapp='https://wa.me/'+me.phone.replace(/\D/g,'')
const empty={name:'',email:'',subject:'',message:''}

export function Connect({chat=false}:{chat?:boolean}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [status,setStatus]=useState<'idle'|'sending'|'sent'|'error'>('idle')
  return <>
    <button className="connect" onClick={()=>dialog.current?.showModal()}>
      {status==='sent'?'Details shared':'Ask Uzair to email me'} <ArrowUpRight size={16}/>
    </button>
    <dialog className="composer connection" aria-label="Connect with Uzair" ref={dialog}>
      <div className="bar"><strong>Connect with Uzair</strong>
        <button aria-label="Close connection form" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      <div className="letter">
        {status==='sent'?<p role="status">Thanks for reaching out! Your request was accepted for delivery. Uzair can reply to the address you provided.</p>:
        <form onSubmit={async e=>{
          e.preventDefault()
          if(status==='sending')return
          const form=e.currentTarget
          const data=new FormData(form)
          if(data.get('permission')!=='on')return
          setStatus('sending')
          const result=await sendEmailViaServer({
            name:String(data.get('name')).trim()||'Portfolio visitor',
            email:String(data.get('email')).trim(),
            subject:'Follow-up requested • '+data.get('topic'),
            message:[
              'I invite Uzair to email me about this request.',
              'Topic: '+data.get('topic'),
              'Company: '+(String(data.get('company')).trim()||'Not provided'),
              'Source: '+(chat?'Ask Uzair AI':'Portfolio contact section'),
              'Note: '+(String(data.get('note')).trim()||'Not provided')
            ].join('\n'),
            _hp:String(data.get('_hp')||'')
          })
          if(result.success)form.reset()
          setStatus(result.success?'sent':'error')
        }}>
          <input hidden name="_hp" autoComplete="off"/>
          <label>Your email<input name="email" type="email" autoComplete="email" required maxLength={120}/></label>
          <label>What would you like to discuss?
            <select name="topic" defaultValue="" required>
              <option value="" disabled>Choose a topic</option>
              <option>Hiring opportunity</option><option>Client project</option>
              <option>Collaboration</option><option>Networking</option>
            </select>
          </label>
          <label>Name (optional)<input name="name" autoComplete="name" maxLength={100}/></label>
          <label>Company (optional)<input name="company" autoComplete="organization" maxLength={120}/></label>
          <label>Note (optional)<textarea name="note" maxLength={1000} rows={2}/></label>
          <label className="permission"><input type="checkbox" name="permission" required/>I’d like Uzair to email me about this request.</label>
          <p>Only these details go to Uzair through Resend or FormSubmit. Your chat stays separate.</p>
          {status==='error'&&<p role="alert">Delivery couldn’t be confirmed. Try again or email {me.email} directly.</p>}
          <button className="button" disabled={status==='sending'}>{status==='sending'?'Sending…':'Share my details'}</button>
        </form>}
      </div>
    </dialog>
  </>
}

export function Contact({draft=empty,footer=false}:{draft?:EmailProposal;footer?:boolean}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [fields,update]=useState(draft)
  const [status,setStatus]=useState<'idle'|'sending'|'sent'|'error'>('idle')
  const [copy,setCopy]=useState('Copy address')
  const body=[fields.message,fields.name,fields.email].filter(Boolean).join('\n')
  const gmail='https://mail.google.com/mail/?'+new URLSearchParams({view:'cm',fs:'1',to:me.email,su:fields.subject,body})
  const mail='mailto:'+me.email+'?subject='+encodeURIComponent(fields.subject)+'&body='+encodeURIComponent(body)
  async function copyEmail(){
    try{await navigator.clipboard.writeText(me.email);setCopy('Copied')}
    catch{setCopy('Select the address to copy')}
    setTimeout(()=>setCopy('Copy address'),2500)
  }
  return <>
    <div className="contactActions">
      <button className={footer?'email':'compose'} onClick={()=>{
        if(status==='sent'){update(empty);setStatus('idle')}
        dialog.current?.showModal()
      }}>{footer?<>{me.email}<ArrowUpRight/></>:<><Mail size={16}/>{draft.message?'Review email':'Write email'}</>}</button>
      <a href={draft.message?whatsapp+'?text='+encodeURIComponent(fields.message):whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/>WhatsApp {me.phone} ↗</a>
      {footer&&<button onClick={copyEmail}>{copy}</button>}
    </div>
    <dialog className="composer" ref={dialog} aria-label="Email Muhammad Uzair">
      <div className="bar"><strong>Email Muhammad Uzair</strong><button aria-label="Close email" onClick={()=>dialog.current?.close()}><X/></button></div>
      <div className="letter">
        <a href={mail}>{me.email}</a>
        <div className="choices"><a href={gmail} target="_blank" rel="noopener noreferrer">Open Gmail ↗</a><a href={mail}>Email app ↗</a><button onClick={copyEmail}>{copy}</button></div>
        {status==='sent'?<p role="status">Your message was accepted for delivery. Uzair can reply to {fields.email}.</p>:
        <form onSubmit={async e=>{
          e.preventDefault()
          if(status==='sending')return
          const trap=new FormData(e.currentTarget).get('_hp')
          setStatus('sending')
          const result=await sendEmailViaServer({...fields,_hp:String(trap||'')})
          setStatus(result.success?'sent':'error')
        }}>
          <input hidden name="_hp" autoComplete="off"/>
          {(['name','email','subject','message'] as const).map(key=>{
            const attrs={required:true,disabled:status==='sending',name:key,value:fields[key],maxLength:{name:100,email:120,subject:150,message:2000}[key],
              onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>update({...fields,[key]:e.target.value})}
            return <label key={key}>{{name:'Your name',email:'Your email',subject:'Subject',message:'Message'}[key]}
              {key==='message'?<textarea rows={5} {...attrs}/>:<input type={key==='email'?'email':'text'} {...attrs}/>}
            </label>
          })}
          <p>Send directly via Resend or FormSubmit. Form details stay out of AI chat.</p>
          {status==='error'&&<p role="alert">Delivery couldn’t be confirmed. Open Gmail above to use your draft or contact Uzair on WhatsApp.</p>}
          <button className="button" disabled={status==='sending'}>{status==='sending'?'Sending…':'Send email'}</button>
        </form>}
        <a href={whatsapp+'?text='+encodeURIComponent(fields.message)} target="_blank" rel="noopener noreferrer">Continue on WhatsApp ↗</a>
      </div>
    </dialog>
  </>
}
