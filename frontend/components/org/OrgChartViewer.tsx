'use client';

import React, { useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { vnRole, vnDepartment } from '../../lib/vn-labels';

export interface OrgChartFlowNodeData {
  id: string;
  employeeCode: string;
  label: string;
  jobTitle: string;
  department: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
}

export interface OrgChartViewerProps {
  nodes: Array<{
    id: string;
    position: { x: number; y: number };
    data: OrgChartFlowNodeData;
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    animated?: boolean;
  }>;
  onSelectNode?: (nodeData: OrgChartFlowNodeData) => void;
}

export const OrgChartViewer: React.FC<OrgChartViewerProps> = ({
  nodes,
  edges,
  onSelectNode,
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');

  const departments = useMemo(() => {
    const set = new Set<string>();
    nodes.forEach((n) => {
      if (n.data.department) set.add(n.data.department);
    });
    return Array.from(set);
  }, [nodes]);

  const styledNodes: Node[] = useMemo(() => {
    return nodes
      .filter(
        (n) =>
          selectedDepartment === 'ALL' || n.data.department === selectedDepartment,
      )
      .map((n) => ({
        id: n.id,
        position: n.position,
        data: {
          ...n.data,
          label: (
            <div className="text-left p-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  {n.data.employeeCode}
                </span>
                <span className="text-[10px] font-medium text-slate-500">
                  {vnRole(n.data.role)}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 truncate">
                {n.data.label}
              </div>
              <div className="text-xs text-slate-600 truncate">{n.data.jobTitle}</div>
              <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block">
                {vnDepartment(n.data.department)}
              </div>
            </div>
          ),
        },
        style: {
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: '12px',
          padding: '8px',
          width: 230,
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)',
        },
      }));
  }, [nodes, selectedDepartment]);

  const flowEdges: Edge[] = useMemo(() => {
    const visibleIds = new Set(styledNodes.map((n) => n.id));
    return edges
      .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'smoothstep',
        animated: Boolean(e.animated),
        style: { stroke: '#6366f1', strokeWidth: 2 },
      }));
  }, [edges, styledNodes]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Sơ đồ Tổ chức Doanh nghiệp (Org Chart)
          </h3>
          <p className="text-xs text-slate-500">
            Hiển thị cấu trúc phân cấp quản lý trực tiếp bằng React Flow
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">Phòng ban:</label>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
          >
            <option value="ALL">Tất cả phòng ban ({nodes.length})</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {vnDepartment(dept)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ width: '100%', height: 520 }} className="bg-slate-50">
        <ReactFlow
          nodes={styledNodes}
          edges={flowEdges}
          fitView
          onNodeClick={(_, node) => {
            const rawNode = nodes.find((n) => n.id === node.id);
            if (rawNode && onSelectNode) {
              onSelectNode(rawNode.data);
            }
          }}
        >
          <Background color="#cbd5e1" gap={18} />
          <Controls />
          <MiniMap
            nodeColor={() => '#6366f1'}
            maskColor="rgba(241, 245, 249, 0.7)"
          />
        </ReactFlow>
      </div>
    </div>
  );
};
