import { useState, useEffect } from 'react';
import type { GitState, Commit, Branch } from './types';

const generateId = () => Math.random().toString(36).substring(2, 8);

const INITIAL_STATE: GitState = {
  branches: {
    main: { name: 'main', headCommitId: null },
  },
  commits: {},
  currentBranch: 'main',
  logs: [
    'Initialized empty Git repository in /home/user/todo/.git/',
    'Created branch main',
  ],
};

export function useGit() {
  // Load from local storage if available
  const [state, setState] = useState<GitState>(() => {
    try {
      const saved = localStorage.getItem('git-todo-state');
      if (saved) {
        const parsed = JSON.parse(saved);
        
        // Validate and Migrate Data
        // Ensure all commits have 'parents' array (migration from parentId)
        if (parsed.commits) {
          let migrated = false;
          Object.keys(parsed.commits).forEach(key => {
            const commit = parsed.commits[key];
            if (!Array.isArray(commit.parents)) {
              // Migrate from old parentId
              commit.parents = (commit as any).parentId ? [(commit as any).parentId] : [];
              delete (commit as any).parentId;
              migrated = true;
            }
          });
          if (migrated) {
             // Maybe add a log about migration?
          }
        }
        
        // Ensure basic structure exists
        if (!parsed.branches || !parsed.commits) {
            return INITIAL_STATE;
        }
        
        return parsed;
      }
    } catch (e) {
      console.error("Failed to load git state", e);
      return INITIAL_STATE;
    }
    return INITIAL_STATE;
  });

  useEffect(() => {
    localStorage.setItem('git-todo-state', JSON.stringify(state));
  }, [state]);

  const addLog = (msg: string) => {
    setState((prev: GitState) => ({ ...prev, logs: [...prev.logs, msg] }));
  };

  const createCommit = (message: string) => {
    const branch = state.branches[state.currentBranch];
    const newCommitId = generateId();
    
    const parents = branch.headCommitId ? [branch.headCommitId] : [];

    const newCommit: Commit = {
      id: newCommitId,
      message,
      parents, // Ensure this is always an array
      timestamp: Date.now(),
      completed: false,
    };

    setState((prev: GitState) => ({
      ...prev,
      commits: { ...prev.commits, [newCommitId]: newCommit },
      branches: {
        ...prev.branches,
        [prev.currentBranch]: {
          ...prev.branches[prev.currentBranch],
          headCommitId: newCommitId,
        },
      },
      logs: [...prev.logs, `[${prev.currentBranch} ${newCommitId}] ${message}`],
    }));
  };

  const createBranch = (name: string) => {
    if (state.branches[name]) {
      addLog(`fatal: A branch named '${name}' already exists.`);
      return false;
    }
    
    const currentHead = state.branches[state.currentBranch].headCommitId;
    
    const newBranch: Branch = { name, headCommitId: currentHead };

    setState((prev: GitState) => ({
      ...prev,
      branches: {
        ...prev.branches,
        [name]: newBranch,
      },
      currentBranch: name,
      logs: [...prev.logs, `Switched to a new branch '${name}'`],
    }));
    return true;
  };

  const checkout = (name: string) => {
    if (!state.branches[name]) {
      addLog(`error: pathspec '${name}' did not match any file(s) known to git`);
      return false;
    }

    setState((prev: GitState) => ({
      ...prev,
      currentBranch: name,
      logs: [...prev.logs, `Switched to branch '${name}'`],
    }));
    return true;
  };

  const merge = (branchName: string) => {
      if (!state.branches[branchName]) {
          addLog(`merge: ${branchName} - not something we can merge`);
          return false;
      }
      
      if (branchName === state.currentBranch) {
          addLog('Already up to date.');
          return false;
      }

      const currentHead = state.branches[state.currentBranch].headCommitId;
      const targetHead = state.branches[branchName].headCommitId;

      if (!targetHead) {
           addLog('Already up to date.');
           return false;
      }

      const newCommitId = generateId();
      const message = `Merge branch '${branchName}' into ${state.currentBranch}`;
      
      const parents = currentHead ? [currentHead, targetHead] : [targetHead];

      const newCommit: Commit = {
        id: newCommitId,
        message,
        parents,
        timestamp: Date.now(),
        completed: false,
      };

      setState((prev: GitState) => ({
          ...prev,
          commits: { ...prev.commits, [newCommitId]: newCommit },
          branches: {
              ...prev.branches,
              [prev.currentBranch]: {
                  ...prev.branches[prev.currentBranch],
                  headCommitId: newCommitId,
              }
          },
          logs: [...prev.logs, `[${prev.currentBranch} ${newCommitId}] ${message}`]
      }));
      return true;
  };

  const toggleTask = (commitId: string) => {
    setState((prev: GitState) => ({
      ...prev,
      commits: {
        ...prev.commits,
        [commitId]: {
          ...prev.commits[commitId],
          completed: !prev.commits[commitId].completed,
        },
      },
    }));
  };
  
  return {
    state,
    createCommit,
    createBranch,
    checkout,
    merge,
    toggleTask,
    addLog
  };
}
