export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'employee';
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  priority?: string;
  status: string;
  reporter_name?: string;
  created_at: string;
}

export interface TimelineEvent {
  id: string;
  incident_id: string;
  type: 'log' | 'chat' | 'manual' | 'instruction';
  timestamp: string;
  content: string;
  user_name?: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (userData: User, token: string) => void;
  logout: () => void;
}
