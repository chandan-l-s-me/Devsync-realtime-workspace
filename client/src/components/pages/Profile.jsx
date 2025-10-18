import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '@/lib/auth';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchUser() {
      try {
        const userInfo = await auth.me();
        setUser(userInfo);
      } catch (error) {
        console.error('Failed to fetch user:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
  }, []);

  const handleLogout = async () => {
    try {
      await auth.logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/login');
    }
  };

  const handleBack = () => {
    navigate('/app');
  };

  const getInitials = (username) => {
    if (!username) return 'U';
    return username.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-premium flex items-center justify-center">
        <div className="text-muted/70">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-premium flex items-center justify-center">
        <div className="text-red-400">Failed to load user data</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-premium p-4">
      <div className="max-w-2xl mx-auto mt-8">
        <button
          className="mb-6 btn btn-ghost flex items-center gap-2"
          onClick={handleBack}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Dashboard
        </button>
        
        <div className="card p-8">
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            <div className="mb-6">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt="avatar"
                  className="w-24 h-24 rounded-full border-4 border-white/10 shadow-soft"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/80 flex items-center justify-center border-4 border-white/10 shadow-soft">
                  <span className="text-white text-2xl font-bold">
                    {getInitials(user.username)}
                  </span>
                </div>
              )}
            </div>
            
            {/* User Info */}
            <h1 className="text-2xl font-bold text-white mb-2">
              {user.username || 'User'}
            </h1>
            <p className="text-muted/70 mb-6">{user.email}</p>
            
            {/* User Stats */}
            <div className="grid grid-cols-2 gap-4 w-full max-w-sm mb-8">
              <div className="bg-surface/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-white">0</div>
                <div className="text-sm text-muted/70">Projects</div>
              </div>
              <div className="bg-surface/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-white">0</div>
                <div className="text-sm text-muted/70">Files</div>
              </div>
            </div>
            
            {/* Account Info */}
            <div className="w-full space-y-4 mb-8">
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-muted/70">Member since</span>
                <span className="text-white">
                  {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-muted/70">Last active</span>
                <span className="text-white">
                  {user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Unknown'}
                </span>
              </div>
            </div>
            
            {/* Actions */}
            <div className="flex gap-3 w-full max-w-sm">
              <button
                className="flex-1 btn btn-ghost"
                onClick={() => {
                  // Add edit profile functionality here
                  console.log('Edit profile clicked');
                }}
              >
                Edit Profile
              </button>
              <button
                className="flex-1 btn btn-primary"
                onClick={handleLogout}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}