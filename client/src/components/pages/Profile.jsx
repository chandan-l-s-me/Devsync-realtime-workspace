import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '@/lib/auth.jsx';
import { api } from '@/lib/api';
import Modal from '@/components/common/Modal';
import Toast from '@/components/common/Toast';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    username: '',
    email: '',
    avatar: ''
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [projectCount, setProjectCount] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchUserData() {
      try {
        // Fetch user info
        const userInfo = await auth.me();
        setUser(userInfo);

        // Fetch project count
        const projectsRes = await api.get('/projects');
        const projects = projectsRes.data?.data?.projects || [];
        setProjectCount(projects.length);

        // Calculate total file count across all projects
        let totalFiles = 0;
        for (const project of projects) {
          try {
            const filesRes = await api.get(`/files/project/${project.id}`);
            const files = filesRes.data?.data?.files || [];
            totalFiles += files.length;
          } catch (error) {
            console.error(`Failed to fetch files for project ${project.id}:`, error);
          }
        }
        setFileCount(totalFiles);

      } catch (error) {
        console.error('Failed to fetch user data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchUserData();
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

  const handleEditProfile = () => {
    console.log('Edit Profile button clicked');
    console.log('Current user:', user);
    setEditForm({
      username: user.username || '',
      email: user.email || '',
      avatar: user.avatar || ''
    });
    setShowEditModal(true);
    console.log('Modal should be opening, showEditModal:', true);
  };


  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdateLoading(true);

    try {
      // Only send fields that have changed
      const updateData = {};
      if (editForm.username !== user.username) updateData.username = editForm.username;
      if (editForm.email !== user.email) updateData.email = editForm.email;
      if (editForm.avatar !== user.avatar) updateData.avatar = editForm.avatar;

      if (Object.keys(updateData).length === 0) {
        setToast({ type: 'info', message: 'No changes to save' });
        setShowEditModal(false);
        return;
      }

      const response = await auth.updateProfile(updateData);
      
      if (response.success) {
        setUser(response.data.user);
        setToast({ type: 'success', message: 'Profile updated successfully!' });
        setShowEditModal(false);
      } else {
        setToast({ type: 'error', message: response.message || 'Failed to update profile' });
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setToast({ 
        type: 'error', 
        message: error.response?.data?.message || 'Failed to update profile' 
      });
    } finally {
      setUpdateLoading(false);
    }
  };

  const showToast = (toastData) => {
    setToast(toastData);
    setTimeout(() => setToast(null), 3000);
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
                <div className="text-2xl font-bold text-white">{projectCount}</div>
                <div className="text-sm text-muted/70">Projects</div>
              </div>
              <div className="bg-surface/50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-white">{fileCount}</div>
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
                onClick={handleEditProfile}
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

      {/* Edit Profile Modal */}
      <Modal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Profile"
      >
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">
              Username
            </label>
            <input
              type="text"
              name="username"
              value={editForm.username}
              onChange={handleFormChange}
              className="w-full px-3 py-2 bg-surface/50 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="Enter username"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={editForm.email}
              onChange={handleFormChange}
              className="w-full px-3 py-2 bg-surface/50 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="Enter email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">
              Avatar URL (optional)
            </label>
            <input
              type="url"
              name="avatar"
              value={editForm.avatar}
              onChange={handleFormChange}
              className="w-full px-3 py-2 bg-surface/50 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="https://example.com/avatar.jpg"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="flex-1 btn btn-ghost"
              disabled={updateLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 btn btn-primary"
              disabled={updateLoading}
            >
              {updateLoading ? 'Updating...' : 'Update Profile'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Toast */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}