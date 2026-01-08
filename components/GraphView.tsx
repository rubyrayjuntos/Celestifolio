
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sphere, Line, MeshDistortMaterial, Float, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Node, NodeType, ProjectCategory, FacetVisibility, FacetColors, Tour, TourStep } from '../types';

useGLTF.preload('/models/nox.glb');

interface GraphViewProps {
  nodes: Node[];
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  debugMode?: boolean;
  facetVisibility: FacetVisibility;
  facetColors: FacetColors;
  highlightedNodeIds: string[];
  reducedMotion?: boolean;

  // Tour integration
  tour?: Tour | null;
  onRequestFocus?: (nodeId: string, offset?: [number, number, number]) => void;
  onRequestNarration?: (narration?: string, step?: TourStep) => Promise<void> | void;
  onTourStepChange?: (index: number, step?: TourStep) => void;
  onTourComplete?: () => void;
}

const PROJECT_CATEGORY_COLORS: Record<ProjectCategory, string> = {
  CODE: "#ff00ff",
  ART: "#00ffff",
  WRITING: "#ffbf00"
};

const SILVER_METALLIC = "#e5e7eb";

const NoxModel: React.FC<{ color: string; isSelected: boolean; scale?: number }> = ({ color, isSelected, scale = 1 }) => {
  const { scene } = useGLTF('/models/nox.glb');
  const clone = React.useMemo(() => scene.clone(), [scene]);
  useEffect(() => {
    clone.traverse((c: any) => {
      if (c.isMesh && c.material) {
        try {
          c.material.emissive = new THREE.Color(isSelected ? color : '#000000');
          c.material.emissiveIntensity = isSelected ? 0.6 : 0.05;
        } catch {}
      }
    });
  }, [clone, color, isSelected]);
  return <primitive object={clone} scale={scale * 0.8} rotation={[0, -Math.PI / 4, 0]} />;
};

const ProjectModel: React.FC<{ category?: ProjectCategory; color: string; isSelected: boolean; scale?: number }> = ({ category, color, isSelected, scale = 1 }) => {
  if (category === ProjectCategory.ART) return <NoxModel color={color} isSelected={isSelected} scale={scale} />;
  if (category === ProjectCategory.CODE) {
    return (
      <mesh>
        <icosahedronGeometry args={[0.6 * scale, 1]} />
        <meshStandardMaterial color={SILVER_METALLIC} emissive={color} emissiveIntensity={isSelected ? 2 : 0.5} roughness={0.2} metalness={1} wireframe={!isSelected} />
      </mesh>
    );
  }
  if (category === ProjectCategory.WRITING) {
    return (
      <mesh rotation={[0, Math.PI / 4, 0]}>
        <octahedronGeometry args={[0.7 * scale, 0]} />
        <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.2} transmission={0.6} thickness={2} roughness={0} />
      </mesh>
    );
  }
  return (
    <mesh>
      <sphereGeometry args={[0.6 * scale, 32, 32]} />
      <meshStandardMaterial color={SILVER_METALLIC} emissive={color} />
    </mesh>
  );
};

const Halo: React.FC<{ radius?: number; color?: string; intensity?: number }> = ({ radius = 1.6, color = '#00ffff', intensity = 0.12 }) => (
  <mesh>
    <sphereGeometry args={[radius, 32, 32]} />
    <meshBasicMaterial color={color} transparent opacity={intensity} toneMapped={false} />
  </mesh>
);

