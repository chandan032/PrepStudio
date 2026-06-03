export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type Status = 'PENDING' | 'ATTEMPTED' | 'SOLVED' | 'NEEDS_REVIEW';

export interface Topic {
  id: string;
  name: string;
}

export interface Sheet {
  id: string;
  name: string;
  description?: string;
  questionIds: string[];
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  url: string;
  size: number;
}

export interface Solution {
  id: string;
  questionId: string;
  code: string;
  language: string;
  notes?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  attachments?: Attachment[];
  drawing?: string; // Data URL
  createdAt: string;
}

export interface SystemDesignNote {
  id: string;
  title: string;
  topic: string;
  content: string;
  attachments?: Attachment[];
  drawing?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  title: string;
  description: string;
  url?: string;
  difficulty: Difficulty;
  status: Status;
  topicIds: string[];
  companies: string[];
  testCases: { input: string; expected: string }[];
  sheetId?: string;
  createdAt: string;
  updatedAt: string;
}
