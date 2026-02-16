import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { Heart, Play, Sparkles, Mic, MessageSquareQuote, Share2, ArrowUpRight, X, Home, Search, BookOpen, Image as GalleryIcon, Send, User, Bot, Lock, Crown, Activity, Zap, Radio } from 'lucide-react';
import Groq from "groq-sdk";

// 🎨 THEMES & CONFIG
const CHARACTER_THEMES = {
    "Goku": "#f97316", "Son Goku": "#f97316", "Naruto Uzumaki": "#f59e0b", "Luffy": "#ef4444", "Zoro": "#22c55e", "Satoru Gojo": "#38bdf8", "Eren Yeager": "#166534",
};
const FALLBACK_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6'];
const FALLBACK_GALLERY = [
    { jpg: { large_image_url: "https://placehold.co/400x600/222/FFF?text=Art+1", image_url: "" } },
    { jpg: { large_image_url: "https://placehold.co/400x600/333/FFF?text=Art+2", image_url: "" } },
];

// 🔊 SFX ENGINE
const playSound = (type) => {
    const sounds = {
        hover: "https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3",
        click: "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3",
        on: "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3", // Using click for now, replace with better activate sound if needed
        error: "https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3"
    };
    const audio = new Audio(sounds[type]);
    audio.volume = 0.15;
    audio.play().catch(() => {});
};

// 📊 RADAR CHART
const RadarChart = ({ color }) => {
    const stats = [95, 80, 90, 70, 85, 99]; 
    const points = stats.map((val, i) => {
        const angle = (Math.PI / 3) * i;
        return `${50 + (val/2) * Math.cos(angle)},${50 + (val/2) * Math.sin(angle)}`;
    }).join(" ");
    return (
        <div className="relative w-32 h-32 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-30"><polygon points="50,5 93,27.5 93,72.5 50,95 7,72.5 7,27.5" fill="none" stroke="white" strokeWidth="0.5"/><polygon points="50,27.5 71.5,38.75 71.5,61.25 50,72.5 28.5,61.25 28.5,38.75" fill="none" stroke="white" strokeWidth="0.5"/></svg>
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]"><motion.polygon initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 0.6 }} transition={{ duration: 1, delay: 0.5 }} points={points} fill={color} stroke="white" strokeWidth="1"/></svg>
        </div>
    );
};