const GraphView: React.FC<GraphViewProps> = ({
  nodes,
  selectedNodeId,
  onSelectNode,
  debugMode,
  facetVisibility,
  facetColors,
  highlightedNodeIds,
  tour,
  onRequestFocus,
  onRequestNarration,
  onTourStepChange,
  onTourComplete,
  reducedMotion
}) => {
  const centerNode = nodes.find(n => n.type === NodeType.CENTER);

  const visibleNodes = useMemo(() => {
    return nodes.filter(n => {
      if (n.type === NodeType.FACET && n.facetType) return facetVisibility[n.facetType] ?? true;
      return true;
    });
  }, [nodes, facetVisibility]);

  const nodesById = useMemo(() => {
    const m = new Map<string, Node>();
    visibleNodes.forEach(n => m.set(n.id, n));
    return m;
  }, [visibleNodes]);

  const projectCount = useMemo(() => nodes.filter(n => n.type === NodeType.PROJECT).length, [nodes]);

  const isNodeDimmed = (nodeId: string) => {
    if (highlightedNodeIds && highlightedNodeIds.length > 0 && highlightedNodeIds.length < projectCount) {
      if (!highlightedNodeIds.includes(nodeId) && nodeId !== 'center') return true;
    }
    if (selectedNodeId && selectedNodeId !== nodeId) {
      const selected = nodesById.get(selectedNodeId);
      const node = nodesById.get(nodeId);
      if (selected && node) {
        const isConnected = selected.connections.includes(nodeId) || node.connections.includes(selectedNodeId);
        if (!isConnected) return true;
      }
    }
    return false;
  };

  const [internalIndex, setInternalIndex] = useState<number>(0);
  const currentIndex = tour?.currentIndex ?? internalIndex;
  const currentStep: TourStep | null = tour && tour.steps && tour.steps[currentIndex] ? tour.steps[currentIndex] : null;

  const advanceStep = async (nextIndex?: number) => {
    if (!tour) return;
    const total = tour.steps.length;
    let ni = typeof nextIndex === 'number' ? nextIndex : (currentIndex + 1);
    if (ni >= total) {
      if (tour.loop) ni = 0;
      else {
        if (onTourComplete) onTourComplete();
        return;
      }
    }
    if (tour.currentIndex === undefined) {
      setInternalIndex(ni);
    } else {
      if (onTourStepChange) onTourStepChange(ni, tour.steps[ni]);
    }
  };

  useEffect(() => {
    if (!tour || !tour.active) return;
    if (!currentStep) return;
    const node = nodesById.get(currentStep.nodeId);
    if (!node) return;

    if (onRequestFocus) onRequestFocus(node.id, currentStep.focusOffset);

    const narration = currentStep.narration ?? `${node.label}. ${node.description ?? ''}`;
    const stepDurationMs = (currentStep.duration ?? tour.delay ?? 5) * 1000;

    const schedule = async () => {
      // 1. Wait for Camera flyTo (900ms) + buffer
      await new Promise(res => setTimeout(res, reducedMotion ? 200 : 1200));

      // 2. Start Narration
      const narrationPromise = onRequestNarration ? onRequestNarration(narration, currentStep) : undefined;
      
      try {
        if (narrationPromise && typeof (narrationPromise as Promise<void>).then === 'function') {
          await (narrationPromise as Promise<void>);
        } else {
          await new Promise(res => setTimeout(res, stepDurationMs));
        }
      } catch {}

      // 3. Post-narration padding
      await new Promise(res => setTimeout(res, reducedMotion ? 200 : 1000));

      // 4. Advance
      if (tour.autoAdvance) advanceStep();
    };

    schedule();

    if (onTourStepChange) onTourStepChange(currentIndex, currentStep);
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour?.active, currentIndex, tour?.id, nodesById, reducedMotion]);

  const handleNodeClick = (nodeId: string) => {
    onSelectNode(nodeId);
    if (tour && tour.active) {
      const idx = tour.steps.findIndex(s => s.nodeId === nodeId);
      if (idx >= 0) {
        if (tour.currentIndex === undefined) setInternalIndex(idx);
        else if (onTourStepChange) onTourStepChange(idx, tour.steps[idx]);
      }
    }
  };

  const links = useMemo(() => {
    const l: { start: THREE.Vector3; end: THREE.Vector3; type: 'orbit' | 'connection'; color: string; dimmed: boolean }[] = [];
    visibleNodes.forEach(node => {
      if (node.type === NodeType.PROJECT) {
        node.connections.forEach(facetId => {
          const target = nodesById.get(facetId);
          if (target && target.facetType) {
            l.push({
              start: node.position,
              end: target.position,
              type: 'connection',
              color: facetColors[target.facetType],
              dimmed: isNodeDimmed(node.id) || isNodeDimmed(target.id)
            });
          }
        });
        if (centerNode) {
          l.push({
            start: centerNode.position,
            end: node.position,
            type: 'orbit',
            color: "#ffffff",
            dimmed: isNodeDimmed(node.id)
          });
        }
      }
    });
    return l;
  }, [visibleNodes, centerNode, facetColors, selectedNodeId, highlightedNodeIds, nodesById]);

  return (
    <group>
      {centerNode && (
        <group position={centerNode.position}>
          <Float speed={reducedMotion ? 0 : 1.5} rotationIntensity={reducedMotion ? 0 : 0.5} floatIntensity={reducedMotion ? 0 : 0.5}>
            <Sphere args={[2, 64, 64]} onClick={(e) => { e.stopPropagation(); handleNodeClick(centerNode.id); }}>
              <MeshDistortMaterial color={SILVER_METALLIC} emissive="white" emissiveIntensity={selectedNodeId === centerNode.id ? 2 : 0.5} metalness={1.0} roughness={0.15} speed={reducedMotion ? 0 : 2} distort={reducedMotion ? 0.05 : (selectedNodeId === centerNode.id ? 0.3 : 0.2)} />
            </Sphere>
          </Float>
          <Text position={[0, 3, 0]} fontSize={0.8} color="white" anchorX="center" anchorY="middle" outlineWidth={0.08} outlineColor="black">RAY SWAN</Text>
        </group>
      )}

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[14.9, 15.1, 64]} />
        <meshBasicMaterial color="white" transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>

      {visibleNodes.map(node => {
        if (node.type === NodeType.CENTER) return null;
        const isSelected = selectedNodeId === node.id;
        const isDimmed = isNodeDimmed(node.id);
        const isProject = node.type === NodeType.PROJECT;
        const isTourActiveNode = tour && tour.active && currentStep && currentStep.nodeId === node.id;

        const baseOpacity = isDimmed ? 0.12 : 1.0;
        let categoryColor = "#fff";
        if (node.type === NodeType.PROJECT) categoryColor = node.category ? PROJECT_CATEGORY_COLORS[node.category] : "#fb923c";
        else if (node.type === NodeType.FACET && node.facetType) categoryColor = facetColors[node.facetType];

        const showLabel = isSelected || (!isDimmed && isProject) || isTourActiveNode;

        return (
          <group key={node.id} position={node.position}>
            {isProject ? (
              <group onClick={(e) => { e.stopPropagation(); handleNodeClick(node.id); }}>
                <Float speed={reducedMotion ? 0 : (isTourActiveNode ? 4 : 2)} rotationIntensity={reducedMotion ? 0 : (isTourActiveNode ? 2 : 1)} floatIntensity={reducedMotion ? 0 : (isTourActiveNode ? 1.2 : 0.5)}>
                  <ProjectModel category={node.category} color={categoryColor} isSelected={isSelected || isTourActiveNode} scale={isSelected || isTourActiveNode ? 1.6 : 1} />
                </Float>
                {(isSelected || isTourActiveNode) && <pointLight color={categoryColor} intensity={isTourActiveNode ? 6 : 3} distance={6} />}
                {isTourActiveNode && <Halo radius={1.8} color={categoryColor} intensity={0.12} />}
                {isTourActiveNode && (
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
                    <ringGeometry args={[0.9, 1.2, 32]} />
                    <meshBasicMaterial color={categoryColor} transparent opacity={0.12} side={THREE.DoubleSide} />
                  </mesh>
                )}
              </group>
            ) : (
              <mesh onClick={(e) => { e.stopPropagation(); handleNodeClick(node.id); }}>
                <sphereGeometry args={[0.25, 16, 16]} />
                <meshStandardMaterial color={SILVER_METALLIC} emissive={categoryColor} emissiveIntensity={isDimmed ? 0.08 : 0.8} transparent opacity={baseOpacity} />
                {isTourActiveNode && <Halo radius={0.5} color={categoryColor} intensity={0.12} />}
              </mesh>
            )}

            {showLabel && (
              <group position={[0, isProject ? 1.8 : 0.6, 0]}>
                <Text fontSize={isSelected || isTourActiveNode ? 0.5 : 0.35} color={isTourActiveNode ? "#ffffff" : "#eeeeee"} anchorX="center" anchorY="bottom" outlineWidth={0.04} outlineColor="#000000">{node.label}</Text>
                {isProject && node.category && <Text position={[0, -0.05, 0]} fontSize={0.15} color={categoryColor} anchorX="center" anchorY="top" outlineWidth={0.02} outlineColor="black">{node.category}</Text>}
              </group>
            )}
          </group>
        );
      })}

      {links.map((link, idx) => (
        <Line key={idx} points={[link.start, link.end]} color={link.color} transparent opacity={link.dimmed ? 0.02 : (link.type === 'orbit' ? 0.1 : 0.28)} lineWidth={link.dimmed ? 0.5 : 1} />
      ))}
    </group>
  );
};

export default GraphView;
