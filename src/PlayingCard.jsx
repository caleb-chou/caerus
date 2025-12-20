import React from 'react';
import './PlayingCard.css';

const PlayingCard = ({ rank = 'A', suit = '♠', isFlipped = false, onClick }) => {
  const suitColors = {
    '♠': '#000',
    '♣': '#000',
    '♥': '#e63946',
    '♦': '#e63946'
  };

  const color = suitColors[suit] || '#000';

  return (
    <div 
      className="card-container"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className={`card ${isFlipped ? 'flipped' : ''}`}>
        {/* Front of card */}
        <div className="card-face card-front">
          <div className="card-corner" style={{ color }}>
            <div className="rank">{rank}</div>
            <div className="suit">{suit}</div>
          </div>
          <div className="card-center" style={{ color }}>
            {suit}
          </div>
        </div>
        
        {/* Back of card */}
        <div className="card-face card-back">
          <div className="back-pattern"></div>
        </div>
      </div>
    </div>
  );
};

export default PlayingCard;