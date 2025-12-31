const db = require('./index');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

// Secure Hashing Helpers
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return { salt, hash };
}

function verifyPassword(password, storedSalt, storedHash) {
    const hash = crypto.pbkdf2Sync(password, storedSalt, 1000, 64, 'sha512').toString('hex');
    return hash === storedHash;
}

// DB Operations
function createUser(username, password) {
    try {
        const { salt, hash } = hashPassword(password);
        const id = uuidv4();
        const token = uuidv4(); // Generate initial session token
        // Storing password_hash as "salt:hash" for simplicity or add salt column
        // Let's modify schema to store just one field or store JSON?
        // Simpler: Store "salt:hash" string in password_hash
        const combinedHash = `${salt}:${hash}`;

        const stmt = db.prepare('INSERT INTO players (id, username, password_hash, token, balance) VALUES (?, ?, ?, ?, ?)');
        stmt.run(id, username, combinedHash, token, 1000);
        return { id, username, token, balance: 1000 };
    } catch (err) {
        console.error("Create User Error:", err);
        return null;
    }
}

function getUser(username, password) {
    const stmt = db.prepare('SELECT * FROM players WHERE username = ?');
    const user = stmt.get(username);

    if (!user) return null;

    const [salt, hash] = user.password_hash.split(':');
    if (verifyPassword(password, salt, hash)) {
        // Generate NEW token on login
        const newToken = uuidv4();
        db.prepare('UPDATE players SET token = ? WHERE id = ?').run(newToken, user.id);
        return { id: user.id, username: user.username, token: newToken, balance: user.balance };
    }
    return null;
}

function getUserByToken(token) {
    const stmt = db.prepare('SELECT * FROM players WHERE token = ?');
    const user = stmt.get(token);
    if (!user) return null;
    return { id: user.id, username: user.username, token: user.token, balance: user.balance };
}

function updateBalance(id, amount) {
    try {
        const stmt = db.prepare('UPDATE players SET balance = ? WHERE id = ?');
        const info = stmt.run(amount, id);
        console.log(`[DB] Updated balance for ${id} to ${amount}. Changes: ${info.changes}`);
        return info.changes > 0;
    } catch (err) {
        console.error("[DB] Update Balance Error:", err);
        return false;
    }
}

function saveGameState(state) {
    const json = JSON.stringify(state);
    db.prepare('INSERT OR REPLACE INTO game_state (key, value) VALUES (?, ?)').run('main_game', json);
}

function loadGameState() {
    const row = db.prepare('SELECT value FROM game_state WHERE key = ?').get('main_game');
    return row ? JSON.parse(row.value) : null;
}

module.exports = { createUser, getUser, getUserByToken, updateBalance, saveGameState, loadGameState };
