
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { generateInitialNodes } from './data';
import { applyForces, checkConvergence } from './physics';
import { Node, SimulationConfig, FacetType, Tour } from './types';
import Sidebar from './components/Sidebar';
import GraphView from './components/GraphView';
import VoiceGuide, { VoiceGuideHandle } from './components/VoiceGuide';
import CameraController, { CameraControllerHandle } from './components/CameraController';
import Legend from './components/Legend';

const DEFAULT_CONFIG: SimulationConfig = {
  damping: 0.95, 
  timeStep: 0.05, 
  maxIterations: 1000, 
  convergenceThreshold: 0.001, 
  orbitalRadius: 15, 
  debugMode: false,
  reducedMotion: false,
  facetVisibility: {
    [FacetType.GENRE]: true,
    [FacetType.STYLE]: true,
    [FacetType.TECH]: true,
    [FacetType.MOOD]: true,
  },
  facetColors: {
    [FacetType.GENRE]: "#00f7ff",
    [FacetType.STYLE]: "#39ff14",
    [FacetType.TECH]: "#bc13fe",
    [FacetType.MOOD]: "#ff073a",
  }
};

const App: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [iteration, setIteration] = useState(0);
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  
  // Tour and voice/camera refs
  const voiceGuideRef = useRef<VoiceGuideHandle | null>(null);
  const cameraRef = useRef<CameraControllerHandle | null>(null);
  const [activeTour, setActiveTour] = useState<Tour | null>(null);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<string[]>([]);

  useEffect(() => {
    setNodes(generateInitialNodes());
    // Auto-start physics on load for effect
    setIsRunning(true);
  }, []);

  const handleReset = useCallback(() => {
    setNodes(generateInitialNodes());
    setIteration(0);
    setIsRunning(true);
    setSelectedNodeId(null);
    setActiveTour(null);
    setHighlightedNodeIds([]);
  }, []);

  const handleToggleSimulation = () => setIsRunning(!isRunning);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setNodes(prev => {
        if (iteration >= config.maxIterations) {
          setIsRunning(false);
          return prev;
        }
        const { nextNodes } = applyForces(prev);
        if (checkConvergence(nextNodes, prev, config.convergenceThreshold)) {
          setIsRunning(false);
          return nextNodes;
        }
        setIteration(i => i + 1);
        return nextNodes;
      });
    }, 16);
    return () => clearInterval(timer);
  }, [isRunning, iteration, config]);

  const selectedNode = useMemo(() => 
    nodes.find(n => n.id === selectedNodeId) || null, 
  [nodes, selectedNodeId]);

  // --- Tour / narration / camera helpers ---
  const handleRequestNarration = useCallback(async (narration?: string) => {
    if (!narration) return;
    if (voiceGuideRef.current) {
      try { await voiceGuideRef.current.narrate(narration); } catch {}
    } else {
      await new Promise(res => setTimeout(res, 4000));
    }
  }, []);

  const handleRequestFocus = useCallback((nodeId: string, offset?: [number, number, number]) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || !cameraRef.current) return;
    const offsetVec = new THREE.Vector3(...(offset ?? [0, 2, 8]));
    const targetPos = node.position.clone();
    const camPos = targetPos.clone().add(offsetVec);
    cameraRef.current.flyTo(camPos, targetPos, { duration: config.reducedMotion ? 0 : 900 });
  }, [nodes, config.reducedMotion]);

  const startTour = (tour: Tour) => {
    setActiveTour({ ...tour, active: true, currentIndex: 0 });
    setHighlightedNodeIds(tour.steps.map(s => s.nodeId));
  };

  const stopTour = () => {
    setActiveTour(null);
    setHighlightedNodeIds([]);
    if (cameraRef.current) cameraRef.current.setOverview();
  };

  const handleTourStepChange = (index: number) => {
    if (!activeTour) return;
    setActiveTour({ ...activeTour, currentIndex: index });
  };

  return (
    <div className="flex h-screen w-screen bg-[#050505] overflow-hidden text-slate-100 selection:bg-cyan-500/30 font-sans">
      <Sidebar 
        nodes={nodes}
        onNodeSelect={setSelectedNodeId}
        selectedNodeId={selectedNodeId}
        config={config}
        setConfig={setConfig}
        isRunning={isRunning}
        onToggleSimulation={handleToggleSimulation}
        onReset={handleReset}
        activeTour={activeTour}
        setActiveTour={(t) => t ? startTour(t) : stopTour()}
        onTourStepChange={handleTourStepChange}
      />

      <div className="flex-1 relative">
        <Canvas shadows gl={{ antialias: true, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}>
          <CameraController ref={cameraRef} selectedNodeId={selectedNodeId} nodes={nodes} reducedMotion={config.reducedMotion} />
          <ambientLight intensity={0.2} />
          <pointLight position={[0, 0, 0]} intensity={20} color="white" decay={0} distance={50} />
          <Stars radius={100} depth={50} count={6000} factor={4} saturation={0} fade speed={config.reducedMotion ? 0 : 0.5} />
          <fog attach="fog" args={['#050505', 20, 120]} />

          <GraphView 
            nodes={nodes} 
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            facetVisibility={config.facetVisibility}
            facetColors={config.facetColors}
            highlightedNodeIds={highlightedNodeIds}
            tour={activeTour}
            onRequestFocus={handleRequestFocus}
            onRequestNarration={handleRequestNarration}
            onTourStepChange={(idx) => handleTourStepChange(idx)}
            onTourComplete={() => stopTour()}
            reducedMotion={config.reducedMotion}
          />
        </Canvas>

        <VoiceGuide ref={voiceGuideRef} selectedNode={selectedNode} />
        <Legend facetColors={config.facetColors} />

        <div className="absolute top-6 left-6 p-4 rounded-xl border border-white/10 bg-black/40 backdrop-blur-md pointer-events-none select-none z-10">
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">
            Ray Swan <span className="text-cyan-400">Universe</span>
          </h1>
          <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
              <span className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-bold">Orbital Node System v2.5</span>
          </div>
        </div>

        {selectedNodeId && (
            <div className="absolute top-6 right-6 pointer-events-auto z-10">
                <button 
                    onClick={() => {
                        setSelectedNodeId(null);
                        if (activeTour) stopTour();
                    }}
                    className="px-5 py-2.5 bg-black/60 hover:bg-white/10 border border-white/20 hover:border-white/50 rounded-full text-xs font-bold uppercase tracking-widest backdrop-blur-md transition-all shadow-lg hover:shadow-cyan-500/20"
                >
                    Return to Orbit
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default App;
