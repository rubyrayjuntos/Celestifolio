
import React, { useEffect, useMemo, useState } from 'react';
import { Node, NodeType, SimulationConfig, ProjectCategory } from '../types';
import { Filter, ChevronRight, ChevronLeft, ExternalLink, Layers, RotateCcw, Play, Pause, Rocket, Sparkles, Info, EyeOff } from 'lucide-react';
import { Tour } from '../types';

interface SidebarProps {
  nodes: Node[];
  onNodeSelect: (id: string | null) => void;
  selectedNodeId: string | null;
  config: SimulationConfig;
  setConfig: (c: SimulationConfig) => void;
  isRunning: boolean;
  onToggleSimulation: () => void;
  onReset: () => void;

  // Tour props
  activeTour: Tour | null;
  setActiveTour: (t: Tour | null) => void;
  onTourStepChange: (index: number) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  nodes, onNodeSelect, selectedNodeId, config, setConfig, isRunning, onToggleSimulation, onReset,
  activeTour, setActiveTour, onTourStepChange
}) => {
  const [activeTab, setActiveTab] = useState<'explore' | 'details'>('explore');
  const [tourLabel, setTourLabel] = useState<string>("FULL UNIVERSE");
  const [autoAdvanceLocal, setAutoAdvanceLocal] = useState<boolean>(true);

  const allProjectIds = useMemo(() => nodes.filter(n => n.type === NodeType.PROJECT).map(n => n.id), [nodes]);

  useEffect(() => {
    if (!activeTour) {
      setTourLabel("FULL UNIVERSE");
    } else {
      setTourLabel(activeTour.label);
    }
  }, [activeTour]);

  const startCategoryTour = (category: ProjectCategory) => {
    const categoryNodes = nodes.filter(n => n.category === category).map(n => n.id);
    if (categoryNodes.length > 0) {
      const tour: Tour = {
        id: `category-${category}`,
        label: `${category} TOUR`,
        steps: categoryNodes.map(id => ({ nodeId: id })),
        autoAdvance: autoAdvanceLocal,
        delay: 5,
        loop: false,
        active: true,
        currentIndex: 0
      };
      setActiveTour(tour);
      onNodeSelect(categoryNodes[0]);
      setActiveTab('details');
    }
  };

  const handleStartSampleTour = () => {
    const t: Tour = {
      id: 'master-tour',
      label: 'PORTFOLIO MASTER TOUR',
      steps: [
        { nodeId: 'nox', narration: 'Nox: Issue #1 represents the start of a deep narrative journey into scifi noir.', duration: 6, focusOffset: [0, 2, 8], effects: { halo: true, trail: true } },
        { nodeId: 'neuronote', narration: 'NeuroNote bridges analytical thinking with robust AI integration architectures.', duration: 5, focusOffset: [0, 3, 10], effects: { halo: true, particle: true } },
        { nodeId: 'astronova', narration: 'AstroNova explores space physics through high-performance web graphics.', duration: 5, focusOffset: [0, 2, 8], effects: { halo: true } }
      ],
      autoAdvance: autoAdvanceLocal,
      delay: 5,
      loop: false,
      active: true,
      currentIndex: 0
    };
    setActiveTour(t);
    onNodeSelect(t.steps[0].nodeId);
    setActiveTab('details');
  };

  const handleStopTour = () => {
    setActiveTour(null);
    onNodeSelect(null);
  };

  const currentIndex = activeTour?.currentIndex ?? -1;
  const currentTourNode = (currentIndex !== -1 && activeTour) ? nodes.find(n => n.id === activeTour.steps[currentIndex].nodeId) : null;

  const handleNext = () => {
    if (!activeTour) return;
    const nextIndex = ((activeTour.currentIndex ?? 0) + 1) % activeTour.steps.length;
    onTourStepChange(nextIndex);
    onNodeSelect(activeTour.steps[nextIndex].nodeId);
  };

  const handlePrev = () => {
    if (!activeTour) return;
    const prevIndex = ((activeTour.currentIndex ?? 0) - 1 + activeTour.steps.length) % activeTour.steps.length;
    onTourStepChange(prevIndex);
    onNodeSelect(activeTour.steps[prevIndex].nodeId);
  };

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  return (
    <div className="w-80 h-full flex flex-col bg-black/60 border-r border-white/10 backdrop-blur-xl z-20 pointer-events-auto transition-all duration-300 shadow-2xl">
      <div className="p-4 bg-gradient-to-b from-cyan-900/20 to-transparent border-b border-white/10">
        <div className="flex items-center justify-between mb-3">
             <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400 flex items-center gap-2">
                <Rocket size={12} /> {tourLabel}
            </h2>
            {activeTour && (
                <button onClick={handleStopTour} className="text-[9px] text-white/40 hover:text-white uppercase transition-colors">Stop</button>
            )}
        </div>

        <div className="flex gap-2">
            <button 
                onClick={handlePrev} 
                disabled={!activeTour}
                className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors disabled:opacity-20"
            >
                <ChevronLeft size={16} className="text-white/60" />
            </button>
            <div className="flex-1 flex flex-col items-center justify-center border border-white/5 rounded-lg bg-black/20 overflow-hidden relative group cursor-pointer" onClick={() => setActiveTab('details')}>
                 <span className="text-[9px] text-white/30 uppercase tracking-wider">Target</span>
                 <span className="text-xs font-bold text-white truncate max-w-[120px]">
                    {currentTourNode?.label || "Select Node"}
                 </span>
            </div>
            <button 
                onClick={handleNext} 
                disabled={!activeTour}
                className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors disabled:opacity-20"
            >
                <ChevronRight size={16} className="text-white/60" />
            </button>

            <button onClick={() => activeTour ? handleStopTour() : handleStartSampleTour()} className={`ml-2 px-3 py-2 rounded-lg transition-all ${activeTour ? 'bg-red-600/20 text-red-400 border border-red-500/30' : 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'}`}>
               <Sparkles size={16} />
            </button>
        </div>
        
        {activeTour && (
            <button onClick={() => setAutoAdvanceLocal(v => !v)} className={`mt-2 w-full py-1 text-[8px] font-bold uppercase tracking-widest transition-all rounded ${autoAdvanceLocal ? 'bg-cyan-500/10 text-cyan-400' : 'bg-white/5 text-white/40'}`}>
               Auto Advance: {autoAdvanceLocal ? 'Enabled' : 'Disabled'}
            </button>
        )}
      </div>

      <div className="flex border-b border-white/10">
        <button 
          onClick={() => setActiveTab('explore')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'explore' ? 'text-white bg-white/5 border-b-2 border-cyan-500' : 'text-white/30 hover:text-white'}`}
        >
          Explore
        </button>
        <button 
          onClick={() => setActiveTab('details')}
          disabled={!selectedNode}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'details' ? 'text-white bg-white/5 border-b-2 border-cyan-500' : 'text-white/30 disabled:opacity-50'}`}
        >
          Data Log
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
        {activeTab === 'explore' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-300">
            <div className="space-y-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/30 flex items-center gap-2">
                <Filter size={12} /> Start Sector Tour
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {(Object.values(ProjectCategory)).map(cat => (
                  <button 
                    key={cat} 
                    onClick={() => startCategoryTour(cat)}
                    className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 hover:border-cyan-500/50 hover:bg-cyan-500/10 transition-all group text-left"
                  >
                    <span className="text-xs font-bold text-white/70 group-hover:text-cyan-400">{cat} Projects</span>
                    <Play size={10} className="opacity-0 group-hover:opacity-100 text-cyan-400" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/30 flex items-center gap-2">
                <Layers size={12} /> Exploration by Facet
              </h3>
              <div className="flex flex-wrap gap-2">
                {nodes.filter(n => n.type === NodeType.FACET).map(facet => (
                  <button
                    key={facet.id}
                    onClick={() => {
                      const connectedProjects = nodes.filter(n => n.type === NodeType.PROJECT && n.connections.includes(facet.id)).map(n => n.id);
                      if (connectedProjects.length > 0) {
                        const tour: Tour = {
                          id: `facet-${facet.id}`,
                          label: `${facet.label.toUpperCase()} TOUR`,
                          steps: connectedProjects.map(id => ({ nodeId: id })),
                          autoAdvance: autoAdvanceLocal,
                          delay: 5,
                          loop: false,
                          active: true,
                          currentIndex: 0
                        };
                        setActiveTour(tour);
                        onNodeSelect(connectedProjects[0]);
                        setActiveTab('details');
                      }
                    }}
                    className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/30 rounded text-[9px] uppercase tracking-tighter text-white/50 hover:text-white transition-colors"
                  >
                    {facet.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 space-y-3">
                 <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/30">System Configuration</h3>
                 <div className="flex gap-2">
                      <button onClick={onToggleSimulation} className="flex-1 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[10px] font-bold text-white/60 flex items-center justify-center gap-2 uppercase tracking-wider transition-all">
                          {isRunning ? <Pause size={12} /> : <Play size={12} />}
                          Physics
                      </button>
                      <button onClick={onReset} className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-white/40 hover:text-white transition-all">
                          <RotateCcw size={14} />
                      </button>
                 </div>
                 <button 
                  onClick={() => setConfig({ ...config, reducedMotion: !config.reducedMotion })}
                  className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded text-[10px] font-bold uppercase tracking-widest border transition-all ${config.reducedMotion ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-white/5 border-white/10 text-white/40'}`}
                 >
                   <EyeOff size={12} />
                   Reduced Motion: {config.reducedMotion ? 'ON' : 'OFF'}
                 </button>
            </div>
          </div>
        )}

        {activeTab === 'details' && selectedNode ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <div className="flex items-center gap-2 mb-2">
                 <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-black ${
                    selectedNode.category === ProjectCategory.CODE ? 'bg-[#ff00ff]' :
                    selectedNode.category === ProjectCategory.ART ? 'bg-[#00ffff]' : 
                    selectedNode.category === ProjectCategory.WRITING ? 'bg-[#ffbf00]' : 'bg-gray-400'
                 }`}>
                    {selectedNode.category || selectedNode.type}
                 </span>
              </div>
              <h2 className="text-3xl font-bold text-white leading-none tracking-tight">{selectedNode.label}</h2>
            </div>

            <div className="prose prose-invert prose-sm">
                <p className="text-white/70 leading-relaxed text-sm">
                {selectedNode.description || "Loading description..."}
                </p>
            </div>

            <button className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/50 text-cyan-400 font-bold uppercase tracking-widest rounded-lg flex items-center justify-center gap-3 transition-all">
              <span>Launch Full Artifact</span>
              <ExternalLink size={16} />
            </button>
          </div>
        ) : activeTab === 'details' && (
            <div className="flex flex-col items-center justify-center py-12 text-center text-white/20">
                <Info size={40} className="mb-4" />
                <p className="text-xs uppercase tracking-widest">Select Node for Detailed Spec</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
