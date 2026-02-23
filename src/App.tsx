/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { Shirt, Cloud, User, Sparkles, Loader2, RefreshCw, ChevronRight, ChevronLeft, ArrowRight, ArrowLeft } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Type } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface OutfitOption {
  title: string;
  description: string;
  imageUrl?: string;
  isGeneratingImage?: boolean;
}

const OCCASIONS = ['Casual', 'Office', 'Party', 'Date Night', 'Gym', 'Wedding'];
const WEATHER = ['Hot', 'Cold', 'Rainy', 'Mild', 'Snowy'];
const GENDERS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];
const SIZES = ['Small', 'Medium', 'Large', 'Extra Large'];

export default function App() {
  const [step, setStep] = useState(0); // 0: Welcome, 1: Occasion, 2: Weather, 3: Gender, 4: Size, 5: Results
  const [occasion, setOccasion] = useState('');
  const [weather, setWeather] = useState('');
  const [gender, setGender] = useState('');
  const [size, setSize] = useState('');
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<OutfitOption[]>([]);
  const [error, setError] = useState<string | null>(null);

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const generateOutfit = async () => {
    setStep(5);
    setLoading(true);
    setError(null);
    setOptions([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = "gemini-3-flash-preview";
      
      const prompt = `You are a professional fashion stylist. Generate 3 distinct and personalized outfit options for:
- Occasion: ${occasion}
- Weather: ${weather}
- Gender: ${gender || 'Not specified'}
- Size/Fit Preference: ${size || 'Standard'}

Instructions:
1. Provide 3 unique outfit options.
2. For each option, include a catchy title and a detailed description with:
   - Top, Bottom, Footwear, Accessories
   - Recommended colors and fabric suggestions.
   - Specific fit advice for a ${size || 'Standard'} size.
3. Keep descriptions practical, stylish, and modern.
4. Use markdown for the description (bullet points).
5. Keep each description under 100 words.`;

      const response = await ai.models.generateContent({
        model,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Catchy title for the outfit" },
                description: { type: Type.STRING, description: "Detailed markdown description of the outfit" },
                imagePrompt: { type: Type.STRING, description: "A detailed prompt for an image generation model to visualize this specific outfit on a model" }
              },
              required: ["title", "description", "imagePrompt"]
            }
          }
        }
      });

      const rawJson = response.text;
      if (!rawJson) throw new Error("No response from AI");
      
      const generatedOptions = JSON.parse(rawJson) as any[];
      const initialOptions: OutfitOption[] = generatedOptions.map(opt => ({
        title: opt.title,
        description: opt.description,
        isGeneratingImage: true
      }));

      setOptions(initialOptions);
      setLoading(false);

      // Generate images for each option
      for (let i = 0; i < generatedOptions.length; i++) {
        try {
          const imageResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
              parts: [
                {
                  text: `A high-quality, professional fashion photography shot of a ${gender || 'person'} (size ${size || 'medium'}) wearing this outfit: ${generatedOptions[i].imagePrompt}. The setting is ${occasion} and the weather is ${weather}. Professional lighting, 4k resolution, editorial style.`,
                },
              ],
            },
            config: {
              imageConfig: {
                aspectRatio: "3:4",
              },
            },
          });

          let url = "";
          for (const part of imageResponse.candidates[0].content.parts) {
            if (part.inlineData) {
              url = `data:image/png;base64,${part.inlineData.data}`;
              break;
            }
          }

          setOptions(prev => prev.map((opt, idx) => 
            idx === i ? { ...opt, imageUrl: url, isGeneratingImage: false } : opt
          ));
        } catch (imgErr) {
          console.error(`Image generation failed for option ${i}:`, imgErr);
          setOptions(prev => prev.map((opt, idx) => 
            idx === i ? { ...opt, isGeneratingImage: false } : opt
          ));
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to generate recommendations. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-black selection:text-white overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-6 py-12 md:py-24">
        {/* Header */}
        <header className="mb-16 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-light tracking-tighter mb-4 cursor-pointer"
            onClick={() => setStep(0)}
          >
            Vogue<span className="font-bold italic">AI</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            className="text-muted-foreground uppercase tracking-widest text-xs font-medium opacity-60"
          >
            Professional AI Fashion Stylist
          </motion.p>
        </header>

        <main className="relative min-h-[600px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.section
                key="welcome"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="max-w-2xl mx-auto text-center space-y-8 py-12"
              >
                <div className="w-24 h-24 bg-black text-white rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-black/10">
                  <Shirt size={40} />
                </div>
                <h2 className="text-4xl md:text-5xl font-light tracking-tight leading-tight">
                  Your personal stylist, <br />
                  <span className="font-medium italic">reimagined.</span>
                </h2>
                <p className="text-lg text-black/40 max-w-md mx-auto leading-relaxed">
                  Discover curated outfit recommendations tailored to your occasion, weather, and personal style.
                </p>
                <button
                  onClick={nextStep}
                  className="group bg-black text-white px-10 py-5 rounded-full font-medium flex items-center gap-3 mx-auto hover:bg-black/90 transition-all active:scale-[0.98] shadow-lg shadow-black/10"
                >
                  Start Styling
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.section>
            )}

            {step === 1 && (
              <motion.section
                key="occasion"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="max-w-3xl mx-auto space-y-12"
              >
                <div className="text-center space-y-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-30">Step 01 / 04</p>
                  <h2 className="text-4xl font-light tracking-tight">What's the occasion?</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {OCCASIONS.map((o) => (
                    <button
                      key={o}
                      onClick={() => { setOccasion(o); nextStep(); }}
                      className={cn(
                        "p-8 text-lg rounded-[32px] border-2 transition-all duration-300 text-left flex flex-col justify-between h-40",
                        occasion === o 
                          ? "bg-black text-white border-black shadow-xl shadow-black/10 scale-[1.02]" 
                          : "bg-white border-black/5 hover:border-black/20 hover:bg-black/[0.02]"
                      )}
                    >
                      <span className="opacity-40 text-xs font-bold uppercase tracking-widest">Select</span>
                      <span className="font-medium">{o}</span>
                    </button>
                  ))}
                </div>
                <div className="flex justify-center pt-8">
                  <button onClick={prevStep} className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold opacity-30 hover:opacity-100 transition-opacity">
                    <ArrowLeft size={14} /> Back
                  </button>
                </div>
              </motion.section>
            )}

            {step === 2 && (
              <motion.section
                key="weather"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="max-w-3xl mx-auto space-y-12"
              >
                <div className="text-center space-y-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-30">Step 02 / 04</p>
                  <h2 className="text-4xl font-light tracking-tight">How's the weather?</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {WEATHER.map((w) => (
                    <button
                      key={w}
                      onClick={() => { setWeather(w); nextStep(); }}
                      className={cn(
                        "p-8 text-lg rounded-[32px] border-2 transition-all duration-300 text-left flex flex-col justify-between h-40",
                        weather === w 
                          ? "bg-black text-white border-black shadow-xl shadow-black/10 scale-[1.02]" 
                          : "bg-white border-black/5 hover:border-black/20 hover:bg-black/[0.02]"
                      )}
                    >
                      <span className="opacity-40 text-xs font-bold uppercase tracking-widest">Select</span>
                      <span className="font-medium">{w}</span>
                    </button>
                  ))}
                </div>
                <div className="flex justify-center pt-8">
                  <button onClick={prevStep} className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold opacity-30 hover:opacity-100 transition-opacity">
                    <ArrowLeft size={14} /> Back
                  </button>
                </div>
              </motion.section>
            )}

            {step === 3 && (
              <motion.section
                key="gender"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="max-w-3xl mx-auto space-y-12"
              >
                <div className="text-center space-y-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-30">Step 03 / 04</p>
                  <h2 className="text-4xl font-light tracking-tight">Identify your style.</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {GENDERS.map((g) => (
                    <button
                      key={g}
                      onClick={() => { setGender(g); nextStep(); }}
                      className={cn(
                        "p-8 text-lg rounded-[32px] border-2 transition-all duration-300 text-left flex flex-col justify-between h-32",
                        gender === g 
                          ? "bg-black text-white border-black shadow-xl shadow-black/10 scale-[1.02]" 
                          : "bg-white border-black/5 hover:border-black/20 hover:bg-black/[0.02]"
                      )}
                    >
                      <span className="opacity-40 text-xs font-bold uppercase tracking-widest">Select</span>
                      <span className="font-medium">{g}</span>
                    </button>
                  ))}
                </div>
                <div className="flex justify-center pt-8">
                  <button onClick={prevStep} className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold opacity-30 hover:opacity-100 transition-opacity">
                    <ArrowLeft size={14} /> Back
                  </button>
                </div>
              </motion.section>
            )}

            {step === 4 && (
              <motion.section
                key="size"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="max-w-3xl mx-auto space-y-12"
              >
                <div className="text-center space-y-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-30">Step 04 / 04</p>
                  <h2 className="text-4xl font-light tracking-tight">Choose your fit.</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {SIZES.map((s) => (
                    <button
                      key={s}
                      onClick={() => { setSize(s); generateOutfit(); }}
                      className={cn(
                        "p-8 text-lg rounded-[32px] border-2 transition-all duration-300 text-left flex flex-col justify-between h-32",
                        size === s 
                          ? "bg-black text-white border-black shadow-xl shadow-black/10 scale-[1.02]" 
                          : "bg-white border-black/5 hover:border-black/20 hover:bg-black/[0.02]"
                      )}
                    >
                      <span className="opacity-40 text-xs font-bold uppercase tracking-widest">Select</span>
                      <span className="font-medium">{s}</span>
                    </button>
                  ))}
                </div>
                <div className="flex justify-center pt-8 gap-8">
                  <button onClick={prevStep} className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold opacity-30 hover:opacity-100 transition-opacity">
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button onClick={generateOutfit} className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold opacity-30 hover:opacity-100 transition-opacity">
                    Skip <ArrowRight size={14} />
                  </button>
                </div>
              </motion.section>
            )}

            {step === 5 && (
              <motion.section
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full space-y-12"
              >
                {loading ? (
                  <div className="min-h-[400px] flex flex-col items-center justify-center space-y-8 py-24">
                    <div className="relative">
                      <Loader2 className="animate-spin text-black opacity-20" size={80} />
                      <Shirt className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-40" size={32} />
                    </div>
                    <div className="text-center space-y-2">
                      <p className="text-sm font-medium uppercase tracking-[0.3em] animate-pulse">Curating your collection</p>
                      <p className="text-xs text-black/30">Gemini is styling the perfect looks for you...</p>
                    </div>
                  </div>
                ) : options.length > 0 ? (
                  <div className="space-y-12">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                      <div className="text-center md:text-left">
                        <h2 className="text-4xl font-light tracking-tight">Your Curated Collection</h2>
                        <p className="text-xs uppercase tracking-widest font-bold opacity-30 mt-2">
                          {occasion} • {weather} • {gender || 'Any'} • {size || 'Standard'}
                        </p>
                      </div>
                      <button 
                        onClick={() => setStep(1)}
                        className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-black/80 transition-all"
                      >
                        <RefreshCw size={14} /> Start Over
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                      {options.map((option, idx) => (
                        <motion.div 
                          key={idx}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="bg-white rounded-[40px] overflow-hidden shadow-sm border border-black/5 flex flex-col hover:shadow-2xl transition-all duration-500 group"
                        >
                          {/* Image Container */}
                          <div className="relative aspect-[3/4] bg-black/5 overflow-hidden">
                            {option.imageUrl ? (
                              <img 
                                src={option.imageUrl} 
                                alt={option.title} 
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                referrerPolicy="no-referrer"
                              />
                            ) : option.isGeneratingImage ? (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                                <Loader2 className="animate-spin opacity-20" size={32} />
                                <p className="text-[10px] uppercase tracking-widest font-bold opacity-30">Visualizing...</p>
                              </div>
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-4 opacity-10">
                                <Shirt size={48} />
                              </div>
                            )}
                            <div className="absolute top-6 left-6 bg-white/90 backdrop-blur-sm px-4 py-1 rounded-full border border-black/5">
                              <p className="text-[10px] font-bold uppercase tracking-widest">Look {idx + 1}</p>
                            </div>
                          </div>

                          {/* Content */}
                          <div className="p-8 flex-grow flex flex-col">
                            <h3 className="text-2xl font-light tracking-tight mb-6">{option.title}</h3>
                            <div className="markdown-body prose prose-slate max-w-none prose-p:leading-relaxed prose-li:my-1 prose-ul:mb-0 text-sm opacity-80 flex-grow">
                              <Markdown>{option.description}</Markdown>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                ) : error ? (
                  <div className="min-h-[400px] flex flex-col items-center justify-center text-center space-y-6">
                    <p className="text-red-500 font-medium">{error}</p>
                    <button onClick={() => setStep(1)} className="bg-black text-white px-8 py-3 rounded-full text-xs font-bold uppercase tracking-widest">Try Again</button>
                  </div>
                ) : null}
              </motion.section>
            )}
          </AnimatePresence>
        </main>

        <footer className="mt-24 pt-8 border-t border-black/5 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-30">
            Powered by Gemini AI & VogueAI Design Systems
          </p>
        </footer>
      </div>
    </div>
  );
}
