import React, { useState } from 'react';
import { MapPin, Clock, Droplets, ThumbsUp, MessageCircle, Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from './Button';
import { leakAPI } from '../../services/api';
import axios from 'axios';
import { useAuthStore } from '../../stores/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface LeakCardProps {
  leak: {
    id: string;
    photoUrl: string;
    address: string;
    severity: string;
    status: string;
    waterLossRate: number;
    createdAt: string;
    _count: {
      upvotes: number;
      comments: number;
    };
  };
  onClick?: () => void;
  onUpdate?: () => void;
}

export const LeakCard: React.FC<LeakCardProps> = ({ leak, onClick, onUpdate }) => {
  const { user } = useAuthStore();
  const [isUpvoted, setIsUpvoted] = useState(false);
  const [upvoteCount, setUpvoteCount] = useState(leak._count.upvotes);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const severityColors: { [key: string]: string } = {
    MINOR: 'bg-green-100 text-green-800',
    MODERATE: 'bg-yellow-100 text-yellow-800',
    SEVERE: 'bg-orange-100 text-orange-800',
    CRITICAL: 'bg-red-100 text-red-800'
  };

  const statusColors: { [key: string]: string } = {
    REPORTED: 'bg-blue-100 text-blue-800',
    VERIFIED: 'bg-purple-100 text-purple-800',
    IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
    RESOLVED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-gray-100 text-gray-800'
  };

  const handleUpvoteToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      if (isUpvoted) {
        await axios.delete(`${API_URL}/leaks/${leak.id}/upvote`, {
          headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
        });
        setUpvoteCount(prev => prev - 1);
      } else {
        await leakAPI.upvoteLeak(leak.id);
        setUpvoteCount(prev => prev + 1);
      }
      setIsUpvoted(!isUpvoted);
      onUpdate?.();
    } catch (error: any) {
      console.error('Upvote error:', error);
    }
  };

  const handleShowComments = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowComments(!showComments);
    
    if (!showComments && comments.length === 0) {
      await fetchComments();
    }
  };

  const fetchComments = async () => {
    setIsLoadingComments(true);
    try {
      const response = await axios.get(`${API_URL}/leaks/${leak.id}`, {
        headers: { Authorization: `Bearer ${useAuthStore.getState().token}` }
      });
      setComments(response.data.leak.comments || []);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setIsLoadingComments(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    try {
      const response = await axios.post(
        `${API_URL}/leaks/${leak.id}/comment`,
        { content: newComment },
        { headers: { Authorization: `Bearer ${useAuthStore.getState().token}` } }
      );
      
      setComments([response.data.comment, ...comments]);
      setNewComment('');
      onUpdate?.();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to add comment');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow">
      <div className="relative h-48 bg-gray-200 cursor-pointer" onClick={onClick}>
        <img 
          src={`http://localhost:5000${leak.photoUrl}`}
          alt="Leak"
          className="w-full h-full object-cover"
          onError={(e) => {
          const target = e.target as HTMLImageElement;
     // ✅ BETTER FALLBACK WITH UNIQUE IMAGES
          target.src = `https://picsum.photos/seed/${leak.id}/400/300`;
          }}
        />
        <div className="absolute top-3 right-3 flex gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${severityColors[leak.severity]}`}>
            {leak.severity}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[leak.status]}`}>
            {leak.status}
          </span>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start gap-2 mb-3 cursor-pointer" onClick={onClick}>
          <MapPin size={16} className="text-gray-400 mt-1 flex-shrink-0" />
          <p className="text-sm text-gray-700 font-medium line-clamp-2">{leak.address}</p>
        </div>

        <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <Clock size={14} />
            <span>{formatDistanceToNow(new Date(leak.createdAt), { addSuffix: true })}</span>
          </div>
          <div className="flex items-center gap-1">
            <Droplets size={14} />
            <span>{leak.waterLossRate.toLocaleString()} L/hr</span>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t">
          <button 
            onClick={handleUpvoteToggle}
            className={`flex items-center gap-1 text-sm transition ${
              isUpvoted 
                ? 'text-primary-500 font-medium' 
                : 'text-gray-600 hover:text-primary-500'
            }`}
          >
            <ThumbsUp size={16} fill={isUpvoted ? 'currentColor' : 'none'} />
            <span>{upvoteCount}</span>
          </button>

          <button 
            onClick={handleShowComments}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-primary-500 transition"
          >
            <MessageCircle size={16} />
            <span>{comments.length || leak._count.comments}</span>
          </button>

          <button 
            onClick={onClick}
            className="ml-auto text-sm text-primary-500 font-medium hover:underline"
          >
            Details →
          </button>
        </div>

        {showComments && (
          <div className="mt-4 pt-4 border-t" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleAddComment} className="mb-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  maxLength={200}
                  className="flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  type="submit"
                  disabled={!newComment.trim() || isSubmittingComment}
                  className="px-3 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 transition"
                >
                  <Send size={16} />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">{newComment.length}/200</p>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {isLoadingComments ? (
                <div className="text-center py-4 text-sm text-gray-500">Loading...</div>
              ) : comments.length === 0 ? (
                <div className="text-center py-4 text-sm text-gray-500">No comments yet</div>
              ) : (
                comments.map((comment: any) => (
                  <div key={comment.id} className="bg-gray-50 rounded p-3 text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-gray-900">{comment.user.name}</span>
                      <span className="text-xs text-gray-500">
                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-gray-700">{comment.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};