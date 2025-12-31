const { Deck } = require('./deck');

const GAME_STATES = {
    BETTING: 'BETTING',
    DEALING: 'DEALING',
    PLAYING: 'PLAYING',
    DEALER_TURN: 'DEALER_TURN',
    PAYOUT: 'PAYOUT'
};

class GameEngine {
    constructor(hooks = {}) {
        this.deck = new Deck(6);
        this.discardPile = [];
        this.players = {}; // Map<playerId, PlayerObj>
        this.dealer = { hand: [] };
        this.gameState = GAME_STATES.BETTING;
        this.activePlayerId = null;
        this.playerOrder = [];
        this.hooks = hooks; // Hooks for persistence
    }

    addPlayer(id, username, initialBalance = 1000) {
        if (this.players[id]) {
            // Re-connect? Update username if needed
            // Also update balance if provided (e.g. login sync)
            if (initialBalance !== undefined) this.players[id].balance = initialBalance;
            return;
        }

        this.players[id] = {
            id,
            username,
            hand: [],
            bet: 0,
            betChips: [], // Array of chip values { amount, timestamp? }
            balance: initialBalance || 1000,
            status: 'spectating', // spectating, betting, playing, busted, stood, blackjack
            isSplitHand: false,
            lastAction: null,
            actionTimestamp: 0
        };
        this.playerOrder.push(id);
    }

    removePlayer(id) {
        delete this.players[id];
        this.playerOrder = this.playerOrder.filter(pid => pid !== id);
    }

    placeBet(id, amount) {
        const player = this.players[id];
        if (!player || this.gameState !== GAME_STATES.BETTING) return false;
        if (amount > player.balance) return false;

        player.bet += amount;
        player.balance -= amount;
        player.betChips = player.betChips || [];
        player.betChips.push(amount);

        player.status = 'playing';

        if (this.hooks && this.hooks.onBalanceChange) {
            this.hooks.onBalanceChange(id, player.balance);
        }
        return true;
    }

    removeBet(id, amount) {
        const player = this.players[id];
        if (!player || this.gameState !== GAME_STATES.BETTING) return false;
        if (amount > player.bet) return false; // Can't remove more than current bet

        // Find last instance of this chip amount to remove (LIFO for specific value)
        player.betChips = player.betChips || [];
        const index = player.betChips.lastIndexOf(amount);
        if (index !== -1) {
            player.betChips.splice(index, 1);
        }

        player.bet -= amount;
        player.balance += amount;
        if (player.bet === 0) {
            player.status = 'spectating';
        }

        if (this.hooks && this.hooks.onBalanceChange) {
            this.hooks.onBalanceChange(id, player.balance);
        }
        return true;
    }

    async dealInitialCards(updateStateCallback) {
        if (this.gameState !== GAME_STATES.BETTING) return;

        // Filter players who have bets
        const activePlayers = this.playerOrder.filter(pid => this.players[pid].bet > 0);
        if (activePlayers.length === 0) return;

        this.gameState = GAME_STATES.DEALING;
        this.dealer.hand = [];
        activePlayers.forEach(pid => this.players[pid].hand = []);

        // Helper for delay
        const sleep = (ms) => new Promise(r => setTimeout(r, ms));

        // Deal 2 cards to each player and dealer
        // Round 1
        for (const pid of activePlayers) {
            this.players[pid].hand.push(this.deck.deal());
            if (updateStateCallback) updateStateCallback(this.getState());
            await sleep(400);
        }

        this.dealer.hand.push(this.deck.deal());
        if (updateStateCallback) updateStateCallback(this.getState());
        await sleep(400);

        // Round 2
        for (const pid of activePlayers) {
            this.players[pid].hand.push(this.deck.deal());
            if (updateStateCallback) updateStateCallback(this.getState());
            await sleep(400);
        }

        const hiddenCard = this.deck.deal();
        hiddenCard.isHidden = true;
        this.dealer.hand.push(hiddenCard);
        if (updateStateCallback) updateStateCallback(this.getState());
        await sleep(400);

        // Check for player blackjacks immediately
        activePlayers.forEach(pid => {
            const player = this.players[pid];
            const score = this.calculateScore(player.hand);
            if (score === 21) {
                player.status = 'blackjack';
            }
        });

        // Check for Dealer BJ immediately (if dealer has 21, round ends essentially)
        const dealerScore = this.calculateScore(this.dealer.hand);
        if (dealerScore === 21) {
            // Dealer has blackjack!
            // Proceed to dealer turn (to show cards) then payout
            // Depending on rules, this might be instant. 
            // Let's go to dealer turn to reveal.
            this.startDealerTurn(updateStateCallback);
            return;
        }

        this.gameState = GAME_STATES.PLAYING;

        // Find first player who does NOT have blackjack
        const firstActive = activePlayers.find(pid => this.players[pid].status !== 'blackjack');

        if (firstActive) {
            this.activePlayerId = firstActive;
        } else {
            // All players have blackjack! Go straight to dealer.
            this.startDealerTurn(updateStateCallback);
            return;
        }

        if (updateStateCallback) updateStateCallback(this.getState());
    }

