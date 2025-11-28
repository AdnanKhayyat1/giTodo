import React, { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useGit } from '../useGit';
import CommitNode, { type CommitNodeData } from './CommitNode';

interface GitGraphProps {
  git: ReturnType<typeof useGit>;
}

// Configuration
const ROW_HEIGHT = 80;
const COLUMN_WIDTH = 280;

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

// Custom node types
const nodeTypes = {
  commit: CommitNode,
};

export const GitGraph: React.FC<GitGraphProps> = ({ git }) => {
  const { state, toggleTask } = git;

  // --- Graph Calculation Logic ---
  const { initialNodes, initialEdges } = useMemo(() => {
    if (!state.commits || Object.keys(state.commits).length === 0) {
      return { initialNodes: [], initialEdges: [] };
    }

    // 1. Sort commits (Newest First)
    const sortedCommits = Object.values(state.commits).sort((a, b) => b.timestamp - a.timestamp);

    // 2. Assign Columns (Lanes) to Branches
    const branchLaneMap: Record<string, number> = {};
    let nextLane = 0;

    if (state.branches['main']) {
      branchLaneMap['main'] = nextLane++;
    }

    Object.keys(state.branches).sort().forEach(b => {
      if (b !== 'main' && branchLaneMap[b] === undefined) {
        branchLaneMap[b] = nextLane++;
      }
    });

    // 3. Map commits to columns
    const commitLaneMap: Record<string, number> = {};

    const visited = new Set<string>();
    const branchNames = Object.keys(state.branches).sort((a, b) => {
      if (a === 'main') return -1;
      if (b === 'main') return 1;
      return a.localeCompare(b);
    });

    for (const bName of branchNames) {
      let cid = state.branches[bName].headCommitId;
      const lane = branchLaneMap[bName];
      while (cid) {
        if (visited.has(cid)) {
          break;
        }
        visited.add(cid);
        commitLaneMap[cid] = lane;

        const c = state.commits[cid];
        if (!c || !c.parents || c.parents.length === 0) break;
        cid = c.parents[0]; // Follow primary parent
      }
    }

    // Fallback for any unassigned commits
    sortedCommits.forEach(c => {
      if (commitLaneMap[c.id] === undefined) {
        commitLaneMap[c.id] = 0;
      }
    });

    // 4. Generate React Flow nodes
    const nodes: Node[] = sortedCommits.map((c, index) => {
      const lane = commitLaneMap[c.id] || 0;
      return {
        id: c.id,
        type: 'commit',
        position: {
          x: lane * COLUMN_WIDTH + 50,
          y: index * ROW_HEIGHT + 50,
        },
        data: {
          commit: c,
          lane,
          branches: Object.values(state.branches),
          onToggle: toggleTask,
        } as CommitNodeData,
        draggable: true,
        selectable: true,
      };
    });

    // 5. Generate React Flow edges
    const edges: Edge[] = [];
    const idToIndex: Record<string, number> = {};
    sortedCommits.forEach((c, i) => idToIndex[c.id] = i);

    sortedCommits.forEach(c => {
      if (!c.parents) return;
      c.parents.forEach((pid) => {
        if (!state.commits[pid]) return;

        const childLane = commitLaneMap[c.id] || 0;
        const parentLane = commitLaneMap[pid] || 0;
        const color = COLORS[childLane % COLORS.length];

        edges.push({
          id: `${c.id}-${pid}`,
          source: c.id,
          target: pid,
          sourceHandle: 'bottom',
          targetHandle: 'top',
          type: childLane === parentLane ? 'smoothstep' : 'bezier',
          animated: false,
          style: {
            stroke: color,
            strokeWidth: 2,
            opacity: 0.7,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: color,
            width: 12,
            height: 12,
          },
        });
      });
    });

    return { initialNodes: nodes, initialEdges: edges };
  }, [state, toggleTask]);

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update nodes/edges when state changes
  React.useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  // Handle node click
  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    const data = node.data as CommitNodeData;
    if (data?.onToggle && data?.commit) {
      data.onToggle(data.commit.id);
    }
  }, []);

  if (!state.commits || Object.keys(state.commits).length === 0) {
    return (
      <div className="empty-graph">
        <div className="empty-icon">⎇</div>
        <h3>No tasks yet</h3>
        <p>Run <code>git commit -m "Task name"</code> in the terminal.</p>
      </div>
    );
  }

  return (
    <div className="git-graph-flow">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{
          padding: 0.2,
          minZoom: 0.5,
          maxZoom: 2,
        }}
        minZoom={0.1}
        maxZoom={4}
        defaultEdgeOptions={{
          type: 'smoothstep',
        }}
        proOptions={{ hideAttribution: true }}
        style={{
          backgroundColor: 'transparent',
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="rgba(122, 162, 247, 0.15)"
        />
        <Controls 
          className="flow-controls"
          showInteractive={false}
        />
        <MiniMap
          className="flow-minimap"
          nodeColor={(node) => {
            const data = node.data as CommitNodeData;
            return COLORS[data?.lane % COLORS.length] || COLORS[0];
          }}
          maskColor="rgba(26, 27, 38, 0.8)"
          style={{
            backgroundColor: 'rgba(26, 27, 38, 0.9)',
            border: '1px solid rgba(122, 162, 247, 0.3)',
          }}
        />
      </ReactFlow>
    </div>
  );
};
