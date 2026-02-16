import React, { useState } from 'react';
import { Search, Swords, Loader2 } from 'lucide-react';
import Groq from "groq-sdk";

const BattleArena = ({ onBack }) => {
  const [fighter1, setFighter1] = useState(null);
  const [fighter2, setFighter2] = useState(null);
  const [query1, setQuery1] = useState('');
  const [query2, setQuery2] = useState('');
  const [loading, setLoading] = useState(false);
  const [battleResult, setBattleResult] = useState('');

  
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;


  // Helper to find a fighter
  const searchFighter = async (query, setFighter) => {
    if (!query) return;
    setLoading(true);
    
    try {
      // 1. Search to get the ID
      const searchRes = await fetch(`https://api.jikan.moe/v4/characters?q=${query}&limit=1`);
      const searchJson = await searchRes.json();
      
      if (searchJson.data?.length > 0) {
        const id = searchJson.data[0].mal_id;

        // 2. Fetch FULL Profile (The exact same API call as the main page)
        const fullRes = await fetch(`https://api.jikan.moe/v4/characters/${id}/full`);
        const fullJson = await fullRes.json();

        // 3. Set the HD data
        console.log("Loaded Fighter:", fullJson.data.name, fullJson.data.images.jpg.large_image_url);
        setFighter(fullJson.data); 
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startBattle = async () => {
    if (!fighter1 || !fighter2) return;
    setLoading(true);
    setBattleResult('');

    try {
      const groq = new Groq({ apiKey: GROQ_API_KEY, dangerouslyAllowBrowser: true });
      
      const prompt = `
        Simulate a battle between ${fighter1.name} and ${fighter2.name}.
        Rules:
        1. Write a short, intense battle scene (max 150 words).
        2. Describe the finishing move.
        3. Declare the winner in BOLD.
      `;

      const completion = await groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama-3.1-8b-instant",
        temperature: 0.8,
        max_tokens: 1024,
      });

      setBattleResult(completion.choices[0]?.message?.content);
    } catch (err) {
      setBattleResult("Error: API Key Issue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-6xl animate-fade-in-up flex flex-col items-center">
      
      <button onClick={onBack} className="mb-6 text-gray-500 hover:text-white self-start flex items-center gap-2">
        ← Back Home
      </button>
      
      <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-600 italic tracking-tighter mb-8 drop-shadow-lg">
        BATTLE ARENA
      </h1>

      <div className="flex flex-col md:flex-row items-center justify-center gap-8 w-full mb-8">
        
        {/* FIGHTER 1 */}
        <div className="w-full md:w-1/3 flex flex-col gap-4">
            <div className={`relative h-[400px] bg-neutral-900 rounded-2xl border-2 shadow-2xl overflow-hidden flex items-center justify-center transition-all ${fighter1 ? 'border-blue-500' : 'border-white/10'}`}>
                {fighter1 ? (
                    <img 
                        key={fighter1.mal_id} 
                        src={fighter1.images?.jpg?.large_image_url || fighter1.images?.jpg?.image_url} 
                        className="w-full h-full object-cover object-top" 
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <span className="text-neutral-800 font-black text-8xl">?</span>
                )}
                <div className="absolute bottom-0 w-full bg-black/80 backdrop-blur-md p-3 text-center border-t border-white/10">
                    <p className="text-blue-400 font-black tracking-widest uppercase text-sm">CHALLENGER 1</p>
                    {fighter1 && <p className="text-white font-bold text-lg">{fighter1.name}</p>}
                </div>
            </div>
            <div className="flex gap-2">
                <input 
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-colors" 
                    placeholder="Search Fighter..."
                    value={query1} onChange={e => setQuery1(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && searchFighter(query1, setFighter1)}
                />
                <button onClick={() => searchFighter(query1, setFighter1)} className="p-3 bg-blue-600 rounded-xl text-white"><Search size={20}/></button>
            </div>
        </div>

        {/* VS */}
        <div className="flex flex-col items-center justify-center relative z-10">
            <Swords className="w-16 h-16 text-white animate-pulse" />
            <button 
                onClick={startBattle}
                disabled={loading || !fighter1 || !fighter2}
                className="mt-6 px-10 py-4 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-black italic text-2xl rounded-full shadow-xl transition-all hover:scale-110 active:scale-95 disabled:opacity-50"
            >
                {loading ? <Loader2 className="animate-spin w-8 h-8"/> : "FIGHT!"}
            </button>
        </div>

        {/* FIGHTER 2 */}
        <div className="w-full md:w-1/3 flex flex-col gap-4">
            <div className={`relative h-[400px] bg-neutral-900 rounded-2xl border-2 shadow-2xl overflow-hidden flex items-center justify-center transition-all ${fighter2 ? 'border-red-500' : 'border-white/10'}`}>
                {fighter2 ? (
                    <img 
                        key={fighter2.mal_id} 
                        src={fighter2.images?.jpg?.large_image_url || fighter2.images?.jpg?.image_url} 
                        className="w-full h-full object-cover object-top" 
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <span className="text-neutral-800 font-black text-8xl">?</span>
                )}
                <div className="absolute bottom-0 w-full bg-black/80 backdrop-blur-md p-3 text-center border-t border-white/10">
                    <p className="text-red-400 font-black tracking-widest uppercase text-sm">CHALLENGER 2</p>
                    {fighter2 && <p className="text-white font-bold text-lg">{fighter2.name}</p>}
                </div>
            </div>
            <div className="flex gap-2">
                <input 
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-red-500 transition-colors" 
                    placeholder="Search Fighter..."
                    value={query2} onChange={e => setQuery2(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && searchFighter(query2, setFighter2)}
                />
                <button onClick={() => searchFighter(query2, setFighter2)} className="p-3 bg-red-600 rounded-xl text-white"><Search size={20}/></button>
            </div>
        </div>
      </div>

      {battleResult && (
          <div className="w-full max-w-3xl p-8 bg-[#0a0a0a] border border-white/10 rounded-3xl shadow-2xl animate-fade-in-up relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-white to-red-500" />
              <h3 className="text-2xl font-bold text-yellow-500 mb-6 flex items-center gap-2 uppercase tracking-wider">
                  <Swords size={24}/> Battle Report
              </h3>
              <p className="text-gray-300 leading-relaxed whitespace-pre-line text-lg font-medium">
                  {battleResult}
              </p>
          </div>
      )}

    </div>
  );
};

export default BattleArena;