import { z } from 'zod';
import {route, recover, render, unknown, jobPrefix} from '../content/grounded';

import {instructions,validateReply,evidenceFor,safeDraft,profileKeys} from '../content/conversation'

export const config = {
  runtime: 'edge',
};

const RequestSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().min(1).max(8000),
    })
  ).min(1).max(12),

});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const groqApiKey = process.env.GROQ_API_KEY;
  if (!groqApiKey) {
    return new Response(
      JSON.stringify({
        error: 'GROQ_API_KEY is not configured on the server. Please set it in your environment variables.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Rate Limiting via Upstash Redis (if configured)
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'anonymous';

  if (upstashUrl && upstashToken) {
    try {
      const { Ratelimit } = await import('@upstash/ratelimit');
      const { Redis } = await import('@upstash/redis');
      const redis = new Redis({ url: upstashUrl, token: upstashToken });
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '60 s'),
        analytics: true,
      });
      const { success, limit, remaining } = await ratelimit.limit(`chat_${clientIp}`);
      if (!success) {
        return new Response(
          JSON.stringify({
            error: 'Rate limit exceeded. Please wait a minute before sending another query.',
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'X-RateLimit-Limit': limit.toString(),
              'X-RateLimit-Remaining': remaining.toString(),
            },
          }
        );
      }
    } catch (rlErr) {
      console.warn('Upstash rate limit check error:', rlErr);
    }
  }

  // Parse and validate payload
  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parseResult = RequestSchema.safeParse(payload);
  if (!parseResult.success) {
    return new Response(
      JSON.stringify({ error: 'Invalid request data', details: parseResult.error.flatten() }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const { messages } = parseResult.data;

  const last=messages.at(-1)!
  if(last.role!=='user') return new Response('Invalid turn',{status:400})
  const respond=(text:string)=>{
    const chunk=JSON.stringify({choices:[{delta:{content:text}}]})
    return new Response('data: '+chunk+'\n\ndata: [DONE]\n\n',{
      headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store'}
    })
  }
  const direct=route(last.content)
  if(direct)return respond(direct)
  const context=messages.slice(-9).filter(m=>!m.content.startsWith(jobPrefix))
    .map(m=>({role:m.role,content:m.content.slice(0,2400).replace(/\[#[\w-]+\]/g,'')}))
  const formattedMessages=[
    {role:'system',content:instructions+evidenceFor(context.map(m=>m.content))},
    ...context.slice(context.findIndex(m=>m.role==='user'))
  ]
  const visitor=context.filter(m=>m.role==='user').map(m=>m.content).join(' ')
  const profile=profileKeys(last.content)
  const fallback=()=>respond(profile?render(profile,last.content):/draft|compose|interview invitation/i.test(last.content)
    ?safeDraft(last.content):recover(last.content,context.at(-2)?.content))
  try {
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // The models endpoint also lists speech-only models in arbitrary order.
        model: 'openai/gpt-oss-20b',
        reasoning_effort: 'low',
        messages: formattedMessages,
        max_completion_tokens: 1050,
        temperature: 0.45,
        tool_choice: 'none',
        stream: false,
      }),
    });

    if (!groqResponse.ok) {
      console.warn('Portfolio assistant failed',groqResponse.status)
      if(groqResponse.status===429)return Response.json({error:'Rate limited'},{status:429})
      return fallback()
    }
    const result=await groqResponse.json()
    const choice=result.choices?.[0]?.message?.content
    const reply=validateReply(choice,visitor,last.content)
    return profile && reply===unknown?fallback():respond(reply)
  }catch(error){
    console.warn('Chat response failed',error instanceof Error?error.name:'unknown')
    return fallback()
  }
}