    calculateScore(hand) {
        let score = 0;
        let aces = 0;
        hand.forEach(card => {
            if (card.isHidden) return;
            score += card.value;
            if (card.rank === 'A') aces += 1;
        });
        while (score > 21 && aces > 0) {
            score -= 10;
            aces -= 1;
        }
        return score;
    }

    // Helper to check if it's this player's turn (handling split hands logic)
    isPlayerTurn(playerId) {
        if (this.gameState !== GAME_STATES.PLAYING) return false;

        const activePlayer = this.players[this.activePlayerId];
        if (!activePlayer) return false;

        // Direct match
        if (this.activePlayerId === playerId) return true;

        // Split hand match (if active player is a split hand owned by requesting player)
        if (activePlayer.isSplitHand && activePlayer.originalPlayerId === playerId) return true;

        return false;
    }

    hit(playerId, updateStateCallback) {
        if (!this.isPlayerTurn(playerId)) return;

        // Use activePlayerId instead of playerId because we might be acting on the split hand
        const player = this.players[this.activePlayerId];
        player.hand.push(this.deck.deal());
        player.lastAction = 'hit';
        player.actionTimestamp = Date.now();

        const score = this.calculateScore(player.hand);
        if (score > 21) {
            player.status = 'busted';
            this.endTurn(this.activePlayerId, updateStateCallback);
        } else if (updateStateCallback) {
            updateStateCallback(this.getState());
        }
    }


    stand(playerId, updateStateCallback) {
        if (!this.isPlayerTurn(playerId)) return;
        const player = this.players[this.activePlayerId];
        player.status = 'stood';
        player.lastAction = 'stand';
        player.actionTimestamp = Date.now();
        this.endTurn(this.activePlayerId, updateStateCallback);
    }

    endTurn(playerId, updateStateCallback) {
        // Move to next player
        const activePlayers = this.playerOrder.filter(pid => this.players[pid].bet > 0);
        const currentIndex = activePlayers.indexOf(playerId);

        // Find next player who is playing (not blackjack/busted - though busted is usually handled by endTurn caller)
        let nextIndex = currentIndex + 1;
        while (nextIndex < activePlayers.length) {
            const pid = activePlayers[nextIndex];
            // If player status is 'playing' (or spectating but with bet? no), we select them.
            // If they are 'blackjack', skip them.
            if (this.players[pid].status === 'playing') {
                this.activePlayerId = pid;
                if (updateStateCallback) updateStateCallback(this.getState());
                return;
            }
            nextIndex++;
        }

        // No more players logic
        this.activePlayerId = null;
        if (updateStateCallback) updateStateCallback(this.getState());
        this.startDealerTurn(updateStateCallback);
    }

    async startDealerTurn(updateStateCallback) {
        this.gameState = GAME_STATES.DEALER_TURN;

        // Short pause before reveal
        const sleep = (ms) => new Promise(r => setTimeout(r, ms));
        await sleep(500);

        // Reveal hole card
        this.dealer.hand.forEach(c => c.isHidden = false);
        if (updateStateCallback) updateStateCallback(this.getState());

        // Pause to let user see the flip before dealing more
        await sleep(1500);

        // Dealer logic: Hit until >= 17
        let score = this.calculateScore(this.dealer.hand);
        while (score < 17) {
            this.dealer.hand.push(this.deck.deal());
            score = this.calculateScore(this.dealer.hand);
            if (updateStateCallback) updateStateCallback(this.getState());
            await sleep(1000);
        }

        this.payout(updateStateCallback);
    }

