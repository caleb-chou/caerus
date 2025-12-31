import React from 'react';
import { AnimatePresence } from 'framer-motion';

const Table = ({ children, dealerContent, shoeSize = 0, discardSize = 0 }) => {
    return (
        <div className="relative w-full h-screen bg-casino-green text-white overflow-hidden flex items-center justify-center shadow-inner">
            {/* Felt Texture / Gradient */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--color-felt)_0%,_var(--color-casino-green)_100%)] pointer-events-none"></div>

            {/* Table Border/Rails */}
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 to-transparent pointer-events-none"></div>

            {/* SHOE (Top Right) */}
            <div className="absolute top-[10vh] right-[5vw] flex flex-col items-center gap-2">
                <span className="text-[10px] text-white/30 font-bold uppercase tracking-widest">Shoe</span>
                <div className="relative w-32 h-48 flex items-center justify-center">
                    {/* Visual stack - 1 layer per ~12 cards, max 30 layers */}
                    {[...Array(Math.min(30, Math.ceil(shoeSize / 12)))].map((_, i) => (
                        <div
                            key={i}
                            className="absolute inset-0 rounded-2xl shadow-md border border-red-900 bg-red-800"
                            style={{
                                transform: `translate(${-i * 0.8}px, ${-i * 0.8}px)`,
                                zIndex: i
                            }}
                        >
                            {/* Card Back Pattern */}
                            <div className="w-full h-full border-[8px] border-white/10 bg-[repeating-linear-gradient(45deg,_transparent,_transparent_10px,_rgba(255,255,255,0.05)_10px,_rgba(255,255,255,0.05)_20px)] rounded-2xl"></div>
                        </div>
                    ))}
                    {shoeSize === 0 && (
                        <div className="w-32 h-48 bg-black/20 rounded-2xl border border-white/10 flex items-center justify-center">
                            <span className="text-white/10 text-[10px] uppercase font-black italic">Empty</span>
                        </div>
                    )}
                    <div className="absolute -bottom-3 -right-3 bg-black/80 px-2 py-1 rounded-lg text-xs font-black text-yellow-500 z-[60] border border-white/10 shadow-xl">
                        {shoeSize}
                    </div>
                </div>
            </div>

            {/* DISCARD (Top Left) */}
            <div className="absolute top-[10vh] left-[5vw] flex flex-col items-center gap-2">
                <span className="text-[10px] text-white/30 font-bold uppercase tracking-widest">Discard</span>
                <div className="relative w-32 h-48 flex items-center justify-center">
                    {/* Visual stack - Messy Card Backs */}
                    {[...Array(Math.min(40, Math.ceil(discardSize / 8)))].map((_, i) => (
                        <div
                            key={i}
                            className="absolute inset-0 rounded-2xl shadow-lg border border-red-950 bg-red-900"
                            style={{
                                transform: `translate(${i * 0.4}px, ${-i * 0.6}px) rotate(${i * 1.5 + (Math.sin(i) * 6)}deg)`,
                                zIndex: i
                            }}
                        >
                            <div className="w-full h-full border-[8px] border-white/5 bg-[repeating-linear-gradient(45deg,_transparent,_transparent_10px,_rgba(255,255,255,0.03)_10px,_rgba(255,255,255,0.03)_20px)] rounded-2xl"></div>
                        </div>
                    ))}
                    {discardSize === 0 && (
                        <div className="w-32 h-48 bg-black/20 rounded-2xl border border-white/10 flex items-center justify-center">
                            <span className="text-white/10 text-[10px] uppercase font-black italic">Empty</span>
                        </div>
                    )}
                    <div className="absolute -bottom-3 -left-3 bg-black/80 px-2 py-1 rounded-lg text-xs font-black text-blue-400 z-[60] border border-white/10 shadow-xl">
                        {discardSize}
                    </div>
                </div>
            </div>

            {/* Center Layout Container */}
            <div className="relative w-full max-w-[100rem] h-full mx-auto p-8 flex flex-col items-center justify-center">
                {/* Dealer Area */}
                <div className="absolute top-16 w-full flex justify-center z-10">
                    <div className="relative w-[32rem] h-48 border-[3px] border-white/10 rounded-2xl flex items-center justify-center bg-black/10 backdrop-blur-sm">
                        <span className="text-white/20 font-bold tracking-[1em] absolute">DEALER</span>
                        {/* Render Dealer Content (Cards) Here */}
                        <div className="absolute inset-0 flex items-center justify-center -space-x-18 z-20">
                            <AnimatePresence>
                                {dealerContent}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {/* Brand / Logo */}
                <div className="absolute center text-center opacity-30 select-none pointer-events-none hover:opacity-50 transition-opacity duration-1000">
                    <h1 className="text-9xl font-black italic tracking-tighter text-gold drop-shadow-[0_0_20px_rgba(212,175,55,0.3)]">BLACKJACK</h1>
                    <p className="text-xl font-serif tracking-[0.5em] mt-4">PAYS 3 TO 2</p>
                </div>

                {/* Players Container */}
                <div className="absolute bottom-0 w-full h-1/2 flex justify-around items-end pb-48 px-16">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Table;
