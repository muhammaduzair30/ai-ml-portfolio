import {useRef,useState} from 'react'
import {ArrowUpRight, Mail, MessageCircle, X} from 'lucide-react'
import {personalInfo as me} from './data/portfolioData'
import {sendEmailViaServer,type EmailProposal} from './services/groqService'

export const whatsapp='https://wa.me/'+me.phone.replace(/\D/g,'')
const empty={name:'',email:'',subject:'',message:''}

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