    doubleDown(playerId, updateStateCallback) {
        if (!this.isPlayerTurn(playerId)) return;

        const player = this.players[this.activePlayerId];

        // Check balance (balance is always on main player, so if split hand, check original)
        let balanceHolder = player;
        if (player.isSplitHand) {
            balanceHolder = this.players[player.originalPlayerId];
        }

        if (balanceHolder.balance < player.bet) return; // Not enough money

        balanceHolder.balance -= player.bet;
        if (this.hooks && this.hooks.onBalanceChange) {
            this.hooks.onBalanceChange(balanceHolder.id, balanceHolder.balance);
        }

        player.bet *= 2;
        player.lastAction = 'double';
        player.actionTimestamp = Date.now();

        // Deal exactly one card
        const card = this.deck.deal();
        player.hand.push(card);

        const score = this.calculateScore(player.hand);

        if (score > 21) {
            player.status = 'busted';
        } else {
            // For double down, you mostly just stand after the one card, unless busted.
            player.status = 'stood';
        }

        // Force end turn immediately after Double Down
        this.endTurn(this.activePlayerId, updateStateCallback);
    }

    split(playerId, updateStateCallback) {
        if (!this.isPlayerTurn(playerId)) return;
        const player = this.players[this.activePlayerId];

        // Check constraints: Hand must be 2 cards
        if (player.hand.length !== 2) return;

        // STRICT CHECK for rank value
        if (player.hand[0].value !== player.hand[1].value) return;

        // Balance check
        let balanceHolder = player;
        if (player.isSplitHand) {
            balanceHolder = this.players[player.originalPlayerId];
        }

        if (balanceHolder.balance < player.bet) return;

        // Create a new "Split" player entry temporarily
        const splitId = `split-${player.id}-${Date.now()}`; // Unique ID
        if (this.players[splitId]) return;

        // Deduct bet
        balanceHolder.balance -= player.bet;
        if (this.hooks && this.hooks.onBalanceChange) {
            this.hooks.onBalanceChange(balanceHolder.id, balanceHolder.balance);
        }

        // Create split hand
        const cardToMove = player.hand.pop();

        this.addPlayer(splitId, `${player.username} (Split)`);
        const splitHandPlayer = this.players[splitId];
        splitHandPlayer.bet = player.bet;
        splitHandPlayer.betChips = [...(player.betChips || [])]; // Copy chips for visual consistency? Or just amount?
        // Actually, better to copy chips to preserve the look
        splitHandPlayer.balance = 0; // Balance is on main player
        splitHandPlayer.hand.push(cardToMove);
        splitHandPlayer.status = 'playing';
        splitHandPlayer.isSplitHand = true;
        splitHandPlayer.originalPlayerId = player.isSplitHand ? player.originalPlayerId : player.id;

        player.lastAction = 'split';
        player.actionTimestamp = Date.now();
        splitHandPlayer.lastAction = 'split';
        splitHandPlayer.actionTimestamp = Date.now();

        // Fix Player Order: Insert splitId after activePlayerId
        const idx = this.playerOrder.indexOf(this.activePlayerId);
        this.playerOrder.splice(idx + 1, 0, splitId);

        // Deal 1 card to each
        player.hand.push(this.deck.deal());
        splitHandPlayer.hand.push(this.deck.deal());

        if (updateStateCallback) updateStateCallback(this.getState());
    }

    payout(updateStateCallback) {
        this.gameState = GAME_STATES.PAYOUT;
        const dealerScore = this.calculateScore(this.dealer.hand);

        this.playerOrder.forEach(pid => {
            const player = this.players[pid];
            if (player.bet === 0) return;

            const playerScore = this.calculateScore(player.hand);

            if (player.status === 'busted') {
                // Loss, bet already deducted
                player.status = 'loss';
            } else if (player.status === 'blackjack') {
                // Blackjack pays 3:2
                // Dealer has blackjack if score is 21 and 2 cards
                const dealerHasBlackjack = dealerScore === 21 && this.dealer.hand.length === 2;

                if (dealerHasBlackjack) {
                    // Push if dealer also has blackjack
                    player.balance += player.bet;
                    player.status = 'push';
                } else {
                    // Blackjack wins 3:2
                    player.balance += player.bet + Math.floor(player.bet * 1.5);
                    player.status = 'blackjack';
                }
            } else if (dealerScore > 21 || playerScore > dealerScore) {
                // Win 1:1
                player.balance += player.bet * 2;
                player.status = 'won';
            } else if (playerScore === dealerScore) {
                // Push
                player.balance += player.bet;
                player.status = 'push';
            } else {
                // Loss
                player.status = 'lost';
            }

            // Return winnings to original player if split
            if (player.isSplitHand) {
                const original = this.players[player.originalPlayerId];
                if (original) {
                    original.balance += player.balance; // Transfer computed balance (winnings)
                    player.balance = 0;

                    // Sync Database for original player
                    if (this.hooks && this.hooks.onBalanceChange) {
                        this.hooks.onBalanceChange(original.id, original.balance);
                    }
                }
            } else {
                // Sync Database for main player
                if (this.hooks && this.hooks.onBalanceChange) {
                    this.hooks.onBalanceChange(pid, player.balance);
                }
            }

            player.bet = 0; // Reset bet for next round? Or keep it for "same bet"?
            // Reset bet here for safety
            player.bet = 0;
            player.betChips = [];
        });

        if (updateStateCallback) updateStateCallback(this.getState());
    }

