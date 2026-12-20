import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,hmr:false}})
const original=global.fetch
const key=process.env.GROQ_API_KEY
try{
  process.env.GROQ_API_KEY='test-only'
  const {default:handler}=await server.ssrLoadModule('/api/chat.ts')
  const post=async messages=>handler(new Request('http://localhost/api/chat',{method:'POST',body:JSON.stringify({messages})}))
  const ask=async content=>{
    const response=await post([{role:'user',content}])
    assert.equal(response.status,200)
    return JSON.parse((await response.text()).split('\n')[0].slice(6)).choices[0].delta.content
  }
  let calls=0
  global.fetch=async()=>{calls++;return new Response('provider error',{status:400})}
  assert.match(await ask('How does DocMind work?'),/pgvector/)
  assert.equal(calls,1)
  assert.match(await ask('TELL ME ABOUT UZAIR'),/VeevoTech/)
  assert.match(await ask('is uzair good at his work'),/voice/i)
  assert.match(await ask('what skill he has'),/Python/)
  assert.equal((await post([])).status,400)
  const {validateReply,evidenceFor}=await server.ssrLoadModule('/content/conversation.ts')
  const {recover}=await server.ssrLoadModule('/content/grounded.ts')
  assert.match(recover('Explain that to a child','DocMind uses pgvector'),/words you typed/)
  assert.match(evidenceFor(['internet drops']),/SQLite/)
  assert.match(evidenceFor(['manual','paraphrase']),/DocMind/)
  const answer=(text,sources)=>JSON.stringify({type:'answer',text,sources})
  const refs=['background','experience','voice','retrieval','platform','vision','rag','python','mobile','gesture','game','skills']
  for(const count of [4,12]){
    const reply=validateReply(answer('Uzair works at VeevoTech.',refs.slice(0,count)),'')
    assert.match(reply,/VeevoTech/)
    assert.equal(reply.match(/\[#/g).length,2)
  }
  assert.doesNotMatch(validateReply(answer('Unsupported claim',[...refs,'invented']),''),/Unsupported claim/)
  assert.match(evidenceFor(['DocMind','TELL ME ABOUT UZAIR']),/VeevoTech/)
  for(const [choice,expected] of [
    [answer('He built voice streaming with Asterisk.',['voice']),/Asterisk/],
    [answer('He has 99 customers.',['voice']),/Asterisk/],
    [answer('CEO of a startup',['skills']),/documented/],
    [answer('Invented job',['invented']),/documented/],
    [JSON.stringify({type:'social',text:'Happy to help!'}),/Happy/],
    ['broken output',/couldn’t match/]
  ]){
    global.fetch=async()=>Response.json({choices:[{message:{content:choice}}]})
    assert.match(await ask('Tell me more'),expected)
  }
  const bad=JSON.stringify({type:'draft',subject:'Zoom',body:'Meet at 3 on Friday'})
  const invite=validateReply(bad,'Draft an interview invitation')
  assert.match(invite,/Hi Uzair/)
  assert.doesNotMatch(invite,/Zoom|Friday/)
  assert.match(validateReply(bad,'Draft a message about a paid workshop.'),/paid workshop\. Would/)
  const turns=[{role:'assistant',content:'Previous draft: workshop'},{role:'user',content:'Add Saturday and ask about the fee'}]
  global.fetch=async(_,opts)=>{
    assert.match(opts.body,/Previous draft: workshop/)
    return Response.json({choices:[{message:{content:JSON.stringify({type:'draft',subject:'Workshop',body:'Could we plan the workshop for Saturday? What is your fee?'})}}]})
  }
  const res=await post([{role:'user',content:'Draft a workshop invitation'},...turns])
  assert.match(await res.text(),/Saturday.*fee/)
  console.log('Chat API checks passed')
}finally{
  global.fetch=original
  if(key===undefined)delete process.env.GROQ_API_KEY
  else process.env.GROQ_API_KEY=key
  await server.close()
}
