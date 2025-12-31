import React from 'react';
import Chip from './Chip';
import clsx from 'clsx';

const ChipBank = ({ onPlaceBet, gameStatus }) => {
    const isBetting = gameStatus === 'BETTING';

    return (
        <div className={clsx(
            "flex gap-3 items-center px-6 py-2 bg-black/40 rounded-full border border-white/5 transition-all duration-700",
            !isBetting ? "opacity-20 grayscale pointer-events-none scale-90" : "opacity-100"
        )}>
            {[1, 5, 25, 100, 500].map(val => (
                <div
                    key={val}
                    onClick={() => onPlaceBet(val)}
                    className="cursor-pointer hover:scale-110 active:scale-75 transition-transform"
                >
                    <Chip value={val} id={`chip-bank-${val}`} isStatic={true} />
                </div>
            ))}
        </div>
    );
};

export default ChipBank;
