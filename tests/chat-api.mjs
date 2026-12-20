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
  assert.match(await ask('is uzair a good bo?'),/Did you mean/)
  assert.match(await ask('is uzair a good boy?'),/friends/)
  assert.equal(calls,0)
  assert.match(await ask('How does DocMind work?'),/pgvector/)
  assert.equal(calls,1)
  assert.equal((await post([])).status,400)
  for(const [choice,expected] of [['voice',/Asterisk/],['thanks',/Glad/],['clarify',/sure/],['invented CEO job',/couldn’t match/]]){
    global.fetch=async()=>Response.json({choices:[{message:{content:choice}}]})
    assert.match(await ask('Tell me more'),expected)
  }
  console.log('Chat API checks passed')
}finally{
  global.fetch=original
  if(key===undefined)delete process.env.GROQ_API_KEY
  else process.env.GROQ_API_KEY=key
  await server.close()
}
