import React, { useState, useEffect, useRef } from "react";
import { Send, Sparkles, X, User, Bot } from "lucide-react";
import Groq from "groq-sdk";

const CharacterChat = ({ character }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const apiKey = import.meta.env.VITE_GROQ_API_KEY;

  // Initial Greeting
  useEffect(() => {
    setMessages([
      { role: "assistant", content: `I am ${character.name}. What do you want to know?` }
    ]);
  }, [character]);

  // Auto-scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const newMsg = { role: "user", content: input };
    setMessages((prev) => [...prev, newMsg]);
    setInput("");
    setLoading(true);

    try {
      // 🛡️ CRASH PROTECTION: Check for Key
      if (!GROQ_API_KEY || GROQ_API_KEY.includes("PASTE")) {
        throw new Error("Demo Mode");
      }

      const groq = new Groq({ apiKey: GROQ_API_KEY, dangerouslyAllowBrowser: true });
      const completion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: `You are ${character.name} from anime. Reply in character. Keep it short.` },
          ...messages,
          newMsg
        ],
        model: "llama-3.1-8b-instant",
      });

      setMessages((prev) => [...prev, { role: "assistant", content: completion.choices[0]?.message?.content }]);

    } catch (err) {
      // Fallback if API fails so it doesn't crash
      setTimeout(() => {
        setMessages((prev) => [...prev, { role: "assistant", content: `(Demo Mode): I see you said "${newMsg.content}". Add your API Key to chat for real!` }]);
      }, 500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#111] text-white p-4">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-purple-600" : "bg-gray-700"}`}>
              {msg.role === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className={`p-3 rounded-2xl max-w-[80%] text-sm ${msg.role === "user" ? "bg-purple-600 text-white rounded-tr-none" : "bg-gray-800 text-gray-200 rounded-tl-none"}`}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
             <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center shrink-0"><Bot size={14}/></div>
             <div className="p-3 rounded-2xl bg-gray-800 text-gray-400 text-sm flex items-center gap-2">
                <Sparkles size={12} className="animate-spin" /> Thinking...
             </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="mt-4 flex gap-2 border-t border-white/10 pt-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder={`Message ${character.name}...`}
          className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
        />
        <button onClick={sendMessage} disabled={loading} className="p-2 bg-purple-600 rounded-full hover:bg-purple-500 transition-colors disabled:opacity-50">
          <Send size={18} />
        </button>
      </div>
    </div>
  );
};

export default CharacterChat;