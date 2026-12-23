import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';

export interface OrgChartNode {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  jobTitle: string;
  department: string;
  role: string;
  avatarUrl?: string | null;
  managerId?: string | null;
  children: OrgChartNode[];
}

export interface ReactFlowOrgGraph {
  tree: OrgChartNode[];
  nodes: Array<{
    id: string;
    type?: string;
    position: { x: number; y: number };
    data: {
      id: string;
      employeeCode: string;
      label: string;
      jobTitle: string;
      department: string;
      email: string;
      role: string;
      avatarUrl?: string | null;
    };
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    animated?: boolean;
  }>;
}

@Injectable()
export class OrgChartService {
  constructor(private readonly prisma: PrismaService) {}

  async generateOrgChartTree(departmentFilter?: string): Promise<ReactFlowOrgGraph> {
    const users = await this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        ...(departmentFilter
          ? {
              OR: [
                { departmentId: departmentFilter },
                { department: { contains: departmentFilter, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        email: true,
        jobTitle: true,
        department: true,
        role: true,
        avatarUrl: true,
        managerId: true,
      },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    });

    const nodeMap = new Map<string, OrgChartNode>();
    const roots: OrgChartNode[] = [];

    for (const user of users) {
      nodeMap.set(user.id, {
        id: user.id,
        employeeCode: user.employeeCode,
        fullName: user.fullName,
        email: user.email,
        jobTitle: user.jobTitle || 'Member',
        department: user.department,
        role: String(user.role),
        avatarUrl: user.avatarUrl,
        managerId: user.managerId,
        children: [],
      });
    }

    for (const node of nodeMap.values()) {
      if (node.managerId && nodeMap.has(node.managerId) && node.managerId !== node.id) {
        nodeMap.get(node.managerId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    // Compute React Flow nodes & edges with hierarchical layout coordinates
    const flowNodes: ReactFlowOrgGraph['nodes'] = [];
    const flowEdges: ReactFlowOrgGraph['edges'] = [];
    const levelCounters = new Map<number, number>();

    const traverse = (node: OrgChartNode, depth: number) => {
      const colIndex = levelCounters.get(depth) || 0;
      levelCounters.set(depth, colIndex + 1);

      flowNodes.push({
        id: node.id,
        position: {
          x: colIndex * 280,
          y: depth * 150,
        },
        data: {
          id: node.id,
          employeeCode: node.employeeCode,
          label: node.fullName,
          jobTitle: node.jobTitle,
          department: node.department,
          email: node.email,
          role: node.role,
          avatarUrl: node.avatarUrl,
        },
      });

      for (const child of node.children) {
        flowEdges.push({
          id: `edge-${node.id}-${child.id}`,
          source: node.id,
          target: child.id,
          animated: false,
        });
        traverse(child, depth + 1);
      }
    };

    for (const root of roots) {
      traverse(root, 0);
    }

    return {
      tree: roots,
      nodes: flowNodes,
      edges: flowEdges,
    };
  }
}
