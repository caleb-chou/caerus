import React, { useState, useEffect } from 'react';
import { useDroppable } from '@dnd-kit/core';
import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import Card from './Card';
import Chip from './Chip';

const GESTURE_ICONS = {
    'hit': { icon: '👆', label: 'HIT' },
    'stand': { icon: '👋', label: 'STAND' },
    'split': { icon: '✌️', label: 'SPLIT' },
    'double': { icon: '💰', label: 'DOUBLE' }
};

const PlayerSpot = ({ player, isSelf, active, onRemoveBet, gameState, spotIndex, totalSpots }) => {
    const [showGesture, setShowGesture] = useState(false);

    useEffect(() => {
        if (player.lastAction && player.actionTimestamp) {
            // Prevent split gesture from showing on both hands (only show on original)
            if (player.lastAction === 'split' && player.isSplitHand) return;

            const duration = player.lastAction === 'stand' ? 500 : 1000;
            setShowGesture(true);
            const timer = setTimeout(() => setShowGesture(false), duration);
            return () => clearTimeout(timer);
        }
    }, [player.actionTimestamp, player.lastAction, player.isSplitHand]);

    const { isOver, setNodeRef } = useDroppable({
        id: `player-spot-${player.id}`,
        data: { playerId: player.id },
        disabled: !isSelf // Only allow dropping on your own spot
    });

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 100 }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
            className="flex flex-col items-center gap-6 relative px-4 overflow-visible"
        >
            {/* Gesture Overlay */}
            <AnimatePresence>
                {showGesture && player.lastAction && GESTURE_ICONS[player.lastAction] && (
                    <motion.div
                        initial={{ opacity: 0, y: 0, scale: 0.5, x: 0 }}
                        animate={
                            player.lastAction === 'hit' ? {
                                opacity: 1,
                                y: ["-5vh", "-1vh", "-5vh", "-1vh", "-5vh"],
                                scale: 1.5
                            } :
                                player.lastAction === 'stand' ? {
                                    opacity: 1,
                                    x: ["15vw", "-15vw"],
                                    y: ["-5vh", "-10vh", "-5vh"],
                                    scale: 1.5,
                                    rotate: 0
                                } :
                                    player.lastAction === 'split' ? {
                                        opacity: 1,
                                        y: "-5vh",
                                        scale: [1.5, 2, 1.5, 2, 1.5],
                                        rotate: [0, -5, 5, -5, 0]
                                    } :
                                        { opacity: 1, y: "-5vh", scale: 1.5 }
                        }
                        exit={{ opacity: 0, scale: 0.5, y: "-10vh" }}
                        transition={{
                            duration: 0.5,
                            ease: "easeInOut"
                        }}
                        className="absolute top-0 z-[110] flex flex-col items-center pointer-events-none"
                    >
                        <span className="text-7xl filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]">{GESTURE_ICONS[player.lastAction].icon}</span>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* Cards Area */}
            <div className="flex -space-x-18 h-48 items-end justify-center perspective-1000 min-w-[180px] relative">
                <AnimatePresence>
                    {player.hand.map((card, idx) => (
                        <Card
                            key={card.id || idx}
                            index={idx}
                            {...card}
                            gameState={gameState}
                            isDealer={false}
                            spotIndex={spotIndex}
                            totalSpots={totalSpots}
                        />
                    ))}
                </AnimatePresence>
            </div>

            {/* Bet Spot / Drop Zone */}
            <div
                ref={setNodeRef}
                className={clsx(
                    "w-32 h-32 rounded-full border-[6px] flex items-center justify-center transition-colors relative",
                    isOver ? "border-yellow-400 bg-yellow-400/20" : "border-white/30 bg-black/20",
                    active ? "ring-[6px] ring-yellow-500/50" : ""
                )}
            >
                {/* Display Bet Chips (Single Centered Stack) */}
                {player.bet > 0 && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative" style={{ width: '0px', height: '0px' }}>
                            {(() => {
                                // Decompose bet into individual chips
                                let remaining = player.bet;
                                const stack = [];
                                const denoms = [500, 100, 25, 5, 1];

                                denoms.forEach(d => {
                                    const count = Math.floor(remaining / d);
                                    for (let i = 0; i < count; i++) {
                                        stack.push(d);
                                    }
                                    remaining %= d;
                                });

                                // Cap visual stack at 20 chips
                                const visibleStack = stack.length > 20 ? stack.slice(0, 20) : stack;

                                // Render single centered stack
                                return visibleStack.map((val, i) => (
                                    <div
                                        key={i}
                                        className="absolute left-0 top-0 cursor-pointer hover:scale-105 transition-transform pointer-events-auto"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemoveBet && onRemoveBet(val);
                                        }}
                                        style={{
                                            zIndex: i,
                                            // Center chip (which is top-left anchored by default)
                                            // Then offset up by index
                                            transform: `translate(-50%, calc(-50% - ${i * 6}px))`,
                                            filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.4))'
                                        }}
                                    >
                                        <Chip value={val} isDraggable={false} />
                                    </div>
                                ));
                            })()}
                        </div>
                    </div>
                )}
                {player.bet === 0 && (
                    <span className="text-white/20 font-bold text-sm uppercase text-center">Place<br />Bet</span>
                )}
            </div>

            {/* Player Info */}
            <div className="bg-black/80 backdrop-blur-md px-6 py-3 rounded-xl border border-white/10 text-center min-w-[210px] shadow-2xl">
                <div className="text-gold font-bold text-base truncate max-w-[180px]">{player.username}</div>
                <div className="text-white text-sm font-mono">${player.balance}</div>
                {player.status !== 'spectating' && (
                    <div className={clsx(
                        "text-xs uppercase font-bold mt-2 px-2 py-0.5 rounded",
                        player.status === 'win' ? "bg-green-600" :
                            player.status === 'loss' || player.status === 'busted' ? "bg-red-600" : "bg-slate-600"
                    )}>
                        {player.status}
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default PlayerSpot;
