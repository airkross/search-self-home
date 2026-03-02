import { create } from 'zustand';
import type { Search, SearchResult } from '@/types';

interface SearchState {
  searches: Search[];
  currentSearch: Search | null;
  results: SearchResult[];
  isLoading: boolean;
  error: string | null;

  setSearches: (s: Search[]) => void;
  setCurrentSearch: (s: Search | null) => void;
  setResults: (r: SearchResult[]) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  addResult: (r: SearchResult) => void;
  removeSearch: (id: string) => void;
  updateSearch: (id: string, patch: Partial<Search>) => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  searches: [],
  currentSearch: null,
  results: [],
  isLoading: false,
  error: null,

  setSearches: (searches) => set({ searches }),
  setCurrentSearch: (currentSearch) => set({ currentSearch }),
  setResults: (results) => set({ results }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  addResult: (r) => set((s) => ({ results: [r, ...s.results] })),
  removeSearch: (id) =>
    set((s) => ({ searches: s.searches.filter((x) => x.id !== id) })),
  updateSearch: (id, patch) =>
    set((s) => ({
      searches: s.searches.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    })),
}));
