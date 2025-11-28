import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { Commit, Branch } from '../types';

// Tokyo Night Palette
const COLORS = [
  "#7aa2f7", // Blue
  "#bb9af7", // Magenta
  "#7dcfff", // Cyan
  "#9ece6a", // Green
  "#e0af68", // Orange
  "#f7768e", // Red
  "#2ac3de", // Teal
];

export interface CommitNodeData {
  commit: Commit;
  lane: number;
  branches: Branch[];
  onToggle: (id: string) => void;
}

const CommitNode = ({ data, selected }: NodeProps<{ data: CommitNodeData }>) => {
  const { commit, lane, branches, onToggle } = data as unknown as CommitNodeData;
  const color = COLORS[lane % COLORS.length];
  const branchesAtCommit = branches.filter(b => b.headCommitId === commit.id);

  return (
    <div
      className={`commit-node ${selected ? 'selected' : ''} ${commit.completed ? 'completed' : ''}`}
      onClick={() => onToggle(commit.id)}
      style={{
        '--node-color': color,
        '--node-color-dim': `${color}40`,
      } as React.CSSProperties}
    >
      {/* Top handle for parent connections */}
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        style={{ 
          background: color, 
          border: 'none',
          width: 8,
          height: 8,
          top: -4,
        }}
      />

      {/* The visual commit dot */}
      <div className="commit-dot">
        <div 
          className="dot-outer"
          style={{ 
            borderColor: color,
            backgroundColor: commit.completed ? 'rgba(26, 27, 38, 0.9)' : color,
          }}
        >
          {commit.completed && (
            <div 
              className="dot-inner"
              style={{ backgroundColor: color }}
            />
          )}
        </div>
      </div>

      {/* Commit info card */}
      <div className="commit-info">
        <div className="commit-message" style={{ color: commit.completed ? 'rgba(192, 202, 245, 0.4)' : '#c0caf5' }}>
          {commit.message}
        </div>
        <div className="commit-hash">
          {commit.id}
        </div>
        {branchesAtCommit.length > 0 && (
          <div className="commit-branches">
            {branchesAtCommit.map(b => (
              <span 
                key={b.name} 
                className="branch-tag"
                style={{ 
                  backgroundColor: `${color}20`,
                  borderColor: `${color}60`,
                  color: color,
                }}
              >
                {b.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bottom handle for child connections */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        style={{ 
          background: color, 
          border: 'none',
          width: 8,
          height: 8,
          bottom: -4,
        }}
      />
    </div>
  );
};

export default memo(CommitNode);

