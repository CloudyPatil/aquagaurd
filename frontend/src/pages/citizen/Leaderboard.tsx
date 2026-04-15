import React, { useEffect, useState } from 'react';
import { Trophy, Medal, Droplets, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface LeaderboardUser {
  rank: number;
  userId: string;
  name: string;
  points: number;
  leaksReported: number;
}

export const Leaderboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/analytics/leaderboard?limit=50`, {
        headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
      });
      setLeaderboard(response.data.leaderboard);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getBadge = (leaksReported: number) => {
    if (leaksReported >= 50) return { icon: '💎', name: 'AquaGuard Elite', color: 'text-purple-600' };
    if (leaksReported >= 20) return { icon: '🏅', name: 'Civic Champion', color: 'text-yellow-600' };
    if (leaksReported >= 5) return { icon: '🌊', name: 'Water Warrior', color: 'text-blue-600' };
    return { icon: '⭐', name: 'Newcomer', color: 'text-gray-600' };
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="text-yellow-500" size={32} />;
    if (rank === 2) return <Medal className="text-gray-400" size={28} />;
    if (rank === 3) return <Medal className="text-orange-600" size={28} />;
    return <div className="text-2xl font-bold text-gray-400">#{rank}</div>;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-gradient-to-r from-yellow-500 to-orange-600 text-white">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <button 
            onClick={() => navigate(-1)}
            className="mb-4 p-2 hover:bg-white/20 rounded-lg transition"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="text-center">
            <Trophy size={64} className="mx-auto mb-4" />
            <h1 className="text-4xl font-bold mb-2">🏆 Leaderboard</h1>
            <p className="text-yellow-100 text-lg">Top Water Warriors Making a Difference</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {leaderboard.length >= 3 && (
          <div className="mb-8 flex items-end justify-center gap-4">
            <div className="bg-white rounded-lg shadow-lg p-6 text-center w-40 mb-4">
              <Medal className="text-gray-400 mx-auto mb-2" size={40} />
              <div className="text-6xl mb-2">🥈</div>
              <h3 className="font-bold text-lg mb-1">{leaderboard[1].name}</h3>
              <div className="text-2xl font-bold text-primary-600">{leaderboard[1].points}</div>
              <div className="text-xs text-gray-500">points</div>
            </div>

            <div className="bg-gradient-to-b from-yellow-400 to-yellow-600 text-white rounded-lg shadow-xl p-8 text-center w-48">
              <Trophy className="mx-auto mb-2" size={48} />
              <div className="text-8xl mb-2">👑</div>
              <h3 className="font-bold text-xl mb-1">{leaderboard[0].name}</h3>
              <div className="text-3xl font-bold">{leaderboard[0].points}</div>
              <div className="text-xs opacity-90">points</div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6 text-center w-40 mb-4">
              <Medal className="text-orange-600 mx-auto mb-2" size={40} />
              <div className="text-6xl mb-2">🥉</div>
              <h3 className="font-bold text-lg mb-1">{leaderboard[2].name}</h3>
              <div className="text-2xl font-bold text-primary-600">{leaderboard[2].points}</div>
              <div className="text-xs text-gray-500">points</div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b">
            <h2 className="text-xl font-bold">All Rankings</h2>
          </div>
          <div className="divide-y">
            {leaderboard.map((entry, index) => {
              const badge = getBadge(entry.leaksReported);
              const isCurrentUser = entry.userId === user?.id;

              return (
                <div
                  key={entry.userId}
                  className={`px-6 py-4 flex items-center gap-4 transition ${
                    isCurrentUser ? 'bg-primary-50 border-l-4 border-primary-500' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="w-16 flex justify-center">
                    {getRankIcon(entry.rank)}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg">
                        {entry.name}
                        {isCurrentUser && (
                          <span className="ml-2 text-sm bg-primary-500 text-white px-2 py-1 rounded-full">
                            You
                          </span>
                        )}
                      </h3>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span className={`flex items-center gap-1 ${badge.color}`}>
                        <span>{badge.icon}</span>
                        <span>{badge.name}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Droplets size={14} />
                        {entry.leaksReported} reports
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary-600">{entry.points}</div>
                    <div className="text-xs text-gray-500">points</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 bg-white rounded-lg shadow-md p-6">
          <h3 className="font-bold text-lg mb-4">🎖️ Badge System</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="text-3xl">⭐</div>
              <div>
                <div className="font-medium">Newcomer</div>
                <div className="text-sm text-gray-600">0-4 reports</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="text-3xl">🌊</div>
              <div>
                <div className="font-medium text-blue-600">Water Warrior</div>
                <div className="text-sm text-gray-600">5+ reports</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
              <div className="text-3xl">🏅</div>
              <div>
                <div className="font-medium text-yellow-600">Civic Champion</div>
                <div className="text-sm text-gray-600">20+ reports</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
              <div className="text-3xl">💎</div>
              <div>
                <div className="font-medium text-purple-600">AquaGuard Elite</div>
                <div className="text-sm text-gray-600">50+ reports</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};