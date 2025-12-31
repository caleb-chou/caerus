const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const db = require('./db');

const { createUser, getUser, getUserByToken, updateBalance, saveGameState, loadGameState } = require('./db/users');

const app = express();
app.use(cors());
app.use(express.json());

// API Routes
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "Missing fields" });

    const user = createUser(username, password);
    if (user) {
        res.json({ success: true, user });
    } else {
        res.status(400).json({ error: "Username taken" });
    }
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = getUser(username, password);
    if (user) {
        res.json({ success: true, user });
    } else {
        res.status(401).json({ error: "Invalid credentials" });
    }
});

app.get('/api/me', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: "No token" });

    const user = getUserByToken(token);
    if (user) {
        res.json({ success: true, user });
    } else {
        res.status(401).json({ error: "Invalid token" });
    }
});

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const { GameEngine } = require('./game/engine');

// Initialize Game Engine with Persistence Hook
const game = new GameEngine({
    onBalanceChange: (playerId, newBalance) => {
        // playerId might be socketId (guest) or DB ID (logged in).
        // Our engine stores session IDs.
        // We need to map session ID to DB ID?
        // Actually, if we pass DB ID as the player ID in addPlayer, it works.
        // BUT addPlayer currently uses socket.id.
        // We should change addPlayer to use a custom ID or map it.
        // EASIEST: Engine uses whatever ID we give it. We will give it DB ID if logged in.
        // Update: socket.id is needed for emitting to specific socket.
        // Engine maps playerId -> socketId? No, Engine ignores transport.
        // Engine just has "players".
        // Let's assume we pass the DB ID as the `id` to addPlayer?
        // No, `socket.emit` needs `socket.id`.
        // Engine usually keys by ID.
        // If we key by DB ID, we need a map of DB ID -> Socket ID to emit messages?
        // Or we just broadcast state and client filters? Client filters `isSelf`.
        // Current index.js: `game.addPlayer(socket.id, ...)`
        // New plan: `game.addPlayer(user.id, user.username, user.balance, socket.id)`?
        // Engine needs to store socketId for something? No, Engine returns state, index.js emits.
        // Wait, index.js: `io.emit`. It broadcasts to all.
        // So Engine using DB ID is FINE.
        updateBalance(playerId, newBalance);
    }
});

// Load previous state if exists
const savedState = loadGameState();
if (savedState) {
    console.log("Restoring saved game state...");
    game.hydrate(savedState);
}

// Helper to broadcast and save
const updateGame = () => {
    const state = game.getState();
    saveGameState(state);
    io.emit('gamestate', state);
};

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Send initial state
    socket.emit('gamestate', game.getState());

    socket.on('join_game', ({ token }) => {
        if (token) {
            const user = getUserByToken(token);
            if (user) {
                console.log(`User reconnected: ${user.username}`);
                game.addPlayer(user.id, user.username, user.balance);
                socket.userId = user.id;
                io.emit('gamestate', game.getState());
                return;
            }
        }

        // If no token or invalid, guest?
        // User asked to "fix random user being connected"
        // Let's DISABLE automatic Guest creation if they are trying to login?
        // Or if token is invalid, we emit error?
        // For now, if no token, we do nothing. The client must provide a valid token.
        // Or we allow Guest only if explicitly requested?
        // Let's create Guest if token is explicitly null/undefined (First load?)
        // BUT client App.jsx now FORCES login. So we should NOT be creating guests randomly.
        // We will ONLY join if user is valid.
    });

    socket.on('place_bet', ({ amount }) => {
        if (game.placeBet(socket.userId || socket.id, amount)) {
            io.emit('gamestate', game.getState());
        }
    });

    socket.on('remove_bet', ({ amount }) => {
        if (game.removeBet(socket.userId || socket.id, amount)) {
            io.emit('gamestate', game.getState());
        }
    });

    socket.on('deal', () => {
        game.dealInitialCards((state) => {
            io.emit('gamestate', state);
        });
    });

    // Debug Events
    socket.on('debug_set_balance', ({ amount }) => {
        if (game.setBalance(socket.userId || socket.id, amount)) {
            io.emit('gamestate', game.getState());
        }
    });

    socket.on('debug_stack_deck', ({ rank, suit }) => {
        if (game.stackDeck(rank, suit)) {
            // No state update needed visibly, but maybe confirming log?
            console.log(`Stacked deck with ${rank} of ${suit}`);
            // io.emit('gamestate', game.getState());
        }
    });

    socket.on('debug_reset_shoe', ({ numDecks }) => {
        if (game.resetShoe(numDecks)) {
            console.log(`Reset shoe to ${numDecks} decks`);
            // Optional: Notify all that shoe changed? Or just silent.
        }
    });

    socket.on('hit', () => {
        game.hit(socket.userId || socket.id, (state) => {
            io.emit('gamestate', state);
        });
        io.emit('gamestate', game.getState());
    });

    socket.on('stand', () => {
        game.stand(socket.userId || socket.id, (state) => {
            io.emit('gamestate', state);
        });
        io.emit('gamestate', game.getState());
    });

    socket.on('double', () => {
        game.doubleDown(socket.userId || socket.id, (state) => {
            io.emit('gamestate', state);
        });
        // io.emit('gamestate', game.getState()); // endTurn will callback
    });

    socket.on('split', () => {
        game.split(socket.userId || socket.id);
        io.emit('gamestate', game.getState());
    });

    socket.on('new_round', () => {
        // Only allow if game over? Or just any player can reset?
        // For MVP, if state is PAYOUT, allow reset.
        if (game.gameState === 'PAYOUT') {
            game.resetRound();
            io.emit('gamestate', game.getState());
        }
    });

    socket.on('reset_game', () => {
        game.resetGame();
        updateGame();
    });

    socket.on('logout', () => {
        if (socket.userId) {
            console.log(`User logged out: ${socket.userId}`);
            game.removePlayer(socket.userId);
            delete socket.userId; // Clear session on socket
            updateGame();
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        // Only remove guests
        if (!socket.userId) {
            game.removePlayer(socket.id);
            io.emit('gamestate', game.getState());
        } else {
            console.log(`Preserving state for user ${socket.userId}`);
            // Optional: Mark as offline in future
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
