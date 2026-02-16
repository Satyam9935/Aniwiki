import React, { useState } from 'react';
import { Sparkles, Send, Loader2, RefreshCw } from 'lucide-react';
import Groq from "groq-sdk";

const PersonalityQuiz = ({ onBack }) => {
  const [step, setStep] = useState('intro'); // intro, question, analyzing, result
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;

  // The 3 Psychological Questions
  const questions = [
    "It's Saturday night. Your friends cancel plans last minute. How do you honestly react?",
    "You find a mysterious book on the ground that grants one wish. What do you write in it?",
    "If you had to fight a dragon, what weapon (or strategy) would you choose?"
  ];

  const handleStart = () => {
    setStep('question');
    setCurrentQuestion(0);
    setAnswers([]);
    setInput('');
    setResult(null);
  };

  const handleAnswer = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newAnswers = [...answers, input];
    setAnswers(newAnswers);
    setInput('');

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    } else {
      analyzeSoul(newAnswers);
    }
  };

  const analyzeSoul = async (finalAnswers) => {
    setStep('analyzing');
    setLoading(true);

    try {
      const groq = new Groq({ apiKey: GROQ_API_KEY, dangerouslyAllowBrowser: true });
      
      const prompt = `
        Based on these 3 answers, match the user to ONE specific Anime Character.
        
        Q1: ${questions[0]} -> A: ${finalAnswers[0]}
        Q2: ${questions[1]} -> A: ${finalAnswers[1]}
        Q3: ${questions[2]} -> A: ${finalAnswers[2]}
        
        Task:
        1. Analyze their personality (brave, lazy, smart, evil?).
        2. Pick the PERFECT anime character match.
        3. Explain WHY in 2 sentences.
        
        Output Format JSON ONLY:
        {
          "character_name": "Name",
          "anime_name": "Series",
          "analysis": "You are [Name] because..."
        }
      `;

      const completion = await groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama-3.1-8b-instant",
        temperature: 0.7,
        response_format: { type: "json_object" }
      });

      // Cleanup JSON (sometimes AI adds markdown backticks)
      let cleanJson = completion.choices[0]?.message?.content;
      cleanJson = cleanJson.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const jsonResult = JSON.parse(cleanJson);
      
      // Fetch the character's real image from Jikan
      const searchRes = await fetch(`https://api.jikan.moe/v4/characters?q=${jsonResult.character_name}&limit=1`);
      const searchJson = await searchRes.json();
      
      const characterData = searchJson.data?.[0];

      const finalResult = {
        ...jsonResult,
        image: characterData?.images?.jpg?.large_image_url || characterData?.images?.jpg?.image_url || null
      };

      setResult(finalResult);
      setStep('result');

    } catch (err) {
      console.error(err);
      alert("The Spirit Realm is busy. Please try again!");
      setStep('intro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl animate-fade-in-up flex flex-col items-center min-h-[500px] justify-center text-center p-4">
      
      <button onClick={onBack} className="self-start text-gray-500 hover:text-white flex items-center gap-2 mb-8">
        ← Back Home
      </button>

      {/* STEP 1: INTRO */}
      {step === 'intro' && (
        <div className="space-y-8">
          <div className="w-24 h-24 bg-purple-600 rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-purple-500/50 animate-bounce-slow">
            <Sparkles className="w-12 h-12 text-white" />
          </div>
          <div>
            <h1 className="text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 mb-4">
                SOUL SCANNER
            </h1>
            <p className="text-xl text-gray-400 max-w-md mx-auto leading-relaxed">
                Answer 3 psychological questions, and the AI will reveal which anime character lives inside your soul.
            </p>
          </div>
          <button 
            onClick={handleStart}
            className="px-10 py-4 bg-white text-black font-black text-xl rounded-full hover:scale-110 transition-transform hover:bg-purple-400 hover:text-white shadow-xl"
          >
            Start Quiz
          </button>
        </div>
      )}

      {/* STEP 2: QUESTIONS */}
      {step === 'question' && (
        <div className="w-full max-w-xl space-y-8">
          <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">
             <span>Question {currentQuestion + 1} of 3</span>
             <span>Identity Loading...</span>
          </div>
          <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
             <div 
               className="h-full bg-purple-500 transition-all duration-500" 
               style={{ width: `${((currentQuestion + 1) / 3) * 100}%` }} 
             />
          </div>

          <h2 className="text-3xl font-bold text-white leading-tight">
            {questions[currentQuestion]}
          </h2>

          <form onSubmit={handleAnswer} className="relative mt-8">
            <input 
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your honest answer..."
              className="w-full bg-transparent border-b-2 border-white/20 py-4 text-xl text-white placeholder:text-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
            />
            <button 
              type="submit" 
              disabled={!input.trim()}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-purple-500 hover:text-white disabled:opacity-50 transition-colors"
            >
              <Send className="w-6 h-6" />
            </button>
          </form>
        </div>
      )}

      {/* STEP 3: ANALYZING */}
      {step === 'analyzing' && (
        <div className="space-y-6">
          <Loader2 className="w-16 h-16 text-purple-500 animate-spin mx-auto" />
          <h2 className="text-2xl font-bold text-white animate-pulse">Consulting the Anime Gods...</h2>
        </div>
      )}

      {/* STEP 4: RESULT */}
      {step === 'result' && result && (
        <div className="w-full bg-[#0a0a0a] border border-white/10 rounded-[2rem] overflow-hidden shadow-2xl animate-fade-in-up">
          <div className="relative h-72 bg-purple-900">
             {result.image ? (
                <img src={result.image} className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
             ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-800 to-black" />
             )}
             <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent" />
             
             <div className="absolute bottom-6 left-6 text-left">
                <p className="text-purple-400 font-bold uppercase tracking-widest text-sm mb-2">Your Soul Match</p>
                <h1 className="text-5xl md:text-6xl font-black text-white leading-none">{result.character_name}</h1>
                <p className="text-gray-400 text-xl font-medium mt-1">{result.anime_name}</p>
             </div>
          </div>

          <div className="p-8 text-left space-y-8">
            <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-xl text-gray-200 leading-relaxed italic">
                  "{result.analysis}"
                </p>
            </div>
            
            <button 
              onClick={handleStart}
              className="w-full py-4 bg-white text-black font-bold text-lg rounded-xl hover:bg-purple-500 hover:text-white transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5" /> Retake Quiz
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default PersonalityQuiz;