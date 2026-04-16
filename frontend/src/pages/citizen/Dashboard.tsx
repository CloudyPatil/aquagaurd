import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Droplets, TrendingUp, Award, LogOut, RefreshCw } from 'lucide-react';
import { Button } from '../../components/shared/Button';
import { StatCard } from '../../components/shared/StatCard';
import { LeakCard } from '../../components/shared/LeakCard';
import { Map } from '../../components/shared/Map';
import { LeaderboardPreview } from '../../components/citizen/LeaderboardPreview';
import { useAuthStore } from '../../stores/authStore';
import { useLeakStore } from '../../stores/leakStore';
import { leakAPI } from '../../services/api';
import axios from 'axios';

const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000/api';

export const CitizenDashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, refreshUser } = useAuthStore();
  const { setLeaks, setLoading } = useLeakStore();

  const [userStats, setUserStats] = useState<any>(null);
  const [recentLeaks, setRecentLeaks] = useState<any[]>([]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([19.0760, 72.8777]);
  const [successMessage, setSuccessMessage] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      setTimeout(() => setSuccessMessage(''), 5000);
    }

    if (location.state?.refreshData) {
      fetchData();
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      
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
      setLastUpdate(new Date());

      if (leaksRes.data.leaks.length > 0) {
        const firstLeak = leaksRes.data.leaks[0];
        setMapCenter([firstLeak.latitude, firstLeak.longitude]);
      }

    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [refreshUser, setLeaks, setLoading]);

  useEffect(() => {
    fetchData();
    
    const interval = setInterval(() => {
      fetchData();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchData]);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    fetchData();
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
              <h1 className="text-3xl font-bold mb-1">Welcome back, {user?.name}!</h1>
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
            <p className="text-green-800 font-medium">{successMessage}</p>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-gray-500">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </div>
          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 text-sm text-primary-600 hover:bg-primary-50 rounded-lg transition"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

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
          <h2 className="text-xl font-bold mb-4">Leaks Near You</h2>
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
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Recent Leak Reports</h2>
            <span className="text-sm text-gray-500">
              {recentLeaks.length} active leaks
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentLeaks.slice(0, 6).map(leak => (
              <LeakCard
                key={leak.id}
                leak={leak}
                onClick={() => {}}
                onUpdate={fetchData}
              />
            ))}
          </div>
        </div>

        <LeaderboardPreview />
      </div>
    </div>
  );
};