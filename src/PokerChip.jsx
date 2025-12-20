import React from 'react';
import './PokerChip.css';

const PokerChip = ({ value, onClick }) => {
  const getChipStyle = (val) => {
    if (val === 1) return { bg: '#d3d3d3', border: '#a9a9a9', centerBg: '#f0f0f0' };
    if (val === 5) return { bg: '#dc3545', border: '#a71d2a', centerBg: '#f8d7da' };
    if (val === 10) return { bg: '#198754', border: '#0f5132', centerBg: '#d1e7dd' };
    if (val === 50) return { bg: '#0d6efd', border: '#0a58ca', centerBg: '#cfe2ff' };
    if (val === 100) return { bg: '#000000', border: '#333333', centerBg: '#e0e0e0' };
    if (val === 500) return { bg: '#6f42c1', border: '#4a2c7a', centerBg: '#e0cffc' };
    return { bg: '#6c757d', border: '#495057', centerBg: '#e9ecef' };
  };

  const style = getChipStyle(value);

  return (
    <div 
      className="poker-chip"
      onClick={onClick}
      style={{ 
        '--chip-bg': style.bg,
        '--chip-border': style.border,
        '--chip-center-bg': style.centerBg
      }}
    >
      <div className="chip-inner">
        <div className="chip-pattern"></div>
        <div className="chip-value">{value}</div>
        <div className="chip-stripe chip-stripe-1"></div>
        <div className="chip-stripe chip-stripe-2"></div>
        <div className="chip-stripe chip-stripe-3"></div>
        <div className="chip-stripe chip-stripe-4"></div>
      </div>
    </div>
  );
};

export default PokerChip;