import React, { useState, useEffect } from "react";
import { Search, Sparkles, ArrowRight, Quote } from "lucide-react";
import { motion } from "framer-motion";
import AnimeWiki from "./components/AnimeWiki";

// 🌟 RELIABLE HERO IMAGES (Fixed Links)
const HEROES = [
    { name: "Eren Yeager", image: "https://cdn.myanimelist.net/images/characters/10/216895.jpg", quote: "Tatakae!", color: "#166534" },
    { name: "Satoru Gojo", image: "https://cdn.myanimelist.net/images/characters/16/427601.jpg", quote: "I alone am the honored one.", color: "#3b82f6" },
    { name: "Roronoa Zoro", image: "https://cdn.myanimelist.net/images/characters/3/100534.jpg", quote: "Nothing happened.", color: "#22c55e" },
    { name: "Tanjiro Kamado", image: "https://cdn.myanimelist.net/images/characters/9/310307.jpg", quote: "No matter how many people you may lose, you have no choice but to go on living.", color: "#06b6d4" },
];

const App = () => {
  const [characterName, setCharacterName] = useState("");
  const [characterData, setCharacterData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [hero, setHero] = useState(HEROES[0]);

  useEffect(() => { setHero(HEROES[Math.floor(Math.random() * HEROES.length)]); }, []);

  const fetchCharacter = async (name) => {
    setLoading(true);
    setError(null);
    setHasSearched(true); 
    try {
      const response = await fetch(`https://api.jikan.moe/v4/characters?q=${name}&limit=1&order_by=favorites&sort=desc`);
      const data = await response.json();
      if (data.data && data.data.length > 0) {
        // Wait 500ms to be nice to API
        await new Promise(r => setTimeout(r, 500));
        const fullRes = await fetch(`https://api.jikan.moe/v4/characters/${data.data[0].mal_id}/full`);
        const fullData = await fullRes.json();
        setCharacterData(fullData.data);
      } else {
        setError("Character not found.");
        setCharacterData(null);
      }
    } catch (err) {
      setError("Network error.");
    }
    setLoading(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (characterName.trim()) fetchCharacter(characterName);
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white font-sans selection:bg-purple-500 selection:text-white pb-20 overflow-x-hidden flex flex-col items-center relative">
      
      {!hasSearched && (
        <div className="absolute inset-0 z-0 overflow-hidden">
            <div className="absolute inset-0 bg-black/60 z-10" />
            <motion.img 
                key={hero.image}
                initial={{ scale: 1.1, opacity: 0 }} 
                animate={{ scale: 1, opacity: 0.5 }} 
                transition={{ duration: 1.5 }} 
                src={hero.image} 
                className="w-full h-full object-cover blur-sm" 
            />
        </div>
      )}

      <div className={`w-full z-50 flex flex-col items-center transition-all duration-700 ${hasSearched ? 'sticky top-0 py-4 bg-[#050505]/80 backdrop-blur-xl border-b border-white/5 shadow-2xl' : 'mt-[20vh] bg-transparent'}`}>
        <div className={`w-full max-w-5xl px-4 flex flex-col items-center transition-all duration-700 ${hasSearched ? 'flex-row justify-between gap-4' : ''}`}>
            <div className={`text-center relative group transition-all duration-700 ${hasSearched ? 'text-left mb-0' : 'mb-8'}`}>
                <h1 className={`font-black tracking-tighter italic drop-shadow-2xl cursor-default transition-all duration-700 ${hasSearched ? 'text-2xl' : 'text-6xl md:text-8xl'}`}>ANIME<span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500">WIKI</span>.AI</h1>
            </div>
            <form onSubmit={handleSearch} className={`relative group z-50 transition-all duration-700 ${hasSearched ? 'w-full max-w-md' : 'w-full max-w-lg'}`}>
                <div className="relative flex items-center bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-2 shadow-2xl transition-transform duration-300 focus-within:scale-105">
                    <Search className="ml-4 text-gray-400 w-5 h-5" />
                    <input type="text" value={characterName} onChange={(e) => setCharacterName(e.target.value)} placeholder="Search..." className="w-full bg-transparent text-white px-4 py-2 outline-none font-bold placeholder-gray-500 text-lg" />
                    <button type="submit" className="bg-white text-black rounded-xl font-bold px-4 py-2 hover:bg-purple-500 hover:text-white transition-all">GO</button>
                </div>
            </form>
        </div>
        
        {!hasSearched && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-12 w-full max-w-5xl px-6 flex flex-col items-start relative z-20">
                <h2 className="text-5xl md:text-7xl font-black uppercase leading-none mb-4 drop-shadow-2xl">{hero.name}</h2>
                <div className="max-w-2xl text-lg md:text-xl text-gray-200 font-medium italic mb-8 border-l-4 border-white/50 pl-6"><Quote size={20} className="inline-block mb-2 opacity-50 mr-2"/>"{hero.quote}"</div>
                <button onClick={() => { setCharacterName(hero.name); fetchCharacter(hero.name); }} className="group flex items-center gap-3 px-8 py-4 bg-white text-black rounded-full font-black text-lg hover:bg-purple-500 hover:text-white transition-all">VIEW PROFILE <ArrowRight className="group-hover:translate-x-1 transition-transform" /></button>
            </motion.div>
        )}
      </div>

      <div className="w-full max-w-6xl px-4 flex flex-col items-center relative z-10 mt-6">
        {loading && <div className="flex flex-col items-center animate-pulse mt-12"><Sparkles className="text-purple-500 w-8 h-8 mb-4 animate-spin" /><p className="text-purple-400 font-bold tracking-widest text-xs">SUMMONING...</p></div>}
        {error && <div className="text-red-500 font-bold mt-8">{error}</div>}
        {!loading && !error && characterData && <AnimeWiki character={characterData} />}
      </div>
    </div>
  );
};

export default App;