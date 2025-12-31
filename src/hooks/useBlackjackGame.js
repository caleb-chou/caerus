/**
 * Example React Hook for Blackjack Game State Management
 * Shows how to integrate BlackjackAPI with your React components
 */

import { useState, useCallback, useEffect } from 'react';
import BlackjackAPI from '../api/BlackjackAPI.js';

export const useBlackjackGame = (apiBaseURL = 'http://localhost:8787') => {
  const [api] = useState(() => new BlackjackAPI(apiBaseURL));
  
  // User state
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  // Game state
  const [gameState, setGameState] = useState(null);
  const [selectedHand, setSelectedHand] = useState(null);

  // Initialize or load existing user
  useEffect(() => {
    const loadUser = async () => {
      try {
        const userId = localStorage.getItem('userId');
        if (userId) {
          const userData = await api.getUser(userId);
          setUser(userData);
        }
      } catch (err) {
        console.error('Failed to load user:', err);
      }
    };
    loadUser();
  }, [api]);

  // Register new user
  const registerUser = useCallback(async (username) => {
    
    setError(null);
    try {
      const newUser = await api.registerUser(username);
      setUser(newUser);
      return newUser;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api]);

  // Create new game
  const startGame = useCallback(async () => {
    if (!user) throw new Error('No user selected');
    
    
    setError(null);
    try {
      const newGameState = await api.createGameSession(user.id);
      setGameState(newGameState);
      setSelectedHand(null);
      return newGameState;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api, user]);

  // Place bet and start hand
  const placeBet = useCallback(async (bet) => {
    if (!gameState) throw new Error('No active game');
    
    
    setError(null);
    try {
      const hand = await api.startHand(bet, gameState.id);
      setSelectedHand(hand);
      
      // Refresh game state
      const updated = await api.getGameState(gameState.id);
      setGameState(updated);
      
      return hand;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api, gameState]);

  // Hit
  const hit = useCallback(async (handId = selectedHand?.id) => {
    if (!gameState || !handId) throw new Error('No active hand');
    
    
    setError(null);
    try {
      const updatedHand = await api.hit(handId, gameState.id);
      setSelectedHand(updatedHand);
      if (updatedHand.status !== 'active') {
        setSelectedHand(null);
      }

      const updated = await api.getGameState(gameState.id);
      setGameState(updated);
      
      return updatedHand;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api, gameState, selectedHand]);

  // Stand
  const stand = useCallback(async (handId = selectedHand?.id) => {
    if (!gameState || !handId) throw new Error('No active hand');
    
    
    setError(null);
    try {
      const result = await api.stand(handId, gameState.id);
      
      const updated = await api.getGameState(gameState.id);
      setGameState(updated);
      
      // Refresh user to get updated balance
      const updatedUser = await api.getUser(user.id);
      setUser(updatedUser);
      
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api, gameState, selectedHand, user]);

  // Split
  const split = useCallback(async (handId = selectedHand?.id) => {
    if (!gameState || !handId) throw new Error('No active hand');
    
    
    setError(null);
    try {
      const hands = await api.split(handId, gameState.id);
      
      const updated = await api.getGameState(gameState.id);
      setGameState(updated);
      
      // Refresh user to get updated balance
      const updatedUser = await api.getUser(user.id);
      setUser(updatedUser);
      
      return hands;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api, gameState, selectedHand, user]);

  // Double down
  const doubleDown = useCallback(async (handId = selectedHand?.id) => {
    if (!gameState || !handId) throw new Error('No active hand');
    
    
    setError(null);
    try {
      const doubledHand = await api.doubleDown(handId, gameState.id);
      setSelectedHand(doubledHand);
      
      const updated = await api.getGameState(gameState.id);
      setGameState(updated);
      
      // Refresh user to get updated balance
      const updatedUser = await api.getUser(user.id);
      setUser(updatedUser);
      
      return doubledHand;
    } catch (err) {
      setError(err.message);
      throw err;
    } 
  }, [api, gameState, selectedHand, user]);

  // Unlock achievement
  const unlockAchievement = useCallback(async (achievementId) => {
    if (!user) throw new Error('No user selected');
    
    try {
      const updatedUser = await api.unlockAchievement(achievementId, user.id);
      setUser(updatedUser);
      return updatedUser;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [api, user]);

  // Unlock item
  const unlockItem = useCallback(async (itemId) => {
    if (!user) throw new Error('No user selected');
    
    try {
      const updatedUser = await api.unlockItem(itemId, user.id);
      setUser(updatedUser);
      return updatedUser;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [api, user]);

  // Get leaderboard
  const getLeaderboard = useCallback(async (limit = 10) => {
    try {
      return await api.getLeaderboard(limit);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [api]);

  // Get player data
  const getPlayerData = useCallback(async () => {
    if (!user) throw new Error('No user selected');
    
    try {
      return await api.getPlayerData(user.id);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [api, user]);

  // Clear session
  const logout = useCallback(() => {
    api.clearSession();
    setUser(null);
    setGameState(null);
    setSelectedHand(null);
  }, [api]);

  return {
    // State
    user,
    gameState,
    selectedHand,
    error,

    // User methods
    registerUser,
    logout,

    // Game methods
    startGame,
    placeBet,
    hit,
    stand,
    split,
    doubleDown,

    // Player data methods
    unlockAchievement,
    unlockItem,
    getPlayerData,
    getLeaderboard,

    // API client (for direct access if needed)
    api,
  };
};