// 🧠 ADVANCED CHAT (Voice + Suggestions)
const InternalChat = ({ character, apiKey, isPro }) => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [listening, setListening] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const scrollRef = useRef(null);
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    useEffect(() => {
        setMessages([{ role: "assistant", content: `I am ${character.name}. Ask me anything.` }]);
        generateSuggestions();
    }, [character]);

    useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, speaking]);

    // 🔮 NEURAL PREDICTION: Generate Questions based on Lore
    const generateSuggestions = async () => {
        if (!apiKey || apiKey.includes("PASTE")) {
            setSuggestions(["Who are your enemies?", "What is your strongest attack?", "Tell me a secret."]);
            return;
        }
        try {
            const groq = new Groq({ apiKey: apiKey, dangerouslyAllowBrowser: true });
            const prompt = `Generate 3 short, interesting questions a fan would ask ${character.name}. JSON Array only. Example: ["Question 1", "Question 2", "Question 3"]`;
            const completion = await groq.chat.completions.create({ messages: [{ role: "user", content: prompt }], model: "llama-3.1-8b-instant", response_format: {type: "json_object"} });
            const json = JSON.parse(completion.choices[0]?.message?.content);
            if (json.questions) setSuggestions(json.questions);
            else if (Array.isArray(json)) setSuggestions(json);
        } catch (e) { setSuggestions(["Who is your rival?", "What is your dream?", "Show me your power."]); }
    };

    // 🔊 TEXT TO SPEECH
    const speak = (text) => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.pitch = 0.9; utterance.rate = 1.1;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
    };

    // 🎤 SPEECH TO TEXT
    const toggleListening = () => {
        if (!Recognition) return alert("Browser does not support Voice.");
        if (listening) return; // Already listening handled by browser stop
        
        playSound('on');
        const recognition = new Recognition();
        recognition.lang = 'en-US';
        recognition.start();
        setListening(true);

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            handleSend(transcript); // Auto-send on speak
        };
        recognition.onend = () => setListening(false);
    };

    const handleSend = async (text = input) => {
        if (!text.trim()) return;
        playSound('click');
        const newMsg = { role: "user", content: text };
        setMessages((prev) => [...prev, newMsg]); setInput(""); setLoading(true); setSuggestions([]); // Clear suggestions on chat
        
        try {
            if (!apiKey || apiKey.includes("PASTE")) throw new Error("Demo");
            const groq = new Groq({ apiKey: apiKey, dangerouslyAllowBrowser: true });
            const rag = `You are ${character.name}. Keep answers short (2 sentences max). Be cool.`;
            const completion = await groq.chat.completions.create({ messages: [{ role: "system", content: rag }, ...messages, newMsg], model: "llama-3.1-8b-instant" });
            const reply = completion.choices[0]?.message?.content;
            
            setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
            speak(reply);
        } catch (e) { 
            const demoText = `(Demo): I heard "${text}". Connect API Key to chat!`;
            setMessages((prev) => [...prev, { role: "assistant", content: demoText }]); 
            speak("Connect your API key to chat for real.");
        } 
        finally { setLoading(false); }
    };

    return (
      <div className="flex flex-col h-full bg-[#111] text-white p-4 relative overflow-hidden">
        {/* WAVEFORM VISUALIZER (When Speaking) */}
        {speaking && (
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-purple-500/10 to-transparent pointer-events-none flex items-center justify-center gap-1">
                 {[...Array(10)].map((_,i) => (
                    <motion.div key={i} animate={{ height: [10, 40, 10] }} transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }} className="w-1 bg-purple-500 rounded-full opacity-50"/>
                 ))}
            </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar relative z-10">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-purple-600" : "bg-gray-700"}`}>{msg.role === "user" ? <User size={14} /> : <Bot size={14} />}</div>
              <div className={`p-3 rounded-2xl max-w-[80%] text-sm ${msg.role === "user" ? "bg-purple-600 text-white" : "bg-gray-800 text-gray-200"}`}>{msg.content}</div>
            </div>
          ))}
          
          {/* 💡 SMART SUGGESTIONS */}
          {suggestions.length > 0 && messages.length === 1 && (
              <div className="flex flex-col gap-2 mt-4 animate-fade-in">
                  <span className="text-[10px] font-bold text-gray-500 uppercase ml-2 flex items-center gap-1"><Sparkles size={10}/> Suggested Topics</span>
                  {suggestions.map((q, i) => (
                      <button key={i} onClick={() => handleSend(q)} className="text-left text-xs bg-white/5 hover:bg-white/10 p-3 rounded-xl border border-white/5 hover:border-purple-500/50 transition-colors text-gray-300">
                          "{q}"
                      </button>
                  ))}
              </div>
          )}

          {loading && <div className="text-xs text-gray-500 animate-pulse ml-12">Processing...</div>}
          <div ref={scrollRef} />
        </div>

        {/* Input Area */}
        <div className="mt-4 flex gap-2 border-t border-white/10 pt-4 z-20">
            <button onClick={toggleListening} className={`p-3 rounded-full transition-all ${listening ? 'bg-red-500 animate-pulse' : 'bg-white/10 hover:bg-white/20'}`}>
                <Mic size={18} color={listening ? "white" : "gray"} />
            </button>
            <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()} placeholder={listening ? "Listening..." : "Message..."} className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-purple-500" />
            <button onClick={() => handleSend()} className="p-2 bg-purple-600 rounded-full hover:scale-110 transition-transform"><Send size={18} /></button>
        </div>
      </div>
    );
};

//  MAIN COMPONENT
const AnimeWiki = ({ character }) => {
  const [activeImage, setActiveImage] = useState(null);
  const [gallery, setGallery] = useState(FALLBACK_GALLERY);
  const [animeDetails, setAnimeDetails] = useState(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [auraColor, setAuraColor] = useState("#a855f7");
  const [isLiked, setIsLiked] = useState(false);
  const [isPro, setIsPro] = useState(false); 
  const [nameMeaning, setNameMeaning] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  

  const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;

  //  3D TILT
  const x = useMotionValue(0); const y = useMotionValue(0);
  const mouseX = useSpring(x, { stiffness: 150, damping: 15 }); const mouseY = useSpring(y, { stiffness: 150, damping: 15 });
  const rotateX = useTransform(mouseY, [-0.5, 0.5], ["7deg", "-7deg"]); const rotateY = useTransform(mouseX, [-0.5, 0.5], ["-7deg", "7deg"]);
  const handleMouseMove = (e) => { const rect = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - rect.left) / rect.width - 0.5); y.set((e.clientY - rect.top) / rect.height - 0.5); };
  const handleMouseLeave = () => { x.set(0); y.set(0); };

  if (!character) return null;
  const mainImage = activeImage || character.images?.jpg?.large_image_url || character.images?.jpg?.image_url || "https://placehold.co/600x800?text=No+Image";
  const animeTitle = character.anime?.[0]?.anime?.title || "Unknown Series";
  const japaneseVA = character.voices?.find(v => v.language === "Japanese");

  useEffect(() => {
    const determineColor = () => { if (CHARACTER_THEMES[character.name]) setAuraColor(CHARACTER_THEMES[character.name]); else setAuraColor(FALLBACK_COLORS[Math.floor(Math.random() * FALLBACK_COLORS.length)]); };
    determineColor();
    const fetchData = async () => {
      playSound('hover'); 
      if (character.anime?.[0]?.anime?.mal_id) { try { const res = await fetch(`https://api.jikan.moe/v4/anime/${character.anime[0].anime.mal_id}/full`); const json = await res.json(); setAnimeDetails(json.data); } catch (e) {} }
      try { await new Promise(r => setTimeout(r, 1000)); const picRes = await fetch(`https://api.jikan.moe/v4/characters/${character.mal_id}/pictures`); const picJson = await picRes.json(); if (picJson.data?.length > 0) setGallery(picJson.data); else setGallery(FALLBACK_GALLERY); } catch (e) { setGallery(FALLBACK_GALLERY); }
    };
    fetchData(); setActiveImage(null); setNameMeaning(null);
  }, [character]);

  const analyzeName = async () => {
    playSound('click'); if (nameMeaning) return; setAnalyzing(true);
    try { if (!GROQ_API_KEY || GROQ_API_KEY.includes("PASTE")) throw new Error("Demo"); const groq = new Groq({ apiKey: GROQ_API_KEY, dangerouslyAllowBrowser: true }); const completion = await groq.chat.completions.create({ messages: [{ role: "user", content: `Meaning of "${character.name}"?` }], model: "llama-3.1-8b-instant" }); setNameMeaning(completion.choices[0]?.message?.content); } catch (e) { setTimeout(() => setNameMeaning("Analysis requires API Key."), 500); } finally { setAnalyzing(false); }
  };
  const handleImageError = (e) => { e.target.src = "https://placehold.co/400x600/222/FFF?text=Image+N/A"; };

  return (
    <>
    {/*  PARTICLES */}
    <div className="fixed inset-0 z-[-1] overflow-hidden bg-black">
        <motion.img key={mainImage} initial={{ opacity: 0 }} animate={{ opacity: 0.3 }} transition={{ duration: 1 }} src={mainImage} onError={handleImageError} className="absolute inset-0 w-full h-full object-cover blur-[80px] scale-125 saturate-150" />
        <div className="absolute inset-0 bg-[#0a0a0a]/70" />
        {[...Array(15)].map((_, i) => (<motion.div key={i} initial={{ y: "100vh", x: Math.random() * window.innerWidth, opacity: 0 }} animate={{ y: "-10vh", opacity: [0, 0.5, 0] }} transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, delay: Math.random() * 5, ease: "linear" }} className="absolute w-2 h-2 rounded-full blur-sm" style={{ backgroundColor: auraColor, boxShadow: `0 0 10px ${auraColor}` }} />))}
    </div>

    <div className="relative w-full max-w-[1400px] p-4 md:p-6 h-[90vh] min-h-[700px] flex gap-6 z-10 perspective-1000">
        
        {/* SIDEBAR */}
        <div className="w-20 hidden lg:flex flex-col items-center gap-6 py-8 bg-white/5 backdrop-blur-2xl rounded-[2.5rem] border border-white/10 shadow-xl z-20">
            <div className="w-10 h-10 rounded-full border-2 border-white/20 flex items-center justify-center mb-4 overflow-hidden bg-black"><img src={character.images?.jpg?.image_url} onError={handleImageError} className="w-full h-full object-cover" /></div>
            <button onClick={() => window.location.reload()} onMouseEnter={() => playSound('hover')} className="p-3 bg-white/20 rounded-2xl cursor-pointer hover:scale-110 transition-transform"><Home size={20} color="white"/></button>
            <button onClick={() => { playSound('click'); setIsPro(!isPro); }} onMouseEnter={() => playSound('hover')} className={`p-3 rounded-2xl cursor-pointer hover:scale-110 transition-transform ${isPro ? 'bg-yellow-500/20' : 'hover:bg-white/10'}`}>{isPro ? <Crown size={20} className="text-yellow-500" /> : <Lock size={20} color="white" />}</button>
            <div className="flex-1" />
            <button onClick={() => { playSound('click'); setShowChat(true); }} onMouseEnter={() => playSound('hover')} className="p-3 rounded-2xl hover:bg-white/10 cursor-pointer relative group hover:scale-110 transition-transform"><div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse" /><MessageSquareQuote color="white" size={24} /></button>
        </div>

        {/*  HERO CARD */}
        <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} className="flex-1 relative rounded-[3rem] overflow-hidden group border border-white/10 shadow-2xl z-10 bg-black cursor-crosshair">
            <motion.img key={mainImage} initial={{ scale: 1.1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} src={mainImage} onError={handleImageError} className="w-full h-full object-cover pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-6 left-6 max-w-[60%] bg-black/40 backdrop-blur-xl rounded-[2rem] p-6 border border-white/10 flex flex-col gap-2 z-20 pointer-events-auto shadow-2xl" style={{ transform: "translateZ(50px)" }}>
                <div><p className="font-bold uppercase tracking-[0.2em] text-[10px] mb-1 opacity-80 text-purple-400">{animeTitle}</p><h1 className="text-4xl md:text-5xl font-black text-white leading-none uppercase italic">{character.name}</h1></div>
                <div className="flex items-center gap-3 mt-1"><button onMouseEnter={() => playSound('hover')} onClick={() => window.open(character.url, '_blank')} className="px-6 py-3 bg-white text-black font-black rounded-full flex items-center gap-2 cursor-pointer z-30 text-xs hover:scale-105 transition-transform">BIO <ArrowUpRight size={16}/></button>{isPro && <div className="px-3 py-1 bg-yellow-500/20 border border-yellow-500/50 rounded-full text-[10px] font-black text-yellow-500 flex items-center gap-1"><Crown size={10}/> PRO</div>}</div>
            </div>
            {/* Gallery */}
            <div className="absolute top-6 right-6 flex flex-col gap-3 z-50 p-3 bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-2xl transition-all hover:bg-black/60" style={{ transform: "translateZ(40px)" }}>
                <div className="flex items-center gap-2 mb-1 px-1"><GalleryIcon size={12} className="text-white/80"/> <span className="text-[10px] font-bold text-white/80 uppercase tracking-widest">Forms</span></div>
                <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">{gallery.map((img, i) => (<button key={i} onMouseEnter={() => playSound('hover')} onClick={() => { playSound('click'); setActiveImage(img.jpg.large_image_url); }} className="w-14 h-14 rounded-xl overflow-hidden border-2 border-white/20 hover:border-white transition-all cursor-pointer bg-black/50 shrink-0 hover:scale-110"><img src={img.jpg.image_url} onError={handleImageError} className="w-full h-full object-cover" /></button>))}</div>
            </div>
        </motion.div>

        {/*  WIDGETS */}
        <div className="w-[380px] hidden lg:flex flex-col gap-6 z-10">
            {/* Radar */}
            <div className="bg-white/5 backdrop-blur-2xl rounded-[2.5rem] p-6 border border-white/10 flex items-center justify-between shadow-lg z-20">
                <div><span className="text-[10px] font-bold text-white/50 uppercase tracking-widest flex items-center gap-2"><Activity size={10}/> POWER GRAPH</span><h3 className="text-2xl font-black text-white leading-tight mt-1">STATS</h3></div><RadarChart color={auraColor} />
            </div>
            {/* Meaning */}
            <div className="bg-white/5 backdrop-blur-2xl rounded-[2.5rem] p-6 border border-white/10 flex flex-col gap-4 shadow-lg z-20">
                <div className="flex justify-between items-center mb-2"><span className="text-[10px] font-bold text-white/50 uppercase tracking-widest flex items-center gap-2"><Sparkles size={10}/> MEANING</span>{!nameMeaning && (<button onClick={analyzeName} disabled={analyzing} className="text-[10px] font-black uppercase text-purple-400 cursor-pointer">{analyzing ? "..." : "REVEAL"}</button>)}</div>
                <div className="bg-black/20 rounded-2xl p-3 min-h-[60px] flex items-center">{nameMeaning ? (<p className="text-xs text-gray-300 italic">"{nameMeaning}"</p>) : (<p className="text-[10px] text-white/20 italic text-center w-full">Tap Reveal...</p>)}</div>
            </div>
            {/* VA */}
            <div className="flex-1 bg-white/5 backdrop-blur-2xl rounded-[2.5rem] p-6 border border-white/10 flex items-center gap-4 shadow-lg relative overflow-hidden">
                 {japaneseVA ? (<><img src={japaneseVA.person.images.jpg.image_url} onError={handleImageError} className="w-16 h-16 rounded-full object-cover border-2 border-purple-500 z-10" /><div className="z-10"><p className="text-white/50 font-bold uppercase text-[10px]">Voice (JP)</p><h3 className="text-xl font-black text-white">{japaneseVA.person.name}</h3></div></>) : <div className="w-full text-center text-white/30 text-xs font-bold">No Voice Data</div>}
            </div>
            {/* Trailer */}
            <div onClick={() => { playSound('click'); setShowTrailer(true); }} onMouseEnter={() => playSound('hover')} className="h-44 bg-black rounded-[2.5rem] overflow-hidden border border-white/10 cursor-pointer relative z-20 group">
                <img src={animeDetails?.trailer?.images?.maximum_image_url || mainImage} onError={handleImageError} className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-all" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
                <div className="absolute bottom-6 left-6 font-bold text-white flex items-center gap-2"><Play fill="white" size={16}/> Watch Trailer</div>
            </div>
        </div>
    </div>

    {/* DOCK */}
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#1a1a1a]/90 backdrop-blur-2xl rounded-[2.5rem] p-3 px-8 border border-white/10 flex gap-8 items-center shadow-2xl z-40">
        <button onClick={() => { playSound('click'); setIsLiked(!isLiked); }} onMouseEnter={() => playSound('hover')} className="flex flex-col items-center gap-1 cursor-pointer hover:scale-110 transition-transform"><Heart size={22} fill={isLiked ? "red" : "transparent"} color={isLiked ? "red" : "white"} /><span className="text-[10px] font-bold text-gray-400">Like</span></button>
        <div className="w-px h-8 bg-white/10" />
        <button onClick={() => { playSound('click'); setShowChat(true); }} onMouseEnter={() => playSound('hover')} className="flex flex-col items-center gap-1 cursor-pointer hover:scale-110 transition-transform"><MessageSquareQuote size={22} color="white" /><span className="text-[10px] font-bold text-gray-400">Chat</span></button>
    </div>

    <AnimatePresence>
        {showTrailer && animeDetails?.trailer?.embed_url && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4">
                <button onClick={() => setShowTrailer(false)} className="absolute top-8 right-8 p-3 bg-white/10 rounded-full text-white"><X size={24}/></button>
                <div className="w-full max-w-6xl aspect-video rounded-[2rem] overflow-hidden border border-white/20 shadow-2xl"><iframe src={`${animeDetails.trailer.embed_url}?autoplay=1`} title="Trailer" className="w-full h-full" allowFullScreen /></div>
            </motion.div>
        )}
        {showChat && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4">
                 <div className="w-full max-w-md h-[600px] bg-[#111] rounded-[2rem] border border-white/10 overflow-hidden flex flex-col shadow-[0_0_50px_rgba(168,85,247,0.3)]">
                    <div className="h-16 bg-[#1a1a1a] flex items-center justify-between px-6 border-b border-white/10"><span className="font-bold text-white">{character.name}</span><button onClick={() => setShowChat(false)} className="p-2 bg-white/10 rounded-full text-white"><X size={18}/></button></div>
                    <div className="flex-1"><InternalChat character={character} apiKey={GROQ_API_KEY} isPro={isPro} /></div>
                 </div>
            </motion.div>
        )}
    </AnimatePresence>
    </>
  );
};

export default AnimeWiki;