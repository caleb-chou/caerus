import React, { useState } from 'react';
import PlayingCard from './PlayingCard';
import PokerChip from './PokerChip';
import './BlackjackTable.css';
import { useBlackjackGame } from './hooks/useBlackjackGame';


const BlackjackTable = () => {
    const { api, user, loading, error, gameState, selectedHand, startGame, placeBet, hit, stand, split, doubleDown } = useBlackjackGame("http://localhost:8787");
    if (loading) return <div>Loading…</div>;
    if (error) return <div>Oops: {error.message}</div>;

    if (!user || !gameState) {
        return <button onClick={startGame}>Join</button>;
    } else {
        console.log('Game State:', gameState);
    }
    const chips = [1, 5, 10, 50, 100, 500];

    // Helper function to get chip counts for a bet array
    const getBetChipCounts = (bet) => {
        const counts = {};
        var temp = bet;
        for (let i = chips.length - 1; i >= 0; i--) {
            counts[chips[i]] = Math.floor(temp / chips[i]);
            temp = temp % chips[i];
        }
        return counts;
    };

    return (
        <div className="blackjack-table">
            {/* Main Table Area */}
            <div className="main-table-area">
                {/* Dealer Section */}
                <div className="dealer-section">
                    <div className="dealer-label">Dealer</div>
                    <div className="dealer-cards">
                        {gameState.dealerCards.map((card, index) => (
                            <div key={index}>
                                <PlayingCard
                                    rank={card.rank}
                                    suit={card.suit}
                                    isFlipped={card.flipped}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Player Hands Section */}
                <div className="player-section">
                    {gameState.hands.map((hand) => {
                        const chipCounts = getBetChipCounts(hand.bet);
                        const uniqueChips = Object.keys(chipCounts).map(Number).sort((a, b) => b - a);

                        return (
                            <div
                                key={hand.id}
                                className={`player-hand ${hand.status === 'active' ? 'active' : ''}`}
                            >
                                <div className="hand-cards">
                                    {hand.cards.map((card, index) => (
                                        <div key={index}>
                                            <PlayingCard
                                                rank={card.rank}
                                                suit={card.suit}
                                                isFlipped={card.flipped}
                                            />
                                        </div>
                                    ))}
                                </div>

                                {/* Bet Chip Grid */}
                                <div className="hand-bet">
                                    <div className="bet-label">Bet: ${hand.bet}</div>
                                    <div className="bet-chip-grid">
                                        <div className="bet-chips-wrapper">
                                            {uniqueChips.map((value, index) => {
                                                return (
                                                    <div
                                                        key={value}
                                                        className="bet-chip-stack-container"
                                                    >
                                                        <div className="bet-chip-stack" onClick={() => { }}>
                                                            {[...Array(Math.min(chipCounts[value], 10))].map((_, i) => (
                                                                <div
                                                                    key={i}
                                                                    className="bet-stacked-chip"
                                                                    style={{
                                                                        position: i === 0 ? 'relative' : 'absolute',
                                                                        bottom: i === 0 ? '0' : `${i * 0.25}rem`,
                                                                        zIndex: i
                                                                    }}
                                                                >
                                                                    <PokerChip value={value} />
                                                                </div>
                                                            ))}
                                                            {chipCounts[value] > 10 && (
                                                                <div className="bet-chip-count">
                                                                    ×{chipCounts[value]}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Fixed Sidebar */}
            <div className="sidebar">
                {/* Chips Section */}
                <div className="chips-section">
                    <div className="section-label">Chips</div>
                    <div className="chips-container">
                        {chips.map((value) => (
                            <div
                                key={value}
                                className={`chip-wrapper`}
                                onClick={() => { }}
                            >
                                <PokerChip value={value} />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Controls Section */}
                <div className="controls-section">
                    <div className="section-label">Actions</div>
                    <div className="controls-container">
                        <button className="control-button" onClick={() => hit(selectedHand?.id)}>
                            Hit
                        </button>
                        <button className="control-button" onClick={() => stand(selectedHand?.id)}>
                            Stand
                        </button>
                        <button className="control-button" onClick={() => doubleDown(selectedHand?.id)}>
                            Double
                        </button>
                        <button className="control-button" onClick={() => split(selectedHand?.id)}>
                            Split
                        </button>
                        <button className="control-button primary" onClick={() => placeBet(100)}>
                            Deal
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BlackjackTable;