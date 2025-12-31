import { useState, useEffect } from 'react'

import PlayingCard from './PlayingCard.jsx';
import BlackjackTable from './BlackjackTable.jsx';
import Login from './Login.jsx';
import BlackjackAPI from './api/BlackjackAPI.js';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [api] = useState(new BlackjackAPI());

  useEffect(() => {
    // Check if user is already authenticated on mount
    if (api.isAuthenticated()) {
      setIsAuthenticated(true);
      setUser({
        id: api.userId,
        username: localStorage.getItem('username'),
        roles: JSON.parse(localStorage.getItem('userRoles') || '[]'),
      });
    }
  }, [api]);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    api.logout();
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <div>
      {isAuthenticated ? (
        <>
          <div style={{ textAlign: 'center', padding: '10px', background: '#f0f0f0' }}>
            <span>Welcome, <strong>{user?.username}</strong></span>
            <button
              onClick={handleLogout}
              style={{
                marginLeft: '20px',
                padding: '8px 16px',
                background: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              Logout
            </button>
          </div>
          <BlackjackTable />
        </>
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </div>
  );
}

export default App
