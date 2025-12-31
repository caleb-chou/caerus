const { v4: uuidv4 } = require('uuid');

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

class Deck {
    constructor(numDecks = 6) {
        this.numDecks = numDecks;
        this.cards = [];
        this.init();
    }

    init() {
        this.cards = [];
        for (let i = 0; i < this.numDecks; i++) {
            for (const suit of SUITS) {
                for (const rank of RANKS) {
                    this.cards.push({
                        id: uuidv4(),
                        suit,
                        rank,
                        value: this.getValue(rank),
                        isHidden: false
                    });
                }
            }
        }
        this.shuffle();
    }

    getValue(rank) {
        if (['J', 'Q', 'K'].includes(rank)) return 10;
        if (rank === 'A') return 11; // Soft ace logic handled in hand calculation
        return parseInt(rank);
    }

    shuffle() {
        // Fisher-Yates shuffle
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    deal() {
        if (this.cards.length === 0) {
            this.init(); // Auto reshuffle if empty (simplified)
        }
        return this.cards.pop();
    }
}

module.exports = { Deck, SUITS, RANKS };
