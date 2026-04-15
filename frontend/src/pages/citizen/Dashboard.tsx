import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Droplets, TrendingUp, Award, LogOut } from 'lucide-react';
import { Button } from '../../components/shared/Button';
import { StatCard } from '../../components/shared/StatCard';
import { LeakCard } from '../../components/shared/LeakCard';
import { Map } from '../../components/shared/Map';
import { useAuthStore } from '../../stores/authStore';
import { useLeakStore } from '../../stores/leakStore';
import { leakAPI } from '../../services/api';
import axios from 'axios';
import { LeaderboardPreview } from '../../components/citizen/LeaderboardPreview';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const CitizenDashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, refreshUser } = useAuthStore();
  const { setLeaks, setLoading } = useLeakStore();

  const [userStats, setUserStats] = useState<any>(null);
  const [recentLeaks, setRecentLeaks] = useState<any[]>([]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([19.0760, 72.8777]);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      setTimeout(() => setSuccessMessage(''), 5000);
    }

    // ✅ REFRESH DATA IF FLAG IS SET
    if (location.state?.refreshData) {
      fetchData();
      // Clear the state to prevent infinite refresh
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  useEffect(() => {
    fetchData();
    
    // ✅ AUTO-REFRESH EVERY 30 SECONDS
    const interval = setInterval(() => {
      fetchData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      // ✅ REFRESH USER DATA
      await refreshUser();

      const [statsRes, leaksRes] = await Promise.all([
        axios.get(`${API_URL}/analytics/user`, {
          headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
        }),
        leakAPI.getLeaks({ limit: '20' })
      ]);

      setUserStats(statsRes.data);
      setRecentLeaks(leaksRes.data.leaks);
      setLeaks(leaksRes.data.leaks);

      if (leaksRes.data.leaks.length > 0) {
        const firstLeak = leaksRes.data.leaks[0];
        setMapCenter([firstLeak.latitude, firstLeak.longitude]);
      }

    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  // ... rest of component

  const handleUpvote = async (leakId: string) => {
    try {
      await leakAPI.upvoteLeak(leakId);
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to upvote');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!userStats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-gradient-to-r from-primary-500 to-primary-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-1">Welcome back, {user?.name}! 👋</h1>
              <p className="text-primary-100">Together, we're saving every drop</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-2xl font-bold">{user?.points}</div>
                <div className="text-xs text-primary-200">Points</div>
              </div>
              <Button onClick={handleLogout} variant="secondary" className="flex items-center gap-2">
                <LogOut size={16} />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {successMessage && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <p className="text-green-800 font-medium">✅ {successMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Leaks Reported"
            value={userStats.stats.leaksReported}
            icon={Droplets}
            color="blue"
          />
          <StatCard
            title="Water Saved"
            value={`${(userStats.stats.waterSaved / 1000).toFixed(1)}K L`}
            subtitle="Liters saved"
            icon={TrendingUp}
            color="green"
          />
          <StatCard
            title="Your Rank"
            value={`#${userStats.stats.rank}`}
            subtitle={userStats.user.badge}
            icon={Award}
            color="purple"
          />
          <StatCard
            title="Upvotes Received"
            value={userStats.stats.upvotesReceived}
            icon={Award}
            color="orange"
          />
        </div>

        <div className="mb-8">
          <Button 
            onClick={() => navigate('/citizen/report')}
            className="w-full md:w-auto flex items-center justify-center gap-2 text-lg py-4 px-8"
          >
            <Plus size={24} />
            Report Water Leak
          </Button>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">📍 Leaks Near You</h2>
          <Map
            center={mapCenter}
            zoom={12}
            markers={recentLeaks.slice(0, 50).map(leak => ({
              id: leak.id,
              position: [leak.latitude, leak.longitude],
              severity: leak.severity,
              address: leak.address,
              status: leak.status
            }))}
            height="400px"
          />
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-6">Recent Leak Reports</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentLeaks.slice(0, 6).map(leak => (
              <LeakCard
                key={leak.id}
                leak={leak}
                onClick={() => {}}
                onUpvote={() => handleUpvote(leak.id)}
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">🏆 Top Contributors</h2>
            <button 
              onClick={() => navigate('/citizen/leaderboard')}
              className="text-sm text-primary-500 hover:underline"
            >
              View Full Leaderboard →
            </button>
          </div>
          <LeaderboardPreview />
        </div>
      </div>
    </div>
  );
};