import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Save, User, Palette, Zap, Trash2, Wand2, Loader2 } from 'lucide-react';

// FAKE COMMUNITY DATA
const MOCK_COMMUNITY = [
    { id: 991, name: "Shadow Kaito", color: "#8b5cf6", bio: "A rogue ninja who controls shadows.", stats: { str: 80, spd: 95, iq: 90 }, image: "https://placehold.co/400x600/1a1a1a/8b5cf6?text=Kaito" },
    { id: 992, name: "Blaze Rina", color: "#ef4444", bio: "Fire mage seeking the eternal flame.", stats: { str: 95, spd: 70, iq: 80 }, image: "https://placehold.co/400x600/1a1a1a/ef4444?text=Rina" },
];

const CharacterCreator = () => {
    // PASTE YOUR HUGGING FACE TOKEN HERE (Make sure it stays inside the quotes)
    const hfToken = import.meta.env.VITE_HF_TOKEN;

    const [myCreations, setMyCreations] = useState([]);
    const [generatingImg, setGeneratingImg] = useState(false);

    // Form State
    const [form, setForm] = useState({
        name: "",
        bio: "",
        color: "#22c55e", 
        image: "",
        stats: { str: 50, spd: 50, iq: 50, dur: 50, pot: 50 }
    });

    useEffect(() => {
        const saved = localStorage.getItem('my_ocs');
        if (saved) setMyCreations(JSON.parse(saved));
    }, []);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleStatChange = (stat, val) => {
        setForm({ ...form, stats: { ...form.stats, [stat]: val } });
    };

    // AI IMAGE GENERATOR (FIXED & ROBUST)
    const generateAIImage = async () => {
        // 1. Validation
        if (!form.bio && !form.name) return alert("Please write a Name or Bio first!");
        
        // Check for placeholder key
        if (!hfToken || hfToken.includes("hf_xxxx")) {
            alert("Missing API Key! Please paste your Hugging Face token in the code.");
            return;
        }
        
        setGeneratingImg(true);

        try {
            const prompt = `anime style character, ${form.name}, ${form.bio}, masterpiece, best quality, 8k, vibrant colors, solo, character design sheet, white background`;

            // 2. Define the API Call Function
            const query = async (data) => {
                try {
                    const response = await fetch(
                        "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0",
                        {
                            headers: { 
                                Authorization: `Bearer ${hfToken}`,
                                "Content-Type": "application/json",
                            },
                            method: "POST",
                            body: JSON.stringify(data),
                        }
                    );

                    // Handle API Errors safely
                    if (!response.ok) {
                        const errorText = await response.text();
                        try {
                            // Try to parse JSON error (e.g. "Model loading")
                            const errorJson = JSON.parse(errorText);
                            throw new Error(JSON.stringify(errorJson));
                        } catch (e) {
                            // If not JSON, throw the text error
                            throw new Error(errorText || `API Error: ${response.status}`);
                        }
                    }
                    
                    return await response.blob();

                } catch (err) {
                    throw new Error(err.message);
                }
            };

            // 3. Execute with Retry Logic
            let blob;
            let attempts = 0;
            const maxAttempts = 5;

            while (!blob && attempts < maxAttempts) {
                try {
                    blob = await query({ inputs: prompt });
                } catch (err) {
                    // Check if it's a JSON error (like "Model is loading")
                    let errorObj = null;
                    try { errorObj = JSON.parse(err.message); } catch (e) { /* Not JSON */ }

                    if (errorObj && errorObj.error && errorObj.error.includes("loading")) {
                        const waitTime = errorObj.estimated_time || 5;
                        console.log(`Model loading... waiting ${Math.floor(waitTime)}s`);
                        // This await requires the function to be 'async'
                        await new Promise(r => setTimeout(r, (waitTime * 1000) + 1000));
                        attempts++;
                    } else {
                        // If it's a real error (like Failed to fetch), stop trying
                        throw err;
                    }
                }
            }

            if (!blob) throw new Error("Failed to generate image.");

            // 4. Success!
            const imageUrl = URL.createObjectURL(blob);
            setForm({ ...form, image: imageUrl });

        } catch (error) {
            console.error("Generation Error:", error);
            if (error.message.includes("Failed to fetch")) {
                alert("Network Error: Could not connect to Hugging Face. Check your internet or API Key.");
            } else {
                alert("AI Error: " + error.message);
            }
        } finally {
            setGeneratingImg(false);
        }
    };

    const saveCharacter = () => {
        if (!form.name) return alert("Give your character a name!");
        const newChar = { ...form, id: Date.now() }; 
        const updated = [newChar, ...myCreations];
        setMyCreations(updated);
        localStorage.setItem('my_ocs', JSON.stringify(updated));
        alert("Character Created! Scroll down to see it.");
    };

    const deleteChar = (id) => {
        const updated = myCreations.filter(c => c.id !== id);
        setMyCreations(updated);
        localStorage.setItem('my_ocs', JSON.stringify(updated));
    };

    return (
        <div className="w-full max-w-6xl mx-auto p-4 md:p-8 text-white">
            
            {/* HEADER */}
            <div className="mb-12 text-center relative">
                <h1 className="text-5xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                    OC Factory
                </h1>
                <p className="text-gray-400 font-bold">Create your own Original Character with AI</p>
            </div>

            <div className="flex flex-col lg:flex-row gap-12">
                
                {/* 📝 LEFT: EDITOR FORM */}
                <div className="w-full lg:w-1/2 space-y-6 bg-white/5 p-8 rounded-3xl border border-white/10 backdrop-blur-sm">
                    <h2 className="text-2xl font-bold flex items-center gap-2"><User className="text-blue-400"/> Character Details</h2>
                    
                    {/* Name */}
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Name</label>
                        <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Omega Ryze" className="w-full bg-black/50 border border-white/20 rounded-xl p-3 text-white focus:border-blue-500 outline-none font-bold" />
                    </div>

                    {/* Bio */}
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Lore / Description (Used for AI Art)</label>
                        <textarea name="bio" value={form.bio} onChange={handleChange} rows="3" placeholder="e.g. A cybernetic samurai with neon blue armor and a glowing katana..." className="w-full bg-black/50 border border-white/20 rounded-xl p-3 text-sm text-gray-300 focus:border-blue-500 outline-none" />
                    </div>

                    {/* ✨ IMAGE GENERATOR SECTION */}
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Character Appearance</label>
                        <div className="flex gap-2">
                            <input 
                                name="image" 
                                value={form.image} 
                                onChange={handleChange} 
                                placeholder="Paste URL or Click Generate ->" 
                                className="flex-1 bg-black/50 border border-white/20 rounded-xl p-3 text-sm text-gray-300 focus:border-blue-500 outline-none" 
                            />
                            <button 
                                onClick={generateAIImage}
                                disabled={generatingImg}
                                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl font-bold text-white hover:brightness-110 transition-all flex items-center gap-2 disabled:opacity-50"
                            >
                                {generatingImg ? <Loader2 className="animate-spin" size={18}/> : <Wand2 size={18}/>}
                                {generatingImg ? "PAINTING..." : "GENERATE"}
                            </button>
                        </div>
                        <p className="text-[10px] text-gray-500 mt-1 italic">*Pro Tip: Describe hair color, eyes, and clothing in the Lore box for best results.</p>
                    </div>

                    {/* Color Picker */}
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2"><Palette size={14}/> Aura Color</label>
                        <div className="flex gap-3">
                            {['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'].map(c => (
                                <button 
                                    key={c} 
                                    onClick={() => setForm({...form, color: c})}
                                    className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${form.color === c ? 'border-white scale-110' : 'border-transparent'}`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Stats Sliders */}
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-4 flex items-center gap-2"><Zap size={14}/> Battle Stats (0-100)</label>
                        <div className="grid grid-cols-2 gap-4">
                            {Object.entries(form.stats).map(([key, val]) => (
                                <div key={key}>
                                    <div className="flex justify-between text-xs font-bold uppercase mb-1">
                                        <span>{key}</span> <span style={{ color: form.color }}>{val}</span>
                                    </div>
                                    <input 
                                        type="range" min="0" max="100" 
                                        value={val} 
                                        onChange={(e) => handleStatChange(key, parseInt(e.target.value))}
                                        className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-white"
                                        style={{ accentColor: form.color }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Save Button */}
                    <button onClick={saveCharacter} className="w-full py-4 rounded-xl font-bold text-black text-lg hover:brightness-110 transition-all active:scale-95 shadow-lg" style={{ backgroundColor: form.color }}>
                        <Save className="inline-block mr-2 w-5 h-5" /> SAVE CHARACTER
                    </button>
                </div>

                {/* 🖼️ RIGHT: LIVE PREVIEW CARD */}
                <div className="w-full lg:w-1/2 flex flex-col items-center justify-center sticky top-24">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-4 tracking-widest">Live Preview</p>
                    
                    <motion.div 
                        key={form.color} 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="relative w-full max-w-sm bg-[#0a0a0a] rounded-[2rem] overflow-hidden border-2 shadow-2xl transition-all duration-500"
                        style={{ borderColor: form.color, boxShadow: `0 0 40px -10px ${form.color}40` }}
                    >
                        {/* Image Area */}
                        <div className="h-[400px] bg-black relative group overflow-hidden">
                            {generatingImg && (
                                <div className="absolute inset-0 z-20 bg-black/80 flex flex-col items-center justify-center text-white">
                                    <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-2" />
                                    <p className="text-xs font-bold animate-pulse">AI IS DRAWING...</p>
                                </div>
                            )}
                            <img 
                                src={form.image || `https://placehold.co/400x600/1a1a1a/cccccc?text=${form.name || "No+Image"}`} 
                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent" />
                            <h2 className="absolute bottom-4 left-4 text-4xl font-black text-white uppercase italic leading-none drop-shadow-lg">{form.name || "NAME"}</h2>
                        </div>

                        {/* Content Area */}
                        <div className="p-6 space-y-4">
                            <div className="flex gap-2 mb-2">
                                <div className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-white border border-white/5">OC / Custom</div>
                                <div className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-white border border-white/5" style={{ color: form.color }}>Verified</div>
                            </div>
                            
                            <p className="text-sm text-gray-400 leading-relaxed min-h-[60px]">{form.bio || "No biography written yet..."}</p>

                            {/* Stat Bars */}
                            <div className="space-y-2 pt-2">
                                {Object.entries(form.stats).slice(0, 3).map(([key, val]) => (
                                    <div key={key} className="flex items-center gap-3">
                                        <span className="text-xs font-bold text-gray-500 uppercase w-8">{key}</span>
                                        <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                            <div className="h-full rounded-full" style={{ width: `${val}%`, backgroundColor: form.color }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* 🌍 COMMUNITY GALLERY */}
            <div className="mt-20 border-t border-white/10 pt-10">
                <h2 className="text-3xl font-black mb-8 flex items-center gap-3">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">COMMUNITY CREATIONS</span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* User's Creations */}
                    {myCreations.map((char) => (
                        <div key={char.id} className="bg-white/5 rounded-2xl p-4 border border-white/10 hover:border-white/30 transition-all group relative">
                             <div className="flex items-center gap-4">
                                <img src={char.image || "https://placehold.co/100x100"} className="w-16 h-16 rounded-xl object-cover bg-black" />
                                <div>
                                    <h3 className="font-bold text-white text-lg">{char.name}</h3>
                                    <p className="text-xs text-gray-400">Creator: You</p>
                                </div>
                             </div>
                             <div className="mt-4 flex gap-2">
                                <button className="flex-1 py-2 rounded-lg bg-white/10 text-xs font-bold hover:bg-white/20">VIEW</button>
                                <button onClick={() => deleteChar(char.id)} className="p-2 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white"><Trash2 size={16}/></button>
                             </div>
                        </div>
                    ))}
                    
                    {/* Fake Community Data */}
                    {MOCK_COMMUNITY.map((char) => (
                        <div key={char.id} className="bg-black/40 rounded-2xl p-4 border border-white/5 opacity-70 hover:opacity-100 transition-all">
                             <div className="flex items-center gap-4">
                                <img src={char.image} className="w-16 h-16 rounded-xl object-cover bg-black" />
                                <div>
                                    <h3 className="font-bold text-white text-lg">{char.name}</h3>
                                    <p className="text-xs text-gray-400">Creator: @User{char.id}</p>
                                </div>
                             </div>
                             <div className="mt-4">
                                <button className="w-full py-2 rounded-lg bg-white/5 text-xs font-bold text-gray-500 cursor-not-allowed">COMMUNITY (READ ONLY)</button>
                             </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default CharacterCreator;