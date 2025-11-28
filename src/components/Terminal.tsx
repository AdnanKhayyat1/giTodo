import React, { useState, useRef, useEffect } from 'react';
import { useGit } from '../useGit';

interface TerminalProps {
  git: ReturnType<typeof useGit>;
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
}

// Helper to clean quotes
const cleanArg = (arg: string) => arg ? arg.replace(/^"|"$/g, '') : '';

const SUGGESTIONS = [
  'git commit -m "',
  'git checkout -b ',
  'git checkout ',
  'git merge ',
  'git branch',
  'git status',
  'clear',
  'help'
];

export const Terminal: React.FC<TerminalProps> = ({ git, onClose, onMinimize, onMaximize }) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { state, createCommit, createBranch, checkout, merge, addLog } = git;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.logs]);

  // Derived state for ghost text
  const ghostText = React.useMemo(() => {
    if (!input) return '';
    const match = SUGGESTIONS.find(s => s.startsWith(input) && s !== input);
    return match ? match.slice(input.length) : '';
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const newIndex = historyIndex < history.length - 1 ? historyIndex + 1 : historyIndex;
        setHistoryIndex(newIndex);
        let idx = historyIndex;
        if (idx === -1) {
           idx = history.length - 1;
        } else {
           idx = Math.max(0, idx - 1);
        }
        setHistoryIndex(idx);
        setInput(history[idx] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const idx = historyIndex + 1;
        if (idx >= history.length) {
          setHistoryIndex(-1);
          setInput(''); // Or restore saved draft if we want to be fancy
        } else {
          setHistoryIndex(idx);
          setInput(history[idx]);
        }
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (ghostText) {
        setInput(input + ghostText);
      }
    }
  };

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd) return;

    addLog(`$ ${cmd}`);
    setHistory(prev => [...prev, cmd]);
    setHistoryIndex(-1);
    setInput('');

    // Handle quotes properly: split by spaces but keep quoted strings together
    const parts = cmd.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const command = parts[0];

    if (command === 'git') {
      const subCmd = parts[1];
      
      if (subCmd === 'commit') {
        const args = Array.from(parts);
        const mIndex = args.indexOf('-m');
        if (mIndex !== -1 && args.length > mIndex + 1) {
          const message = cleanArg(args[mIndex + 1]);
          createCommit(message);
        } else {
          addLog('usage: git commit -m <msg>');
        }
      } 
      else if (subCmd === 'checkout') {
        if (parts[2] === '-b') {
          const branchName = cleanArg(parts[3]);
          if (branchName) {
            createBranch(branchName);
          } else {
            addLog('usage: git checkout -b <branch_name>');
          }
        } else {
          const branchName = cleanArg(parts[2]);
          if (branchName) {
            checkout(branchName);
          } else {
            addLog('usage: git checkout <branch_name>');
          }
        }
      }
      else if (subCmd === 'branch') {
        const branches = Object.keys(state.branches);
        branches.forEach(b => {
            const prefix = b === state.currentBranch ? '* ' : '  ';
            addLog(`${prefix}${b}`);
        });
      }
      else if (subCmd === 'merge') {
          const branchName = cleanArg(parts[2]);
          if (branchName) {
              merge(branchName);
          } else {
              addLog('usage: git merge <branch_name>');
          }
      }
      else if (subCmd === 'status') {
          addLog(`On branch ${state.currentBranch}`);
          addLog('nothing to commit, working tree clean');
      }
      else {
        addLog(`git: '${subCmd}' is not a git command. See 'git --help'.`);
      }
    } 
    else if (command === 'clear') {
        addLog('--- cleared (virtual) ---');
    }
    else if (command === 'help') {
        addLog('Available commands:');
        addLog('  git checkout -b <name>  Create and switch to new list');
        addLog('  git checkout <name>     Switch to existing list');
        addLog('  git commit -m "task"    Add a task');
        addLog('  git merge <name>        Merge a list into current one');
        addLog('  git branch              List branches');
    }
    else {
      addLog(`command not found: ${command}`);
    }
  };

  const focusInput = () => {
    // Don't focus if user is selecting text
    const selection = window.getSelection();
    if (!selection || selection.type !== 'Range') {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="terminal-window" onClick={focusInput}>
      <div className="terminal-header">
        <div className="window-controls">
          <span className="control red" onClick={(e) => { e.stopPropagation(); onClose?.(); }} title="Close" />
          <span className="control yellow" onClick={(e) => { e.stopPropagation(); onMinimize?.(); }} title="Minimize" />
          <span className="control green" onClick={(e) => { e.stopPropagation(); onMaximize?.(); }} title="Maximize" />
        </div>
        <div className="window-title">zsh — {state.currentBranch}</div>
      </div>
      <div className="terminal-body">
        <div className="output">
          {state.logs.map((log, i) => (
            <div key={i} className="log-line">{log}</div>
          ))}
          <div ref={endRef} />
        </div>
        <form onSubmit={handleCommand} className="input-line">
          <span className="prompt">➜  ~/todo git:(<span className="current-branch">{state.currentBranch}</span>) </span>
          <div className="input-wrapper">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              spellCheck="false"
              autoComplete="off"
            />
            {ghostText && (
              <span className="ghost-text">{ghostText}</span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
