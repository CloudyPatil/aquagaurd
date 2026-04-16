import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Clock, TrendingUp, LogOut, Users, Droplets, UserCheck } from 'lucide-react';
import { Button } from '../../components/shared/Button';
import { StatCard } from '../../components/shared/StatCard';
import { Map } from '../../components/shared/Map';
import { useAuthStore } from '../../stores/authStore';
import { leakAPI } from '../../services/api';
import axios from 'axios';

const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000/api';

export const AuthorityDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [leaks, setLeaks] = useState<any[]>([]);
  const [priorityQueue, setPriorityQueue] = useState<any[]>([]);
  const [crews, setCrews] = useState<any[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedLeak, setSelectedLeak] = useState<any>(null);

  useEffect(() => {
    fetchData();
    
    const interval = setInterval(fetchData, 15000); // Refresh every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, leaksRes, crewsRes] = await Promise.all([
        axios.get(`${API_URL}/analytics/overview`, {
          headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
        }),
        leakAPI.getLeaks({ status: 'REPORTED,VERIFIED,IN_PROGRESS' }),
        axios.get(`${API_URL}/crews/available`, {
          headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
        })
      ]);

      setStats(statsRes.data);
      setLeaks(leaksRes.data.leaks);
      setCrews(crewsRes.data.crews);
      
      const sorted = [...leaksRes.data.leaks].sort((a, b) => b.priorityScore - a.priorityScore);
      setPriorityQueue(sorted.slice(0, 10));
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleUpdateStatus = async (leakId: string, newStatus: string) => {
    try {
      await axios.patch(
        `${API_URL}/leaks/${leakId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${useAuthStore.getState().token}` } }
      );
      fetchData();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleAssignCrew = async (crewId: string) => {
    if (!selectedLeak) return;

    try {
      await axios.post(
        `${API_URL}/crews/assign`,
        { leakId: selectedLeak.id, crewId },
        { headers: { Authorization: `Bearer ${useAuthStore.getState().token}` } }
      );
      
      setShowAssignModal(false);
      setSelectedLeak(null);
      fetchData();
      alert('Crew assigned successfully!');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to assign crew');
    }
  };

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const getSeverityColor = (severity: string) => {
    const colors: { [key: string]: string } = {
      MINOR: 'bg-green-100 text-green-800 border-green-200',
      MODERATE: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      SEVERE: 'bg-orange-100 text-orange-800 border-orange-200',
      CRITICAL: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[severity] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-1">Authority Dashboard</h1>
              <p className="text-purple-200">Welcome, {user?.name}</p>
            </div>
            <Button onClick={handleLogout} variant="secondary" className="flex items-center gap-2">
              <LogOut size={16} />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Active Leaks"
            value={stats.activeLeaks}
            icon={AlertTriangle}
            color="orange"
          />
          <StatCard
            title="Resolved"
            value={stats.resolvedLeaks}
            subtitle={`${stats.resolutionRate}% resolution rate`}
            icon={CheckCircle}
            color="green"
          />
          <StatCard
            title="Water Saved"
            value={`${(stats.waterSavedLiters / 1000000).toFixed(2)}M L`}
            subtitle={`₹${(stats.waterSavedCost / 100000).toFixed(1)}L saved`}
            icon={TrendingUp}
            color="blue"
          />
          <StatCard
            title="Available Crews"
            value={crews.length}
            subtitle={`${stats.totalUsers} total citizens`}
            icon={Users}
            color="purple"
          />
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            Map Overview
            <span className="text-sm font-normal text-gray-500">({leaks.length} active)</span>
          </h2>
          <Map
            center={[19.0760, 72.8777]}
            zoom={11}
            markers={leaks.map(leak => ({
              id: leak.id,
              position: [leak.latitude, leak.longitude],
              severity: leak.severity,
              address: leak.address,
              status: leak.status
            }))}
            height="500px"
          />
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              Priority Queue
              <span className="text-sm font-normal text-gray-500">(Top {priorityQueue.length})</span>
            </h2>
          </div>

          <div className="space-y-3">
            {priorityQueue.map((leak, index) => (
              <div 
                key={leak.id}
                className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 transition"
              >
                <div className="text-2xl font-bold text-gray-400 w-12 text-center">
                  #{index + 1}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getSeverityColor(leak.severity)}`}>
                      {leak.severity}
                    </span>
                    <span className="font-medium text-gray-900">{leak.address}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Droplets size={14} />
                      {leak.waterLossRate.toLocaleString()} L/hr
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} />
                      {new Date(leak.createdAt).toLocaleDateString()}
                    </span>
                    <span>Reported by: <strong>{leak.reporter.name}</strong></span>
                  </div>
                  {leak.assignedCrew && (
                    <div className="mt-2 text-sm text-green-600 flex items-center gap-1">
                      <UserCheck size={14} />
                      Assigned to: <strong>{leak.assignedCrew.name}</strong>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-sm text-gray-500 mb-1">Priority</div>
                  <div className="text-2xl font-bold text-orange-600">{leak.priorityScore}</div>
                </div>

                <select
                  value={leak.status}
                  onChange={(e) => handleUpdateStatus(leak.id, e.target.value)}
                  className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="REPORTED">Reported</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="REJECTED">Rejected</option>
                </select>

                <Button 
                  className="text-sm"
                  onClick={() => {
                    setSelectedLeak(leak);
                    setShowAssignModal(true);
                  }}
                  disabled={!!leak.assignedCrewId}
                >
                  {leak.assignedCrewId ? 'Assigned' : 'Assign Crew'}
                </Button>
              </div>
            ))}
          </div>

          {priorityQueue.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <CheckCircle size={48} className="mx-auto mb-3 text-gray-300" />
              <p>No active leaks! Great work!</p>
            </div>
          )}
        </div>
      </div>

      {showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold">Assign Crew</h3>
                <button 
                  onClick={() => {
                    setShowAssignModal(false);
                    setSelectedLeak(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800">
                  <strong>Leak:</strong> {selectedLeak?.address}
                </p>
                <p className="text-sm text-blue-800">
                  <strong>Severity:</strong> {selectedLeak?.severity}
                </p>
                <p className="text-sm text-blue-800">
                  <strong>Reported by:</strong> {selectedLeak?.reporter.name}
                </p>
              </div>

              <h4 className="font-bold mb-4">Available Crews ({crews.length})</h4>
              
              <div className="space-y-3">
                {crews.map((crew) => (
                  <div 
                    key={crew.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h5 className="font-bold text-lg">{crew.name}</h5>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-2">
                          <span>Phone: {crew.phone}</span>
                          <span>Rating: {crew.rating.toFixed(1)}/5.0</span>
                          <span>{crew.totalResolved} resolved</span>
                          <span>Avg {crew.avgResponseTime?.toFixed(1)}h response</span>
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          Current assignments: {crew.assignedLeaks?.length || 0}
                        </div>
                      </div>
                      <Button
                        onClick={() => handleAssignCrew(crew.id)}
                        className="ml-4"
                      >
                        Assign
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {crews.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <UserCheck size={48} className="mx-auto mb-3 text-gray-300" />
                  <p>No crews available at the moment</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};