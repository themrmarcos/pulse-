import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Task } from '../types';
import { Send, Sparkles, User, BrainCircuit, RotateCcw, AlertCircle, Quote } from 'lucide-react';

interface CompanionSidebarProps {
  messages: ChatMessage[];
  selectedTask: Task | null;
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => void;
  isSending: boolean;
  suggestedReplies: string[];
}

export default function CompanionSidebar({
  messages,
  selectedTask,
  onSendMessage,
  onClearChat,
  isSending,
  suggestedReplies,
}: CompanionSidebarProps) {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Automatically scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickReply = (reply: string) => {
    if (isSending) return;
    onSendMessage(reply);
  };

  // Pre-configured quotes for nice offline context
  const offlineQuotes = [
    { text: "Your mind is for having ideas, not holding them.", author: "David Allen" },
    { text: "Procrastination is the fear of success.", author: "Psychology Today" },
    { text: "The best way to get things done is to simply begin.", author: "Commitment Principle" }
  ];
  const randomQuote = offlineQuotes[new Date().getDay() % offlineQuotes.length];

  return (
    <div id="ai-companion-sidebar" className="bg-dark-card border border-white/10 flex flex-col h-[520px]">
      
      {/* Sidebar Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
        <div className="flex items-center gap-3.5">
          <div className="p-1.5 bg-white/5 text-neon border border-white/10">
            <BrainCircuit className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-black font-display text-white uppercase tracking-widest">PULSE COACH ASSISTANT</h2>
            <p className="text-[9px] text-white/40 uppercase tracking-wider font-mono">Context accountability partner</p>
          </div>
        </div>
        
        <button
          id="btn-clear-chat"
          onClick={onClearChat}
          className="text-white/40 hover:text-rose-400 p-1.5 border border-transparent hover:border-white/10 hover:bg-white/5 transition-all"
          title="Reset Coaching Chat"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Selected Task Context Panel */}
      {selectedTask && (
        <div className="px-4 py-2.5 bg-neon/10 border-b border-neon/20 text-[9px] font-mono flex items-center justify-between text-neon uppercase tracking-wider">
          <span className="truncate max-w-[200px] font-black">
            ACTIVE TASK: "{selectedTask.title.toUpperCase()}"
          </span>
          <span className="text-white/40">
            E:{selectedTask.effortScore} | I:{selectedTask.importanceScore}
          </span>
        </div>
      )}

      {/* Messages Scroll View */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4.5 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-4">
            <div className="p-3 bg-white/5 text-neon border border-white/10 animate-pulse">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <h4 className="text-xs font-black text-white uppercase tracking-widest">SYSTEM ACTIVE: PULSE</h4>
              <p className="text-[10px] text-white/50 uppercase tracking-wider leading-relaxed">
                I am your proactive productivity companion. Select a task or type below to brainstorm action paths, write drafts, or beat the freeze response.
              </p>
            </div>
            
            {/* Embedded Quote for high-quality product experience */}
            <div className="bg-[#141414] border border-white/10 p-3.5 max-w-xs text-left">
              <p className="text-[10px] text-white/60 italic font-mono uppercase tracking-wide leading-relaxed">"{randomQuote.text}"</p>
              <span className="block text-[8px] text-neon/60 font-mono mt-1 text-right uppercase tracking-widest">— {randomQuote.author}</span>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              id={`chat-msg-${msg.id}`}
              className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`p-1.5 border shrink-0 ${
                msg.role === 'user' 
                  ? 'bg-white/5 text-white/80 border-white/10' 
                  : 'bg-neon/10 text-neon border-neon/20'
              }`}>
                {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <BrainCircuit className="w-3.5 h-3.5" />}
              </div>
              <div className={`max-w-[80%] px-3.5 py-2 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-white/10 text-white rounded-none border border-white/5'
                  : 'bg-[#181818] text-white border border-white/10 rounded-none'
              }`}>
                {msg.text}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="flex items-start gap-2.5">
            <div className="p-1.5 bg-neon/10 text-neon border border-neon/20 animate-bounce">
              <BrainCircuit className="w-3.5 h-3.5" />
            </div>
            <div className="bg-[#121212] border border-white/10 px-4 py-2.5 text-xs text-white/40 flex items-center gap-1 uppercase tracking-wider font-mono">
              <span>Formulating Response</span>
              <span className="animate-ping">...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Suggested Quick Response Prompt Chips */}
      {suggestedReplies.length > 0 && !isSending && (
        <div className="px-4 py-2.5 bg-white/5 border-t border-white/10 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          {suggestedReplies.map((reply, idx) => (
            <button
              key={idx}
              id={`quick-reply-${idx}`}
              onClick={() => handleQuickReply(reply)}
              className="px-2.5 py-1.5 bg-black/40 border border-white/10 hover:border-neon hover:bg-neon hover:text-black text-[9px] font-mono font-bold text-white/60 hover:text-black uppercase tracking-wider transition-all cursor-pointer"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Chat Input form */}
      <form onSubmit={handleSend} className="p-4 border-t border-white/10 flex items-center gap-2 bg-white/5">
        <input
          id="chat-input-field"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isSending}
          placeholder={selectedTask ? `Ask Pulse about "${selectedTask.title.toUpperCase()}"...` : "Ask Pulse coach anything..."}
          className="flex-1 px-4 py-2.5 text-xs rounded-none border border-white/10 bg-black/40 text-white focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon disabled:opacity-50 placeholder:text-white/20 font-mono uppercase text-[10px]"
        />
        <button
          id="btn-send-chat"
          type="submit"
          disabled={isSending || !inputText.trim()}
          className="p-2.5 bg-neon text-black hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

    </div>
  );
}
