import { create } from 'zustand';

export interface Leak {
  id: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  address: string;
  severity: string;
  category: string;
  status: string;
  priorityScore: number;
  waterLossRate: number;
  createdAt: string;
  reporter: {
    id: string;
    name: string;
  };
  _count: {
    upvotes: number;
    comments: number;
  };
}

interface LeakState {
  leaks: Leak[];
  selectedLeak: Leak | null;
  isLoading: boolean;
  
  setLeaks: (leaks: Leak[]) => void;
  addLeak: (leak: Leak) => void;
  selectLeak: (leak: Leak | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useLeakStore = create<LeakState>((set) => ({
  leaks: [],
  selectedLeak: null,
  isLoading: false,

  setLeaks: (leaks) => set({ leaks }),
  addLeak: (leak) => set((state) => ({ leaks: [leak, ...state.leaks] })),
  selectLeak: (leak) => set({ selectedLeak: leak }),
  setLoading: (loading) => set({ isLoading: loading })
}));