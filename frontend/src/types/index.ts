export interface SearchFormData {
  groups: string[];
  keywords: string[];
  blacklist: string[];
  dateFrom: string;
  dateTo: string;
  isMonitoring: boolean;
  forwardTo: string;
}

export interface Search {
  id: string;
  createdAt: string;
  updatedAt: string;
  groups: string[];
  keywords: string[];
  blacklist: string[];
  dateFrom: string | null;
  dateTo: string | null;
  isMonitoring: boolean;
  monitorStatus: 'IDLE' | 'RUNNING' | 'PAUSED' | 'ERROR';
  forwardTo: string | null;
  _count?: { results: number };
}

export interface SearchResult {
  id: string;
  createdAt: string;
  searchId: string;
  messageId: number;
  groupUsername: string;
  groupTitle: string | null;
  senderName: string | null;
  text: string | null;
  price: string | null;
  photoUrls: string[];
  messageUrl: string;
  postedAt: string;
}
