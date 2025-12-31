import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import Table from './components/Table';
import PlayerSpot from './components/PlayerSpot';
import Chip from './components/Chip';
import Card from './components/Card';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';
import Login from './components/Login';
import ChipBank from './components/ChipBank';

// Connect to backend
const socket = io('http://localhost:3000');

const calculateScore = (hand) => {
  if (!hand || hand.length === 0) return 0;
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
};

const DebugSidebar = ({ socket, gameState }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [balance, setBalance] = React.useState('5000');
  const [rank, setRank] = React.useState('A');
  const [suit, setSuit] = React.useState('spades');
  const [numDecks, setNumDecks] = React.useState(6);

  return (
    <div className={clsx(
      "fixed left-0 top-20 bg-black/80 text-white rounded-r-lg border border-l-0 border-white/20 z-[100] backdrop-blur-lg transition-all duration-300 shadow-2xl overflow-hidden",
      isOpen ? "w-64 p-4" : "w-10 h-32 flex items-center justify-center p-0"
    )}>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="h-full w-full flex items-center justify-center hover:bg-white/10 transition-colors group"
          title="Open Debug Menu"
        >
          <div className="rotate-90 whitespace-nowrap text-[10px] font-black tracking-[0.3em] uppercase opacity-40 group-hover:opacity-100">DEBUG</div>
        </button>
      ) : (
        <>
          <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2">
            <h3 className="text-yellow-400 font-bold uppercase tracking-widest text-xs">Debug Menu</h3>
            <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white text-xs px-2">✕</button>
          </div>

          <div className="mb-4">
            <label className="text-xs text-white/50 block mb-1 uppercase tracking-tighter font-bold">Shoe Stats</label>
            <div className="bg-white/5 p-2 rounded border border-white/10">
              <div className="flex justify-between text-xs">
                <span className="text-white/60">Cards Remaining:</span>
                <span className="text-yellow-400 font-bold">{gameState?.shoeSize ?? 0}</span>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span className="text-white/60">In Discard Pile:</span>
                <span className="text-blue-400 font-bold">{gameState?.discardSize ?? 0}</span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <label className="text-xs text-white/50 block mb-1">Set Balance</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={balance}
                onChange={e => setBalance(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm focus:outline-none focus:border-yellow-400"
              />
              <button
                onClick={() => socket.emit('debug_set_balance', { amount: balance })}
                className="bg-yellow-600 hover:bg-yellow-500 text-black font-bold px-3 py-1 rounded text-xs uppercase"
              >
                Set
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-white/50 block mb-1">Stack Deck</label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <select value={rank} onChange={e => setRank(e.target.value)} className="bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white">
                {['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(r => <option key={r} value={r} className="text-black">{r}</option>)}
              </select>
              <select value={suit} onChange={e => setSuit(e.target.value)} className="bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white">
                {['hearts', 'diamonds', 'clubs', 'spades'].map(s => <option key={s} value={s} className="text-black">{s}</option>)}
              </select>
            </div>
            <button
              onClick={() => socket.emit('debug_stack_deck', { rank, suit })}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded text-xs uppercase shadow-lg"
            >
              Stack Card
            </button>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4">
            <label className="text-xs text-white/50 block mb-1 text-center">Shoe: {numDecks} Decks</label>
            <input
              type="range"
              min="1"
              max="10"
              value={numDecks}
              onChange={e => setNumDecks(parseInt(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-yellow-500 mb-4"
            />
            <button
              onClick={() => socket.emit('debug_reset_shoe', { numDecks })}
              className="w-full bg-red-800 hover:bg-red-700 text-white font-bold py-1 rounded text-xs uppercase border border-red-500/30"
            >
              Reset Shoe
            </button>
          </div>
        </>
      )}
    </div>
  );
};

function App() {
  const [gameState, setGameState] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [socketId, setSocketId] = useState(null);
  const [user, setUser] = useState(null); // Auth State

  useEffect(() => {
    // Check for token on mount
    const token = localStorage.getItem('authToken');
    if (token) {
      fetch('http://localhost:3000/api/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setUser(data.user);
          } else {
            localStorage.removeItem('authToken');
          }
        })
        .catch(() => localStorage.removeItem('authToken'));
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    const handleConnect = () => {
      console.log("Socket connected, joining game...");
      setSocketId(socket.id);
      socket.emit('join_game', { token: user.token });
    };

    socket.on('connect', handleConnect);

    if (socket.connected) {
      handleConnect();
    }

    socket.on('gamestate', (state) => {
      setGameState(state);
    });

    return () => {
      socket.off('connect', handleConnect);
      socket.off('gamestate');
    };
  }, [user]);

  const handleLogin = (userData) => {
    localStorage.setItem('authToken', userData.token);
    setUser(userData);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (!gameState) {
    return <div className="h-screen bg-black text-white flex items-center justify-center">Connecting to Table...</div>;
  }

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    setActiveId(null);
    const { active, over } = event;

    if (over && over.id.startsWith('player-spot-')) {
      const amount = active.data.current?.value || 0;
      socket.emit('place_bet', { amount });
    }
  };

  const myPlayer = user ? (gameState.players[user.id] || Object.values(gameState.players).find(p => p.username === user.username)) : null;
  const dealer = gameState.dealer;
  const gameStatus = gameState.gameState;
  const activePlayerId = gameState.activePlayerId;
  const activePlayer = gameState.players[activePlayerId];
  const isMyTurn = activePlayerId === socketId || activePlayer?.originalPlayerId === socketId || activePlayerId === user.id || activePlayer?.originalPlayerId === user.id;

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <DebugSidebar socket={socket} gameState={gameState} />

      {/* Utility Buttons */}
      <div className="fixed top-6 left-6 z-50 flex gap-4">
        <button
          onClick={() => socket.emit('reset_game')}
          className="bg-red-900/50 hover:bg-red-800 text-red-200 text-sm px-4 py-2 rounded-lg border border-red-500/30 backdrop-blur-md"
        >
          RESET GAME
        </button>
        <button
          onClick={() => {
            socket.emit('logout');
            localStorage.removeItem('authToken');
            setUser(null);
            setGameState(null);
            window.location.reload();
          }}
          className="bg-slate-800/50 hover:bg-slate-700 text-slate-200 text-sm px-4 py-2 rounded-lg border border-slate-500/30 backdrop-blur-md"
        >
          LOGOUT
        </button>
      </div>

      <Table
        shoeSize={gameState.shoeSize}
        discardSize={gameState.discardSize}
        dealerContent={
          dealer.hand.map((card, idx) => (
            <Card
              key={card.id || idx}
              index={idx}
              {...card}
              gameState={gameStatus}
              isDealer={true}
              spotIndex={0}
              totalSpots={1}
            />
          ))
        }
      >
        <AnimatePresence>
          {Object.values(gameState.players).map((player, pIdx, pArr) => (
            <PlayerSpot
              key={player.id}
              player={player}
              isSelf={player.id === user.id || player.originalPlayerId === user.id}
              active={gameState.activePlayerId === player.id}
              onRemoveBet={(amount) => socket.emit('remove_bet', { amount })}
              gameState={gameStatus}
              spotIndex={pIdx}
              totalSpots={pArr.length}
            />
          ))}
        </AnimatePresence>
      </Table>

      {/* Action Bar with Perfect Centering */}
      {/* Persistent Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 h-36 bg-black/60 backdrop-blur-3xl border-t border-white/10 z-[100] shadow-[0_-15px_50px_rgba(0,0,0,0.7)] flex items-center px-12">

        {/* Far Left: Bet Info */}
        <div className="flex-none flex items-center gap-10">
          {/* Hand Value Display */}
          <div className="flex flex-col items-center">
            <span className="text-white/40 text-[10px] uppercase font-bold tracking-[0.2em] mb-1">Your Hand</span>
            <div className="flex items-baseline gap-1">
              <span className="text-white text-4xl font-black italic tracking-tighter leading-none">
                {gameStatus === 'BETTING' || !myPlayer?.hand?.length
                  ? '--'
                  : calculateScore(myPlayer.hand).toString().padStart(2, '0')}
              </span>
            </div>
          </div>

          <div className="h-12 w-[1px] bg-white/10" />

          <div className="flex flex-col">
            <span className="text-white/40 text-[10px] uppercase font-bold tracking-[0.2em] mb-1">Your Total Bet</span>
            <span className="text-gold text-4xl font-black italic tracking-tighter leading-none">${myPlayer?.bet || 0}</span>
          </div>
          {gameStatus === 'BETTING' && myPlayer?.bet > 0 && (
            <button
              onClick={() => socket.emit('remove_bet', { amount: myPlayer.bet })}
              className="px-8 py-4 bg-red-600 text-white font-black text-xl rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 shadow-lg shadow-red-900/20"
            >
              CLEAR BET
            </button>
          )}
        </div>

        {/* ABSOLUTE CENTER: Chip Bank */}
        <div className="absolute left-1/2 -translate-x-1/2 z-10">
          <ChipBank
            onPlaceBet={(amount) => socket.emit('place_bet', { amount })}
            gameStatus={gameStatus}
          />
        </div>

        {/* Center-RIGHT: Actions Sequential Layout */}
        <div className="absolute left-[calc(50%+280px)] flex items-center gap-6">
          {/* Player Actions Group (Persistent) */}
          <div className={clsx(
            "flex gap-3 items-center transition-all duration-300",
            (!isMyTurn || gameStatus !== 'PLAYING') ? "opacity-20 grayscale pointer-events-none scale-90" : "opacity-100"
          )}>
            <button onClick={() => socket.emit('hit')} className="px-6 py-4 bg-green-600 hover:bg-green-500 text-white font-bold text-lg rounded-xl shadow-lg transition transform hover:scale-105 active:scale-95">HIT</button>
            <button onClick={() => socket.emit('stand')} className="px-6 py-4 bg-red-600 hover:bg-red-500 text-white font-bold text-lg rounded-xl shadow-lg transition transform hover:scale-105 active:scale-95">STAND</button>
            <button onClick={() => socket.emit('double')} className="px-6 py-4 bg-yellow-600 hover:bg-yellow-500 text-white font-bold text-lg rounded-xl shadow-lg transition transform hover:scale-105 active:scale-95">DOUBLE</button>
            <button
              onClick={() => socket.emit('split')}
              disabled={myPlayer?.hand?.length !== 2}
              className={clsx(
                "px-6 py-4 bg-purple-600 hover:bg-purple-500 text-white font-bold text-lg rounded-xl shadow-lg transition transform hover:scale-105 active:scale-95",
                myPlayer?.hand?.length !== 2 && "opacity-50 cursor-not-allowed grayscale"
              )}
            >
              SPLIT
            </button>
          </div>

          <div className="h-10 w-[1px] bg-white/10 mx-2" />

          {/* System Actions (Deal / New Round) Group */}
          <div className="flex gap-3 items-center">
            <button
              onClick={() => socket.emit('deal')}
              disabled={gameStatus !== 'BETTING' || !myPlayer?.bet}
              className={clsx(
                "px-8 py-4 bg-gold text-black font-black text-xl rounded-xl transition-all duration-300",
                (gameStatus === 'BETTING' && myPlayer?.bet > 0) ? "shadow-[0_0_20px_rgba(212,175,55,0.4)] opacity-100 scale-105 active:scale-95" : "opacity-20 grayscale pointer-events-none scale-90"
              )}
            >
              DEAL
            </button>

            <button
              onClick={() => socket.emit('new_round')}
              disabled={gameStatus !== 'PAYOUT'}
              className={clsx(
                "px-8 py-4 bg-gold text-black font-black text-xl rounded-xl transition-all duration-300",
                gameStatus === 'PAYOUT' ? "shadow-[0_0_20_rgba(212,175,55,0.4)] opacity-100 scale-105 active:scale-95 animate-pulse" : "opacity-20 grayscale pointer-events-none scale-90"
              )}
            >
              NEW ROUND
            </button>
          </div>
        </div>

        {/* Far Right: Player Balance */}
        <div className="flex-1 flex flex-col items-end">
          <span className="text-white/40 text-[10px] uppercase font-bold tracking-[0.2em] mb-1">Your Balance</span>
          <span className="text-white text-4xl font-black italic tracking-tighter leading-none">${myPlayer?.balance ?? user.balance}</span>
        </div>
      </div>

      <DragOverlay>
        {activeId ? (
          <Chip value={parseInt(activeId.split('-').pop()) || 100} />
        ) : null}
      </DragOverlay>

    </DndContext>
  );
}

export default App;
