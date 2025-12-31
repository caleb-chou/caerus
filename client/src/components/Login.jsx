import React, { useState } from 'react';

const Login = ({ onLogin }) => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        const endpoint = isRegistering ? 'http://localhost:3000/api/register' : 'http://localhost:3000/api/login';

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();

            if (res.ok) {
                onLogin(data.user);
            } else {
                setError(data.error || 'Authentication failed');
            }
        } catch (err) {
            setError('Server connection failed. Is the server running?');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden font-sans text-white">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a1a1a_0%,_#000000_100%)]"></div>

            <div className="relative z-10 w-full max-w-xl p-12 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl">
                <h1 className="text-6xl font-black italic tracking-tighter text-center mb-4 text-gold">ANTIGRAVITY</h1>
                <h2 className="text-2xl text-center text-white/50 mb-12">{isRegistering ? 'Create Account' : 'Welcome Back'}</h2>

                <form onSubmit={handleSubmit} className="space-y-8">
                    <div>
                        <label className="block text-sm uppercase text-white/40 mb-3 font-bold tracking-wider">Username</label>
                        <input
                            type="text"
                            required
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-6 py-4 text-xl text-white focus:outline-none focus:border-gold transition-colors"
                            placeholder="Enter username"
                        />
                    </div>
                    <div>
                        <label className="block text-sm uppercase text-white/40 mb-3 font-bold tracking-wider">Password</label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-6 py-4 text-xl text-white focus:outline-none focus:border-gold transition-colors"
                            placeholder="••••••••"
                        />
                    </div>

                    {error && (
                        <div className="text-red-400 text-lg text-center bg-red-900/20 p-4 rounded-xl border border-red-500/20">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gold hover:bg-yellow-500 text-black font-bold py-5 rounded-xl text-xl uppercase tracking-wide transition-transform active:scale-95 disabled:opacity-50"
                    >
                        {isLoading ? 'Processing...' : (isRegistering ? 'Start Playing' : 'Login')}
                    </button>
                </form>

                <div className="mt-8 text-center">
                    <button
                        onClick={() => setIsRegistering(!isRegistering)}
                        className="text-base text-white/40 hover:text-white transition-colors"
                    >
                        {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
