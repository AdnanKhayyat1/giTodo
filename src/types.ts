export interface Commit {
  id: string;
  message: string;
  parents: string[];
  timestamp: number;
  completed: boolean;
}

export interface Branch {
  name: string;
  headCommitId: string | null;
}

export interface GitState {
  branches: Record<string, Branch>;
  commits: Record<string, Commit>;
  currentBranch: string;
  logs: string[];
}

