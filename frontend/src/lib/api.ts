import type { Search, SearchFormData, SearchResult } from '@/types';

// Браузер обращается к бэкенду напрямую — оба порта открыты на localhost
const BASE =
  typeof window !== 'undefined'
    ? 'http://localhost:3001/api'   // браузер → напрямую к бэкенду
    : 'http://backend:3001/api';    // SSR → через Docker-сеть

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as T;

  return res.json();
}

export const api = {
  createSearch: (data: SearchFormData) =>
    apiFetch<Search>('/searches', {
      method: 'POST',
      body: JSON.stringify({
        groups: data.groups,
        keywords: data.keywords,
        blacklist: data.blacklist,
        dateFrom: data.dateFrom || undefined,
        dateTo: data.dateTo || undefined,
        isMonitoring: data.isMonitoring,
        forwardTo: data.forwardTo || undefined,
      }),
    }),

  listSearches: () => apiFetch<Search[]>('/searches'),

  getSearch: (id: string) => apiFetch<Search>(`/searches/${id}`),

  getResults: (id: string) =>
    apiFetch<SearchResult[]>(`/searches/${id}/results`),

  deleteSearch: (id: string) =>
    apiFetch<void>(`/searches/${id}`, { method: 'DELETE' }),

  stopMonitor: (id: string) =>
    apiFetch<{ message: string }>(`/searches/${id}/stop-monitor`, {
      method: 'POST',
    }),
};