    hardReset() {
        this.deck = new Deck(6);
        this.dealer = { hand: [] };
        this.gameState = GAME_STATES.BETTING;
        this.activePlayerId = null;
        this.playerOrder = [];
        this.players = {};
        // Note: This kills all players. Client will need to re-join effectively or we re-init them if we kept sockets.
        // Better: Reset balances of existing players.
        // Actually, let's just reset everyone to $1000 and clears hands.
    }

    // Better Hard Reset for "Reset Game" button (keeps connections)
    // Restore state from DB
    hydrate(state) {
        if (!state) return;
        this.gameState = state.gameState;
        this.dealer = state.dealer;
        this.activePlayerId = state.activePlayerId;

        // Restore players (careful with object format)
        // state.players is an Object/Map.
        this.players = state.players;

        // Re-construct playerOrder if missing or derive it
        // If state saved playerOrder, use it. If not (old getState didnt return it?), derive.
        // My getState returns activePlayerId but players map.
        // Wait, getState does NOT return playerOrder in my previous code!
        // I need to add playerOrder to getState or derive it.
        // Let's rely on keys? No order matters.
        // Let's assume the persisted state has what we need. 
        // I'll update getState to include playerOrder explicitly to be safe.
        // For now, reconstruct:
        this.playerOrder = Object.keys(this.players);
    }

    resetGame() {
        this.deck = new Deck(6);
        this.discardPile = [];
        this.dealer = { hand: [] };
        this.gameState = GAME_STATES.BETTING;
        this.activePlayerId = null;

        const retainedPlayers = {};
        const retainedOrder = [];

        Object.values(this.players).forEach(p => {
            // Keep only authenticated users (UUID length 36)
            // Remove guests and split hands
            if (p.id.length === 36) {
                p.hand = [];
                p.bet = 0;
                p.betChips = [];
                p.status = 'spectating';
                p.isSplitHand = false;
                // Do NOT reset balance for logged in users

                retainedPlayers[p.id] = p;
                retainedOrder.push(p.id);
            }
        });

        this.players = retainedPlayers;
        this.playerOrder = retainedOrder;
    }


    resetRound() {
        this.gameState = GAME_STATES.BETTING;

        // Move dealer cards to discard
        this.discardPile.push(...this.dealer.hand);
        this.dealer.hand = [];

        // Move all player cards to discard
        Object.values(this.players).forEach(p => {
            if (p.hand.length > 0) {
                this.discardPile.push(...p.hand);
                p.hand = [];
            }
            p.status = 'spectating';
            p.bet = 0;
            p.betChips = [];
            p.lastAction = null;
            p.actionTimestamp = 0;
        });

        // Remove split hands AFTER moving their cards
        const splitIds = this.playerOrder.filter(pid => this.players[pid].isSplitHand);
        splitIds.forEach(id => this.removePlayer(id));
    }

    getState() {
        return {
            gameState: this.gameState,
            players: this.players,
            dealer: this.dealer,
            activePlayerId: this.activePlayerId,
            playerOrder: this.playerOrder,
            shoeSize: this.deck.cards.length,
            discardSize: this.discardPile.length
        };
    }

    // Debug / Admin Methods
    setBalance(playerId, amount) {
        if (!this.players[playerId]) return false;
        this.players[playerId].balance = parseInt(amount);
        if (this.hooks && this.hooks.onBalanceChange) {
            this.hooks.onBalanceChange(playerId, this.players[playerId].balance);
        }
        return true;
    }

    stackDeck(rank, suit) {
        // Find value
        let val = parseInt(rank);
        if (['J', 'Q', 'K'].includes(rank)) val = 10;
        if (rank === 'A') val = 11;

        const card = {
            id: `debug-${Date.now()}`,
            suit,
            rank,
            value: val,
            isHidden: false
        };

        // Push to array. Since shuffle is random, position doesn't matter unless we assume pop().
        // deck.js deal() uses pop(). So pushing to end stacks it at the top.
        this.deck.cards.push(card);
        return true;
    }

    resetShoe(numDecks) {
        if (!numDecks || numDecks < 1 || numDecks > 10) return false;
        this.deck = new Deck(numDecks);
        this.discardPile = [];
        return true;
    }
}

module.exports = { GameEngine, GAME_STATES };
