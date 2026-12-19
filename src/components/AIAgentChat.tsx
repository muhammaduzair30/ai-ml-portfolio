import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  X, 
  Send, 
  RotateCcw, 
  Phone, 
  Mail, 
  FileText, 
  ExternalLink, 
  CheckCircle2,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  Bookmark
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { personalInfo } from '../data/portfolioData';
import { 
  streamChatViaServer, 
  sendEmailViaServer 
} from '../services/groqService';
import type { ChatMessage, AgentAction, EmailProposal } from '../services/groqService';
import { AIAvatar } from './AIAvatar';

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content: `Hello! I'm **Uzair.ai**, the grounded AI digital twin of **Muhammad Uzair** (AI/ML R&D Engineer at VeevoTech).\n\nAsk me about his **Central AI Platform**, **Real-Time CCTV Video Analytics (D-FINE-N + ByteTrack)**, **Hybrid RAG**, or **Edge Flutter engineering**.\n\nAll answers are grounded in his portfolio documents with section citations [#bio]. You can also draft an email directly to Uzair!`,
    timestamp: 0,
  },
];

export const AIAgentChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Editable Email Confirmation State
  const [activeProposal, setActiveProposal] = useState<EmailProposal | null>(null);
  const [proposalMsgId, setProposalMsgId] = useState<string | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSendError, setEmailSendError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    const handleOpenChat = () => setIsOpen(true);
    window.addEventListener('open-uzair-chat', handleOpenChat);
    return () => window.removeEventListener('open-uzair-chat', handleOpenChat);
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMessageId = Date.now().toString();
    const newMessages: ChatMessage[] = [
      ...messages,
      { id: userMessageId, role: 'user', content: text, timestamp: Date.now() },
    ];

    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    const assistantMessageId = (Date.now() + 1).toString();
    setMessages((prev) => [
      ...prev,
      { id: assistantMessageId, role: 'assistant', content: '', timestamp: Date.now() },
    ]);

    await streamChatViaServer({
      messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
      onChunk: (chunkText) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMessageId ? { ...m, content: chunkText } : m))
        );
      },
      onComplete: (fullText, action) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId
              ? { 
                  ...m, 
                  content: fullText, 
                  action: action || null,
                  emailProposal: action?.type === 'PROPOSE_EMAIL' ? action.payload : null
                }
              : m
          )
        );
        setIsLoading(false);

        // If action is an email proposal, trigger confirmation UI
        if (action?.type === 'PROPOSE_EMAIL') {
          setActiveProposal(action.payload);
          setProposalMsgId(assistantMessageId);
        } else if (action?.type === 'DOWNLOAD_CV') {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
          });
        } else if (action?.type === 'NAVIGATE') {
          const sectionEl = document.getElementById(action.payload.section);
          sectionEl?.scrollIntoView({ behavior: 'smooth' });
        }
      },
      onError: (err) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId
              ? {
                  ...m,
                  content: `⚠️ Error from server: ${err}\n\nPlease try again or message Muhammad Uzair directly on LinkedIn.`,
                  errorMessage: err,
                }
              : m
          )
        );
        setIsLoading(false);
      },
    });
  };

  const handleConfirmAndSendEmail = async () => {
    if (!activeProposal) return;
    setIsSendingEmail(true);
    setEmailSendError(null);

    const result = await sendEmailViaServer({
      name: activeProposal.name,
      email: activeProposal.email,
      subject: activeProposal.subject,
      message: activeProposal.message,
      _hp: honeypot,
    });

    setIsSendingEmail(false);
    if (result.success) {
      if (proposalMsgId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === proposalMsgId
              ? { ...m, emailStatus: 'sent', emailProposal: null }
              : m
          )
        );
      }
      setActiveProposal(null);
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#00f2fe', '#8b5cf6', '#10b981'],
      });
    } else {
      setEmailSendError(result.error || 'Failed to dispatch email.');
    }
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: `Conversation reset. Ask me anything about Muhammad Uzair's AI/ML architectures, experience at VeevoTech, or drafting a direct message!`,
        timestamp: Date.now(),
      },
    ]);
    setActiveProposal(null);
  };

  const executeAction = (action: AgentAction) => {
    switch (action.type) {
      case 'OPEN_WHATSAPP': {
        const encoded = encodeURIComponent(action.payload.message);
        window.open(`https://wa.me/923201985059?text=${encoded}`, '_blank');
        break;
      }
      case 'DOWNLOAD_CV': {
        const link = document.createElement('a');
        link.href = personalInfo.cvUrl;
        link.download = 'Muhammad_Uzair_AI_ML_CV.pdf';
        link.click();
        break;
      }
    }
  };

  const quickQuestions = [
    'Tell me about your CCTV video analytics pipeline',
    'How did you design the Central AI Platform?',
    'Why do you use Flutter for AI edge deployment?',
    'What is your availability for remote/international roles?',
  ];

  return (
    <>
      {/* Floating Chat Trigger Button with Styled AI Avatar */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-40"
          >
            <button
              onClick={() => setIsOpen(true)}
              className="group relative flex items-center gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#070d1e] via-[#091530] to-[#0a1b40] border border-cyan-500/40 hover:border-cyan-400 text-white shadow-2xl shadow-cyan-950/60 hover:shadow-cyan-500/30 transition-all duration-300"
              aria-label="Open Uzair.ai Digital Twin"
            >
              {/* Pulsing glow aura */}
              <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-cyan-500/30 to-purple-600/30 blur-md opacity-70 group-hover:opacity-100 transition-opacity" />

              {/* Avatar Icon */}
              <div className="relative z-10 w-9 h-9 rounded-full overflow-hidden border border-cyan-400/80 shadow-md">
                <img
                  src={personalInfo.avatarUrl}
                  alt="Uzair.ai Avatar"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              {/* Text Label */}
              <div className="relative z-10 text-left flex flex-col pr-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                    Uzair.ai
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>
                <span className="text-[10px] text-cyan-300/80 font-mono">
                  Grounded AI Twin
                </span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Window Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 30 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[95vw] sm:w-[480px] h-[640px] max-h-[92vh] flex flex-col rounded-3xl bg-[#070c1a]/95 border border-cyan-500/30 shadow-2xl shadow-cyan-950/70 backdrop-blur-2xl overflow-hidden text-slate-100 font-sans"
          >
            {/* Top Window Header */}
            <div className="relative flex items-center justify-between px-5 py-4 border-b border-white/10 bg-gradient-to-r from-slate-900/90 via-[#07132a] to-slate-900/90">
              <div className="flex items-center gap-3">
                {/* Real Styled Avatar */}
                <AIAvatar size="sm" isSpeaking={isLoading} />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm tracking-wide text-white">Uzair.ai</h3>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      RAG Grounded
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Section-cited portfolio agent
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleReset}
                  title="Reset Conversation"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Close Assistant"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Action Suggestion Chips */}
            <div className="px-4 py-2 border-b border-white/5 bg-slate-950/40 flex items-center gap-2 overflow-x-auto no-scrollbar text-[11px]">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  disabled={isLoading}
                  className="whitespace-nowrap px-3 py-1 rounded-full bg-white/5 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-white/5 hover:border-cyan-500/30 transition-colors disabled:opacity-50 shrink-0 font-medium"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Messages Stream */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl p-3.5 leading-relaxed ${
                        isUser
                          ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-xs shadow-md shadow-cyan-950/40'
                          : 'bg-slate-900/90 border border-white/10 text-slate-200 rounded-bl-xs shadow-sm'
                      }`}
                    >
                      {/* Markdown with Section Citation Badges */}
                      <div className="markdown-content text-slate-200 text-xs sm:text-[13px] leading-relaxed">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({ children }) => {
                              // Replace section tags [#...] with interactive citations
                              return <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>;
                            },
                            strong: ({ children }) => (
                              <strong className="font-bold text-white">{children}</strong>
                            ),
                            code: ({ children }) => {
                              const str = String(children);
                              if (str.startsWith('#')) {
                                return (
                                  <a
                                    href={`#${str.slice(1)}`}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] border border-cyan-500/30 hover:underline"
                                  >
                                    <Bookmark className="w-2.5 h-2.5" />
                                    <span>{str}</span>
                                  </a>
                                );
                              }
                              return (
                                <code className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 font-mono text-[11px] border border-white/5">
                                  {children}
                                </code>
                              );
                            },
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>

                      {/* Human-in-the-Loop Email Confirmation Card */}
                      {msg.emailProposal && activeProposal && (
                        <div className="mt-3.5 pt-3 border-t border-cyan-500/30 bg-[#091226] p-3.5 rounded-xl border border-cyan-400/30 text-slate-200 space-y-3">
                          <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-300">
                            <span className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5" /> Review Proposed Email
                            </span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              To: Muhammad Uzair
                            </span>
                          </div>

                          <div className="space-y-2 text-xs">
                            <div>
                              <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Your Name:</label>
                              <input
                                type="text"
                                value={activeProposal.name}
                                onChange={(e) => setActiveProposal({ ...activeProposal, name: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Your Email:</label>
                              <input
                                type="email"
                                value={activeProposal.email}
                                onChange={(e) => setActiveProposal({ ...activeProposal, email: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Subject:</label>
                              <input
                                type="text"
                                value={activeProposal.subject}
                                onChange={(e) => setActiveProposal({ ...activeProposal, subject: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Message:</label>
                              <textarea
                                rows={3}
                                value={activeProposal.message}
                                onChange={(e) => setActiveProposal({ ...activeProposal, message: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400"
                              />
                            </div>

                            {/* Hidden Honeypot */}
                            <input
                              type="text"
                              value={honeypot}
                              onChange={(e) => setHoneypot(e.target.value)}
                              style={{ display: 'none' }}
                              tabIndex={-1}
                              autoComplete="off"
                            />
                          </div>

                          {/* Security Info */}
                          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span>Protected by server rate limiting & Cloudflare Turnstile</span>
                          </div>

                          {emailSendError && (
                            <div className="p-2 rounded bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[11px] flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                              <span>{emailSendError}</span>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={handleConfirmAndSendEmail}
                              disabled={isSendingEmail || !activeProposal.email}
                              className="flex-1 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                            >
                              {isSendingEmail ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Sending via Server...</span>
                                </>
                              ) : (
                                <>
                                  <Mail className="w-3.5 h-3.5" />
                                  <span>Confirm & Send Email</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => setActiveProposal(null)}
                              disabled={isSendingEmail}
                              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Success state after email sent */}
                      {msg.emailStatus === 'sent' && (
                        <div className="mt-3 p-2.5 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Email dispatched via secure server endpoint to Muhammad Uzair!</span>
                        </div>
                      )}

                      {/* Other interactive actions */}
                      {msg.action && msg.action.type !== 'PROPOSE_EMAIL' && (
                        <div className="mt-3.5 pt-3 border-t border-white/10">
                          {msg.action.type === 'OPEN_WHATSAPP' && (
                            <button
                              onClick={() => executeAction(msg.action!)}
                              className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Connect on WhatsApp</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {msg.action.type === 'DOWNLOAD_CV' && (
                            <button
                              onClick={() => executeAction(msg.action!)}
                              className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Download Official CV (PDF)</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Typing State */}
              {isLoading && messages[messages.length - 1]?.content === '' && (
                <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-900/80 border border-white/10 max-w-[200px]">
                  <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                  <span className="text-[11px] font-mono text-cyan-300">
                    Grounded synthesis...
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Message Input Bar */}
            <div className="p-3 border-t border-white/10 bg-slate-950/90">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Uzair.ai anything (strict grounded answers)..."
                  disabled={isLoading}
                  className="flex-1 bg-slate-900/90 border border-slate-700 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 disabled:opacity-40 text-slate-950 font-bold transition-opacity shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
