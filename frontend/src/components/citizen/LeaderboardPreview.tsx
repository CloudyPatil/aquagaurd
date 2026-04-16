import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuthStore } from '../../stores/authStore';

const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000/api';

export const LeaderboardPreview: React.FC = () => {
  const navigate = useNavigate();
  const [topUsers, setTopUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTopUsers();
    
    // Refresh every minute
    const interval = setInterval(fetchTopUsers, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchTopUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/analytics/leaderboard?limit=5`, {
        headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
      });
      setTopUsers(response.data.leaderboard);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getRankStyle = (rank: number) => {
    if (rank === 1) return 'text-yellow-500 font-bold';
    if (rank === 2) return 'text-gray-400 font-bold';
    if (rank === 3) return 'text-orange-400 font-bold';
    return 'text-gray-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Trophy className="text-primary-500" size={20} />
          Top Contributors
        </h2>
        <button 
          onClick={() => navigate('/citizen/leaderboard')}
          className="text-sm text-primary-500 hover:underline font-medium"
        >
          View All →
        </button>
      </div>

      <div className="space-y-3">
        {topUsers.map((user) => (
          <div 
            key={user.userId}
            className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
          >
            <div className={`text-xl w-10 text-center ${getRankStyle(user.rank)}`}>
              #{user.rank}
            </div>
            <div className="flex-1">
              <div className="font-medium text-gray-900">{user.name}</div>
              <div className="text-xs text-gray-500">
                {user.leaksReported} reports
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-primary-600">{user.points}</div>
              <div className="text-xs text-gray-500">points</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};