export type TaskCategory = 'assignment' | 'meeting' | 'bill' | 'interview' | 'commitment' | 'other';

export interface Subtask {
  id: string;
  text: string;
  durationMinutes: number;
  completed: boolean;
}

export interface Shortcut {
  id: string;
  title: string;
  type: 'email' | 'outline' | 'template' | 'resource' | 'text';
  content: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  deadline: string; // ISO String
  priority: 'high' | 'medium' | 'low';
  importanceScore: number; // 1-10
  urgencyScore: number;    // 1-10
  effortScore: number;     // 1-10
  status: 'pending' | 'in_progress' | 'completed' | 'missed';
  actionPlan: Subtask[];
  roadblocks: string[];
  timeAllocated?: {
    date: string; // YYYY-MM-DD
    startTime: string; // HH:MM
    endTime: string; // HH:MM
  };
  crisisShortcuts?: Shortcut[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  taskId?: string; // Optional context linking the chat to a specific task
}

export interface ProductivityQuote {
  quote: string;
  author: string;
  context: string;
}
