
import { Vector3 } from 'three';
import { Node, NodeType } from './types';
import { GLOBAL_PHYSICS_CONFIG } from './physicsConfig';

// Helper: Spatial Hash for fast neighbor lookup
class SpatialHash {
  cellSize: number;
  buckets: Map<string, Node[]>;

  constructor(cellSize: number) {
    this.cellSize = cellSize;
    this.buckets = new Map();
  }

  getKey(pos: Vector3): string {
    const x = Math.floor(pos.x / this.cellSize);
    const y = Math.floor(pos.y / this.cellSize);
    const z = Math.floor(pos.z / this.cellSize);
    return `${x},${y},${z}`;
  }

  insert(node: Node) {
    const key = this.getKey(node.position);
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    this.buckets.get(key)!.push(node);
  }

  getNeighbors(node: Node): Node[] {
    const x = Math.floor(node.position.x / this.cellSize);
    const y = Math.floor(node.position.y / this.cellSize);
    const z = Math.floor(node.position.z / this.cellSize);

    const neighbors: Node[] = [];
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const key = `${x + i},${y + j},${z + k}`;
          const bucket = this.buckets.get(key);
          if (bucket) neighbors.push(...bucket);
        }
      }
    }
    return neighbors;
  }
}

export const applyForces = (nodes: Node[]): { nextNodes: Node[] } => {
  const { timeStep, substeps, globalRepulsion, repulsionClamp, spatialHashCellSize } = GLOBAL_PHYSICS_CONFIG;
  const dt = timeStep / substeps;

  const nextNodes = nodes.map(n => ({
    ...n,
    position: n.position.clone(),
    velocity: n.velocity.clone(),
    force: new Vector3(0, 0, 0)
  }));

  const nodeMap = new Map(nextNodes.map(n => [n.id, n]));
  const centerNode = nextNodes.find(n => n.type === NodeType.CENTER);

  // --- SUB-STEP LOOP ---
  for (let step = 0; step < substeps; step++) {
    // 1. Rebuild Spatial Hash
    const grid = new SpatialHash(spatialHashCellSize);
    nextNodes.forEach(n => grid.insert(n));

    // 2. Accumulate Forces
    nextNodes.forEach(node => {
      if (node.physics.pinned) return;

      // A. ORBIT FORCES (Project -> Center)
      if (node.type === NodeType.PROJECT && centerNode) {
        const diff = new Vector3().subVectors(centerNode.position, node.position);
        const dist = diff.length();
        const stretch = dist - node.physics.orbitRadius;
        const dir = diff.normalize();
        node.force.add(dir.multiplyScalar(stretch * node.physics.springK));
      }

      // B. CONNECTION FORCES (Project <-> Facet)
      // We process Project -> Facet attraction
      if (node.type === NodeType.PROJECT) {
        node.connections.forEach(facetId => {
          const facet = nodeMap.get(facetId);
          if (facet) {
            const diff = new Vector3().subVectors(node.position, facet.position);
            const dist = diff.length();
            const targetDist = facet.physics.orbitRadius;
            const stretch = dist - targetDist;
            const dir = diff.normalize();

            // Spring force from the Project attracting the Facet
            const pullForce = dir.clone().multiplyScalar(stretch * facet.physics.springK);
            facet.force.add(pullForce);
            
            // Equal and opposite force on the project (usually heavier, moves less)
            node.force.add(pullForce.clone().negate());
          }
        });
      }

      // C. REPULSION (Spatial Hashing)
      const neighbors = grid.getNeighbors(node);
      neighbors.forEach(neighbor => {
        if (node.id === neighbor.id) return;

        const diff = new Vector3().subVectors(node.position, neighbor.position);
        let dist = diff.length();

        if (dist < 0.01) {
          dist = 0.01;
          diff.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        }

        if (dist < 5.0) {
          const strength = globalRepulsion * (1 / (dist * dist));
          node.force.add(diff.normalize().multiplyScalar(Math.min(strength, repulsionClamp)));
        }
      });
    });

    // 3. Integration (Euler)
    nextNodes.forEach(node => {
      if (node.physics.pinned) return;

      // a = F/m
      const acceleration = node.force.clone().divideScalar(node.physics.mass);
      
      // Update Velocity
      node.velocity.add(acceleration.multiplyScalar(dt));
      
      // Apply Damping
      const dampingFactor = Math.pow(node.physics.damping, dt * 60);
      node.velocity.multiplyScalar(dampingFactor);

      // Update Position
      node.position.add(node.velocity.clone().multiplyScalar(dt));
      
      // Reset force for next substep
      node.force.set(0, 0, 0);
    });

    // 4. Collision Resolution (Position Correction)
    nextNodes.forEach(node => {
      if (node.physics.pinned) return;
      const neighbors = grid.getNeighbors(node);
      neighbors.forEach(other => {
        if (node.id === other.id) return;
        
        const collisionDist = node.physics.collisionRadius + other.physics.collisionRadius;
        const diff = new Vector3().subVectors(node.position, other.position);
        const dist = diff.length();

        if (dist < collisionDist) {
          const penetration = collisionDist - dist;
          const normal = diff.normalize();

          // Weighted move apart
          const totalMass = node.physics.mass + other.physics.mass;
          const nodeRatio = other.physics.mass / totalMass;
          
          node.position.add(normal.clone().multiplyScalar(penetration * nodeRatio * 0.5));

          // Simple Bounce (restitution)
          const velocityAlongNormal = node.velocity.dot(normal);
          if (velocityAlongNormal < 0) {
            const j = -(1 + node.physics.restitution) * velocityAlongNormal;
            node.velocity.add(normal.clone().multiplyScalar(j));
          }
        }
      });
    });
  }

  return { nextNodes };
};

export const checkConvergence = (nodes: Node[], prevNodes: Node[], threshold: number): boolean => {
  if (prevNodes.length === 0) return false;
  let totalDelta = 0;
  for (let i = 0; i < nodes.length; i++) {
    totalDelta += nodes[i].position.distanceTo(prevNodes[i].position);
  }
  return (totalDelta / nodes.length) < threshold;
};
