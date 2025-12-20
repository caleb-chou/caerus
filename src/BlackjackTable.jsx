import React, { useState } from 'react';
import PlayingCard from './PlayingCard';
import PokerChip from './PokerChip';
import './BlackjackTable.css';
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
const BlackjackTable = () => {
    const buildDeck = () => {
        const suits = ['♠', '♥', '♦', '♣'];
        const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        const deck = [];

        for (let suit of suits) {
            for (let rank of ranks) {
                deck.push({ rank, suit, flipped: false });
            }
        }

        return deck;
    }

    const shuffleDeck = (deck) => {
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        return deck;
    };

    const [playerData, setPlayerData] = useState({balance: 10000});

    const [deck, setDeck] = useState(shuffleDeck(buildDeck()));

    const [dealerCards, setDealerCards] = useState([]);

    const [playerHands, setPlayerHands] = useState([
        {
            id: 1,
            cards: [],
            bet: 0,
            active: true
        }
    ]);

    const getActiveHand = () => {
        return playerHands.find(hand => hand.active);
    };

    const checkAndHandleBust = (hand) => {
        if(calculateHandValue(hand) > 21) {
            console.log(`Hand ${hand.id} busted!`);
            hand.active = false;
            hand.bet = 0;
            const activeIndex = playerHands.findIndex(h => h.id === hand.id);
            if (activeIndex < playerHands.length - 1) {
                playerHands[activeIndex + 1].active = true;
            } else {
                console.log('All hands played');
                doDealerTurn();
            }
            setPlayerHands([...playerHands]);
        }
    }

    const canSplit = (hand) => {
        return hand?.cards?.length === 2 && hand.cards[0].rank === hand.cards[1].rank
    }

    const chips = [1, 5, 10, 50, 100, 500];

    const handleHit = () => {
        console.log('Hit');
        getActiveHand()?.cards.push(deck.pop());
        setPlayerHands([...playerHands]);
        checkAndHandleBust(getActiveHand());
    };

    const calculateHandValue = (hand) => {
        let value = 0;
        let aceCount = 0;
        for (let card of hand.cards) {
            if (['J', 'Q', 'K'].includes(card.rank)) {
                value += 10;
            } else if (card.rank === 'A') {
                aceCount += 1;
                value += 11;
            } else {
                value += parseInt(card.rank);
            }
        }
        while (value > 21 && aceCount > 0) {
            value -= 10;
            aceCount -= 1;
        }
        return value;
    };

    const doDealerTurn = async () => {
        const dealCard = () => {
            const newCard = deck.pop();
            newCard.flipped = true; // Deal the card face down
            dealerCards.push(newCard);
            setDealerCards([...dealerCards]);
        };
    
        const flipCard = (card) => {
            card.flipped = false; // Flip the card face up
            setDealerCards([...dealerCards]);
        };
    
        dealerCards[1].flipped = false; // Flip the dealer's hidden card
        setDealerCards([...dealerCards]);
        await new Promise((resolve) => setTimeout(resolve, 1000));

        let dealerValue = calculateHandValue({ cards: dealerCards });
    
        while (dealerValue < 17) {
            dealCard();
            await new Promise((resolve) => setTimeout(resolve, 500)); // Wait 1 second
            flipCard(dealerCards[dealerCards.length - 1]);
            await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait 1 second
            dealerValue = calculateHandValue({ cards: dealerCards });
        }
    };

    const handleStand = () => {
        console.log('Stand');
        const activeIndex = playerHands.findIndex(hand => hand.active);
        playerHands[activeIndex].active = false;
        if (activeIndex < playerHands.length - 1) {
            playerHands[activeIndex + 1].active = true;
        } else {
            console.log('All hands played');
            doDealerTurn();
        }
            setPlayerHands([...playerHands]);
    };

    const handleDouble = () => {
        console.log('Double');
        getActiveHand().bet *= 2;
        handleHit();
        handleStand();
    };

    const handleSplit = () => {
        console.log('Split');
        const activeHand = getActiveHand();
        if (!canSplit(activeHand)) return;
        const newHand = {
            id: playerHands.length + 1,
            cards: [activeHand.cards.pop(), deck.pop()],
            bet: activeHand.bet,
            active: false
        };
        activeHand.cards.push(deck.pop());
        setPlayerHands([...playerHands, newHand]);
    };

    const handleDeal = () => {
        console.log('Deal');
        setDeck(shuffleDeck(buildDeck()));
        const dealerCards = [deck.pop(), deck.pop()];
        dealerCards[1].flipped = true;
        setDealerCards(dealerCards);
        const hands = playerHands;
        playerHands.forEach(hand => {
            hand.cards = [deck.pop(), deck.pop()];
        });
        hands[0].active = true;
        setPlayerHands([...hands]);
    };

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


    const addToBet = (amount) => {
        getActiveHand().bet += amount;
        if (getActiveHand().bet < 0) getActiveHand().bet = 0;
        setPlayerHands([...playerHands]);
    };


    return (
        <div className="blackjack-table">
            {/* Main Table Area */}
            <div className="main-table-area">
                {/* Dealer Section */}
                <div className="dealer-section">
                    <div className="dealer-label">Dealer</div>
                    <div className="dealer-cards">
                        {dealerCards.map((card, index) => (
                            <div key={index} className="card-wrapper">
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
                    {playerHands.map((hand) => {
                        const chipCounts = getBetChipCounts(hand.bet);
                        const uniqueChips = Object.keys(chipCounts).map(Number).sort((a, b) => b - a);

                        return (
                            <div
                                key={hand.id}
                                className={`player-hand ${hand.active ? 'active' : ''}`}
                            >
                                <div className="hand-cards">
                                    {hand.cards.map((card, index) => (
                                        <div key={index} className="card-wrapper">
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
                                                        <div className="bet-chip-stack" onClick={() => addToBet(-value)}>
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
                                onClick={() => { addToBet(value); setPlayerHands([...playerHands]); }}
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
                        <button className="control-button" onClick={handleHit}>
                            Hit
                        </button>
                        <button className="control-button" onClick={handleStand}>
                            Stand
                        </button>
                        <button className="control-button" onClick={handleDouble} disabled={getActiveHand()?.cards?.length != 2}>
                            Double
                        </button>
                        <button className="control-button" onClick={handleSplit} disabled={!canSplit(getActiveHand())}>
                            Split
                        </button>
                        <button className="control-button primary" onClick={handleDeal}>
                            Deal
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BlackjackTable;