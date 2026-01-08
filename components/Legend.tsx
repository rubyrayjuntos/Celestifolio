
import React from 'react';
import { ProjectCategory, FacetType } from '../types';

const Legend: React.FC<{ facetColors: Record<FacetType, string> }> = ({ facetColors }) => {
  return (
    <div className="absolute bottom-24 left-6 p-4 rounded-xl border border-white/10 bg-black/40 backdrop-blur-md pointer-events-none select-none z-10 flex flex-col gap-4 animate-in fade-in slide-in-from-left-4">
      <div>
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2">Project Models</h4>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border border-[#00ffff] bg-[#00ffff]/20 rounded-sm" />
            <span className="text-[10px] font-medium text-white/80">ART (Nox Model)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rotate-45 border border-[#ff00ff] bg-[#ff00ff]/20" />
            <span className="text-[10px] font-medium text-white/80">CODE (Icosahedron)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-4 border-x border-t border-[#ffbf00] bg-[#ffbf00]/20 clip-path-diamond" style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }} />
            <span className="text-[10px] font-medium text-white/80">WRITING (Octahedron)</span>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2">Facet Satellites</h4>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          {Object.values(FacetType).map((type) => (
            <div key={type} className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: facetColors[type] }} />
              <span className="text-[10px] font-medium text-white/80 uppercase tracking-tighter">{type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Legend;
