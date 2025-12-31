import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

const SUIT_ICONS = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
};

const SUIT_COLORS = {
    hearts: 'text-red-600',
    diamonds: 'text-red-600',
    clubs: 'text-slate-900',
    spades: 'text-slate-900'
};

const Card = ({ id, suit, rank, isHidden, index = 0, isDealer = false, gameState, spotIndex = 0, totalSpots = 1 }) => {
    const colorClass = SUIT_COLORS[suit] || 'text-black';
    const icon = SUIT_ICONS[suit];

    // Calculate the horizontal center of the spot relative to the screen center (50vw)
    // We assume spots are spread across roughly 60% of the screen width (max 100rem)
    const spotOffsetVw = totalSpots > 1
        ? (spotIndex - (totalSpots - 1) / 2) * (60 / totalSpots)
        : 0;

    // The horizontal position of this hand's center relative to 50vw
    const cardCenterVw = 50 + spotOffsetVw;

    // Vertical depth: Dealer is higher up (~20vh), Players lower (~75vh)
    const currentYvh = isDealer ? 20 : 75;

    // Shoe Position (Top-Right): ~95vw, ~10vh
    // Discard Position (Top-Left): ~5vw, ~10vh

    // Initial offsets (from Shoe to final position)
    const shoeX = `${95 - cardCenterVw}vw`;
    const shoeY = `${25 - currentYvh}vh`;

    // Exit offsets (from current position to Discard)
    const discardX = `${5 - cardCenterVw}vw`;
    const discardY = `${30 - currentYvh}vh`;

return (
        <motion.div
            key={id}
            initial={{ x: shoeX, y: shoeY, opacity: 0, rotate: 45 }}
            animate={{ x: index * 16, y: 0, opacity: 1, rotate: 0 }}
            exit={{
                x: discardX,
                y: discardY,
                opacity: 0,
                rotate: -45,
                zIndex: 100,
                scale: 1,
                transition: {
                    type: 'spring',
                    stiffness: 200,
                    damping: 24,
                    opacity: { duration: 0.6, ease: 'easeOut' }
                }
            }}
            transition={{
                type: 'spring',
                stiffness: 200,
                damping: 24,
                delay: index * 0.04
            }}
            className="relative w-32 h-48 perspective-1000 group"
            style={{ transformStyle: 'preserve-3d' }}
        >
            <motion.div
                className="w-full h-full relative"
                style={{ transformStyle: 'preserve-3d' }}
                initial={false}
                animate={{ rotateY: isHidden ? 180 : 0 }}
                transition={{ duration: 0.4, type: "spring", stiffness: 300, damping: 20 }}
            >
                {/* Front Face */}
                <div className="absolute inset-0 backface-hidden rounded-2xl shadow-xl border border-slate-200 bg-white flex flex-col justify-between select-none overflow-hidden"
                    style={{ transform: 'translateZ(2px)' }}>
                    {/* Top Left */}
                    <div className={clsx("text-2xl font-bold leading-none flex flex-col items-center self-start pl-2 pt-2", colorClass)}>
                        <span>{rank}</span>
                        <span>{icon}</span>
                    </div>

                    {/* Center Big Pip */}
                    <div className={clsx("absolute inset-0 flex items-center justify-center text-8xl", colorClass)}>
                        {icon}
                    </div>

                    {/* Bottom Right (Rotated) */}
                    <div className={clsx("text-2xl font-bold leading-none flex flex-col items-center self-end pl-2 pt-2 rotate-180", colorClass)}>
                        <span>{rank}</span>
                        <span>{icon}</span>
                    </div>
                </div>

                {/* Back Face */}
                <div
                    className="absolute inset-0 backface-hidden rounded-2xl shadow-xl border border-red-900 bg-red-800 flex items-center justify-center overflow-hidden"
                    style={{ transform: 'rotateY(180deg) translateZ(2px)' }}
                >
                    <div className="w-full h-full border-[8px] border-white/20 bg-[repeating-linear-gradient(45deg,_transparent,_transparent_10px,_rgba(255,255,255,0.1)_10px,_rgba(255,255,255,0.1)_20px)]"></div>
                </div>

                {/* Card Thickness - White Edges */}
                <div className="absolute inset-0 rounded-2xl" style={{ transformStyle: 'preserve-3d' }}>
                    {/* Top Edge */}
                    <div className="absolute top-0 left-0 right-0 h-[4px] bg-white rounded-t-2xl"
                        style={{ transform: 'rotateX(90deg)', transformOrigin: 'top' }} />
                    {/* Bottom Edge */}
                    <div className="absolute bottom-0 left-0 right-0 h-[4px] bg-white rounded-b-2xl"
                        style={{ transform: 'rotateX(-90deg)', transformOrigin: 'bottom' }} />
                    {/* Left Edge */}
                    <div className="absolute top-0 bottom-0 left-0 w-[4px] bg-white rounded-l-2xl"
                        style={{ transform: 'rotateY(-90deg)', transformOrigin: 'left' }} />
                    {/* Right Edge */}
                    <div className="absolute top-0 bottom-0 right-0 w-[4px] bg-white rounded-r-2xl"
                        style={{ transform: 'rotateY(90deg)', transformOrigin: 'right' }} />
                </div>
            </motion.div>
        </motion.div>
    );
};

export default Card;