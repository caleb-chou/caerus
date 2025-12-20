import React, { useState } from 'react';
import PokerChip from './PokerChip';
import './ChipPot.css';

const ChipPot = () => {
  const [pot, setPot] = useState([]);
  const [chipPositions, setChipPositions] = useState({});

  const addChipToPot = (value) => {
    const newPot = [...pot, value];
    setPot(newPot);
    
    if (!chipPositions[value]) {
      const existingChips = Object.keys(chipPositions).length;
      const col = existingChips % 3;
      const row = Math.floor(existingChips / 3);
      setChipPositions(prev => ({
        ...prev,
        [value]: {
          x: (col - 1) * 6,
          y: row * 6,
          z: 100 - (row * 10)
        }
      }));
    }
  };

  const clearPot = () => {
    setPot([]);
    setChipPositions({});
  };

  const getTotalValue = () => {
    return pot.reduce((sum, chip) => sum + chip, 0);
  };

  const formatValue = (val) => {
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}K`;
    return `$${val}`;
  };

  const getChipCounts = () => {
    const counts = {};
    pot.forEach(chip => {
      counts[chip] = (counts[chip] || 0) + 1;
    });
    return counts;
  };

  const chipCounts = getChipCounts();
  const chips = Object.keys(chipCounts).map(Number).sort((a, b) => b - a);

  return (
      <div className="pot-display">
        {/* Pot Value Display */}
        <div className="pot-value-display">
          {formatValue(getTotalValue())}
        </div>

        <div className="pot-grid">
          {chips.length > 0 && (
            <div className="chip-grid">
              {chips.map((value) => {
                const pos = chipPositions[value] || { x: 0, y: 0, z: 0 };
                const row = Math.floor(pos.y / 6);
                return (
                  <div 
                    key={value} 
                    className="chip-stack"
                    style={{
                      transform: `translate(calc(-50% + ${pos.x}rem), ${pos.y}rem)`,
                      zIndex: 100 + row * 10
                    }}
                  >
                    {[...Array(Math.min(chipCounts[value], 10))].map((_, i) => (
                      <div 
                        key={i} 
                        className="stacked-chip"
                        style={{
                          position: i === 0 ? 'relative' : 'absolute',
                          bottom: i === 0 ? '0' : `${i * 0.3}rem`,
                          zIndex: i
                        }}
                      >
                        <PokerChip value={value} />
                      </div>
                    ))}
                    {chipCounts[value] > 10 && (
                      <div className="chip-count">
                        ×{chipCounts[value]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {pot.length === 0 && (
            <div className="empty-pot-message">
              Click chips below to add them to the pot
            </div>
          )}
        </div>
      </div>
  );
};

export default ChipPot;