/**
 * Blackjack Game API Client
 * Frontend integration for Cloudflare Workers backend
 */

class BlackjackAPI {
  constructor(baseURL = 'http://localhost:8787') {
    this.baseURL = baseURL;
    this.userId = localStorage.getItem('userId');
    this.gameId = localStorage.getItem('gameId');
    this.token = this.getTokenFromCookie();
  }

  getTokenFromCookie() {
    const name = 'authToken=';
    const decodedCookie = decodeURIComponent(document.cookie);
    const cookieArray = decodedCookie.split(';');
    for (let cookie of cookieArray) {
      cookie = cookie.trim();
      if (cookie.indexOf(name) === 0) {
        return cookie.substring(name.length);
      }
    }
    return null;
  }

  setTokenCookie(token) {
    document.cookie = `authToken=${token}; path=/; max-age=${24 * 60 * 60}; SameSite=Strict`;
    this.token = token;
  }

  clearTokenCookie() {
    document.cookie = 'authToken=; path=/; max-age=0';
    this.token = null;
  }

  isAuthenticated() {
    return !!this.token && !!this.userId;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    // Add authorization header if token exists
    if (this.token) {
      defaultHeaders['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        headers: { ...defaultHeaders, ...options.headers },
        // credentials: 'include',
        ...options,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error: ${endpoint}`, error);
      throw error;
    }
  }

  // ============ AUTH ENDPOINTS ============

  async login(username, password) {
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (response.success) {
      this.userId = response.user.id;
      this.setTokenCookie(response.token);
      localStorage.setItem('userId', this.userId);
      localStorage.setItem('username', response.user.username);
      localStorage.setItem('userRoles', JSON.stringify(response.user.roles));
    }

    return response.user;
  }

  async logout() {
    this.clearTokenCookie();
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    localStorage.removeItem('userRoles');
    localStorage.removeItem('gameId');
  }

  async registerUser(username) {
    const response = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username }),
    });

    if (response.success) {
      this.userId = response.user.id;
      this.setTokenCookie(response.token);
      localStorage.setItem('userId', this.userId);
    }

    return response.user;
  }

  async getUser(userId = this.userId) {
    const response = await this.request(`/api/users/${userId}`, {
      method: 'GET',
    });

    return response.user;
  }

  // ============ BALANCE ENDPOINTS ============

  async updateBalance(amount, userId = this.userId) {
    const response = await this.request(`/api/users/${userId}/balance`, {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    });

    return response.user;
  }

  // ============ GAME ENDPOINTS ============

  async createGameSession(userId = this.userId) {
    const response = await this.request('/api/games/create', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });

    if (response.success) {
      this.gameId = response.gameState.id;
      localStorage.setItem('gameId', this.gameId);
    }

    return response.gameState;
  }

  async getGameState(gameId = this.gameId) {
    if (!gameId) throw new Error('No game ID set');

    const response = await this.request(`/api/games/${gameId}`, {
      method: 'GET',
    });

    return response.gameState;
  }

  async startHand(bet, gameId = this.gameId) {
    if (!gameId) throw new Error('No game ID set');

    const response = await this.request(`/api/games/${gameId}/hand`, {
      method: 'POST',
      body: JSON.stringify({ bet }),
    });

    return response.hand;
  }

  async hit(handId, gameId = this.gameId) {
    if (!gameId) throw new Error('No game ID set');

    const response = await this.request(`/api/games/${gameId}/hands/${handId}/hit`, {
      method: 'POST',
    });

    return response.hand;
  }

  async stand(handId, gameId = this.gameId) {
    if (!gameId) throw new Error('No game ID set');

    const response = await this.request(`/api/games/${gameId}/hands/${handId}/stand`, {
      method: 'POST',
    });

    return response;
  }

  async split(handId, gameId = this.gameId) {
    if (!gameId) throw new Error('No game ID set');

    const response = await this.request(`/api/games/${gameId}/hands/${handId}/split`, {
      method: 'POST',
    });

    return response.hands;
  }

  async doubleDown(handId, gameId = this.gameId) {
    if (!gameId) throw new Error('No game ID set');

    const response = await this.request(`/api/games/${gameId}/hands/${handId}/double`, {
      method: 'POST',
    });

    return response.hand;
  }

  // ============ PLAYER DATA ENDPOINTS ============

  async updatePlayerData(updates, userId = this.userId) {
    const response = await this.request(`/api/users/${userId}/data`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });

    return response.user;
  }

  async getPlayerData(userId = this.userId) {
    const response = await this.request(`/api/users/${userId}/data`, {
      method: 'GET',
    });

    return response.data;
  }

  async unlockAchievement(achievementId, userId = this.userId) {
    const user = await this.getUser(userId);
    const playerData = user.playerData;

    if (!playerData.achievements.includes(achievementId)) {
      playerData.achievements.push(achievementId);
      return await this.updatePlayerData(playerData, userId);
    }

    return user;
  }

  async unlockItem(itemId, userId = this.userId) {
    const user = await this.getUser(userId);
    const playerData = user.playerData;

    if (!playerData.unlockables.includes(itemId)) {
      playerData.unlockables.push(itemId);
      return await this.updatePlayerData(playerData, userId);
    }

    return user;
  }

  // ============ LEADERBOARD ENDPOINTS ============

  async getLeaderboard(limit = 10) {
    const response = await this.request(`/api/leaderboard?limit=${limit}`, {
      method: 'GET',
    });

    return response.leaderboard;
  }

  // ============ UTILITY ENDPOINTS ============

  async healthCheck() {
    const response = await this.request('/health', {
      method: 'GET',
    });

    return response;
  }

  // Helper: Clear session
  clearSession() {
    this.userId = null;
    this.gameId = null;
    localStorage.removeItem('userId');
    localStorage.removeItem('gameId');
  }
}

export default BlackjackAPI;
