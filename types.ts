
export interface ResearchStep {
  id: string;
  label: string;
  status: 'pending' | 'loading' | 'completed' | 'error';
  details?: string;
}

export interface ResearchSource {
  title: string;
  uri: string;
}

export interface ResearchResult {
  report: string;
  sources: ResearchSource[];
  timestamp: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export enum ResearchPhase {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SEARCHING = 'SEARCHING',
  SYNTHESIZING = 'SYNTHESIZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export type ResearchDepth = 'lite' | 'standard' | 'deep';

export interface ResearchConfig {
  depth: ResearchDepth;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}
