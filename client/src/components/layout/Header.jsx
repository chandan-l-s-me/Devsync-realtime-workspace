import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '@/lib/auth';

export default function Header({ onRun, socketConnected }) {
  const [user, setUser] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchUser() {
      try {
        const userInfo = await auth.me();
        setUser(userInfo);
      } catch (error) {
        console.error('Failed to fetch user:', error);
      }
    }
    fetchUser();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await auth.logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
      // Force logout even if API call fails
      navigate('/login');
    }
  };

  const handleProfileClick = () => {
    setShowDropdown(false);
    navigate('/profile');
  };

  const getInitials = (username) => {
    if (!username) return 'U';
    return username.substring(0, 2).toUpperCase();
  };

  return (
    <header className="h-14 w-full border-b border-white/10 header-light flex items-center justify-between px-4 relative z-50" style={{ overflow: 'visible' }}>
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg flex items-center justify-center">
          <img
            src="/src/img/logo.png"
            alt="DevSync Logo"
            className="w-full h-full object-contain rounded-lg"
          />
        </div>
        <div className="flex flex-col leading-none">
          <span className="text-white/90 font-semibold tracking-wide">DevSync</span>
          <span className="text-[10px] text-muted/60">Premium Workspace</span>
        </div>
        <span className="badge ml-2">beta</span>
        <div className={`ml-2 w-2 h-2 rounded-full ${socketConnected ? 'bg-green-400' : 'bg-red-400'}`} title={socketConnected ? 'Real-time connected' : 'Real-time disconnected'}></div>
      </div>
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost">Docs</button>
        <button onClick={onRun} className="btn btn-primary">Run</button>
        {socketConnected && (
          <button 
            className="btn btn-ghost text-xs"
            onClick={() => {
              console.log('Socket connection test - emitting test event')
              // This will help debug if Socket.IO is working
            }}
            title="Socket.IO connected"
          >
            🔗 Live
          </button>
        )}
        <div className="relative" ref={dropdownRef}>
          <div
            className="h-8 w-8 rounded-full overflow-hidden border border-white/10 cursor-pointer hover:border-white/20 transition-colors"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt="avatar"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-primary/80 flex items-center justify-center">
                <span className="text-white text-sm font-semibold">
                  {getInitials(user?.username)}
                </span>
              </div>
            )}
          </div>
          
          {/* Dropdown Menu */}
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-64 bg-surface/95 backdrop-blur-xl border border-white/10 rounded-lg shadow-soft z-[9999] overflow-hidden">
              {/* User Info Section */}
              <div className="px-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full overflow-hidden border border-white/10">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt="avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-primary/80 flex items-center justify-center">
                        <span className="text-white text-sm font-semibold">
                          {getInitials(user?.username)}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">
                      {user?.username || 'User'}
                    </p>
                    <p className="text-muted/70 text-sm truncate">
                      {user?.email || 'user@example.com'}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Menu Items */}
              <div className="py-1">
                <button
                  onClick={handleProfileClick}
                  className="w-full px-4 py-2 text-left text-muted hover:bg-white/5 hover:text-white transition-colors flex items-center gap-3"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Profile Settings
                </button>
                
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    // Add any account settings functionality here
                  }}
                  className="w-full px-4 py-2 text-left text-muted hover:bg-white/5 hover:text-white transition-colors flex items-center gap-3"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Account Settings
                </button>
                
                <div className="border-t border-white/10 my-1"></div>
                
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors flex items-center gap-3"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}