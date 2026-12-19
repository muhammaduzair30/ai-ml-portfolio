/**
 * Serverless Chat & Email Client Service
 * All API keys are held strictly server-side in /api/chat and /api/send-email.
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: number;
  action?: AgentAction | null;
  emailProposal?: EmailProposal | null;
  emailStatus?: 'idle' | 'sending' | 'sent' | 'error';
  errorMessage?: string;
}

export interface EmailProposal {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export type AgentAction =
  | { type: 'PROPOSE_EMAIL'; payload: EmailProposal }
  | { type: 'OPEN_WHATSAPP'; payload: { message: string } }
  | { type: 'DOWNLOAD_CV' }
  | { type: 'NAVIGATE'; payload: { section: string } };

export interface StreamChatParams {
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
  onChunk: (text: string) => void;
  onComplete: (fullText: string, action: AgentAction | null) => void;
  onError: (error: string) => void;
}

export function parseActionTag(text: string): { cleanedText: string; action: AgentAction | null } {
  // Check for [[PROPOSE_EMAIL: {...}]] or legacy [[ACTION:...]]
  const proposeEmailRegex = /\[\[PROPOSE_EMAIL:\s*({.*?})\]\]/s;
  const proposeMatch = text.match(proposeEmailRegex);

  if (proposeMatch) {
    try {
      const payload = JSON.parse(proposeMatch[1]);
      if (typeof payload.message !== 'string' || typeof payload.subject !== 'string') {
        return {cleanedText: text.replace(proposeMatch[0], '').trim(), action: null};
      }
      const cleaned = text.replace(proposeMatch[0], '').trim();
      return {
        cleanedText: cleaned,
        action: {
          type: 'PROPOSE_EMAIL',
          payload: {
            name: '',
            email: '',
            subject: payload.subject || 'Portfolio Inquiry',
            message: payload.message || '',
          },
        },
      };
    } catch {
      // Ignore parse failure
    }
  }

  const legacyActionRegex = /\[\[ACTION:([A-Z_]+)(?:\s+({.*?}))?\]\]/s;
  const match = text.match(legacyActionRegex);

  if (!match) {
    return { cleanedText: text.trim(), action: null };
  }

  const [fullMatch, actionType, payloadStr] = match;
  let payload: any = {};
  if (payloadStr) {
    try {
      payload = JSON.parse(payloadStr);
    } catch {
      payload = {};
    }
  }

  let action: AgentAction | null = null;
  switch (actionType) {
    case 'PROPOSE_EMAIL':
    case 'DISPATCH_EMAIL':
    case 'SEND_EMAIL':
      action = {
        type: 'PROPOSE_EMAIL',
        payload: {
          name: payload.name || '',
          email: payload.email || '',
          subject: payload.subject || 'Portfolio Inquiry for Muhammad Uzair',
          message: payload.message || '',
        },
      };
      break;
    case 'OPEN_WHATSAPP':
      action = {
        type: 'OPEN_WHATSAPP',
        payload: {
          message: payload.message || 'Hi Uzair, I saw your portfolio and would like to connect!',
        },
      };
      break;
    case 'DOWNLOAD_CV':
      action = { type: 'DOWNLOAD_CV' };
      break;
    case 'NAVIGATE':
      action = {
        type: 'NAVIGATE',
        payload: {
          section: payload.section || 'projects',
        },
      };
      break;
  }

  const cleanedText = text.replace(fullMatch, '').trim();
  return { cleanedText, action };
}

/**
 * Dispatches verified and confirmed email via /api/send-email serverless endpoint.
 * Recipient is locked server-side to CONTACT_EMAIL.
 */
export async function sendEmailViaServer(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  turnstileToken?: string;
  _hp?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/send-email', {
      signal: AbortSignal.timeout(20000),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      return { success: true };
    }
    return { success: false, error: data.error || `Server responded with HTTP ${res.status}` };
  } catch (err: any) {
    return { success: false, error: err.message || 'Network error communicating with /api/send-email.' };
  }
}

/**
 * Streams chat responses from /api/chat serverless route.
 * Model verification, rate-limiting, and knowledge base live entirely server-side.
 */
export async function streamChatViaServer({
  messages,
  onChunk,
  onComplete,
  onError,
}: StreamChatParams): Promise<() => void> {
  const controller = new AbortController();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
      body: JSON.stringify({
        messages,
      }),
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => null);
      const errMsg = errorJson?.error || `Server Error (${response.status}): ${response.statusText}`;
      throw new Error(errMsg);
    }

    if (!response.body) {
      throw new Error('No stream returned from /api/chat');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let accumulatedText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;

        if (trimmed === 'data: [DONE]') {
          const { cleanedText, action } = parseActionTag(accumulatedText);
          onComplete(cleanedText, action);
          return () => controller.abort();
        }

        if (trimmed.startsWith('data: ')) {
          try {
            const data = JSON.parse(trimmed.slice(6));
            const delta = data.choices?.[0]?.delta?.content;
            if (delta) {
              accumulatedText += delta;
              const tagIndex = accumulatedText.indexOf('[[PROPOSE_EMAIL:') !== -1
                ? accumulatedText.indexOf('[[PROPOSE_EMAIL:')
                : accumulatedText.indexOf('[[ACTION:');
              if (tagIndex === -1) {
                onChunk(accumulatedText);
              } else {
                onChunk(accumulatedText.slice(0, tagIndex).trim());
              }
            }
          } catch {
            // Ignore partial chunk parse error
          }
        }
      }
    }

    const { cleanedText, action } = parseActionTag(accumulatedText);
    onComplete(cleanedText, action);
  } catch (err: any) {
    if (err.name === 'AbortError') return () => {};
    onError(err.message || 'Failed to communicate with /api/chat endpoint.');
  }

  return () => controller.abort();
}
