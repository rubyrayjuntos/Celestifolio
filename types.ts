
import { Vector3 } from 'three';

// 1. Node Types
export enum NodeType {
  CENTER = 'CENTER',
  PROJECT = 'PROJECT',
  FACET = 'FACET'
}

// 2. Project Categories
export enum ProjectCategory {
  CODE = 'CODE',
  ART = 'ART',
  WRITING = 'WRITING'
}

// 2.1 Project Variants
export enum ProjectVariant {
  WIDE = 'wide',
  TALL = 'tall',
  FEATURED = 'featured',
  GALLERY = 'gallery',
  SYSTEM = 'system',
  INTERACTIVE_APP = 'interactive application',
  SERIES = 'series'
}

// 3. Facet Types
export enum FacetType {
  GENRE = 'GENRE',
  STYLE = 'STYLE',
  TECH = 'TECH',
  MOOD = 'MOOD'
}

// 4. Physics Parameters
export interface PhysicsParams {
  mass: number;
  orbitRadius: number;       // Preferred distance from its parent (Sun or Project)
  springK: number;           // Stiffness of the connection
  damping: number;           // Air resistance (0.90 = slippery, 0.99 = thick fluid)
  collisionRadius: number;   // Physical size for bumping
  restitution: number;       // Bounciness (0.0 = clay, 1.0 = rubber ball)
  pinned?: boolean;          // True for the Sun
}

// 5. Main Node Interface
export interface Node {
  id: string;
  type: NodeType;
  position: Vector3;
  velocity: Vector3;
  force: Vector3;
  mass: number;
  label: string;
  connections: string[];
  fixed?: boolean;
  
  // Visual/Physics Payload
  physics: PhysicsParams;

  // Optional fields for Projects
  category?: ProjectCategory;
  variant?: ProjectVariant;
  description?: string;
  
  // Optional fields for Facets
  facetType?: FacetType;
}

// 6. Simulation Configuration
export interface SimulationConfig {
  damping: number;
  timeStep: number;
  maxIterations: number;
  convergenceThreshold: number;
  orbitalRadius: number;
  debugMode: boolean;
  reducedMotion: boolean;
  facetVisibility: FacetVisibility;
  facetColors: FacetColors;
}

// 7. Helper Types
export type FacetVisibility = Record<FacetType, boolean>;
export type FacetColors = Record<FacetType, string>;

export interface ForceLogEntry {
  nodeId: string;
  forceType: string;
  vector: Vector3;
  magnitude: number;
}

// 8. Tour Types
export interface TourStep {
  nodeId: string;
  /** Optional custom narration for VoiceGuide */
  narration?: string;
  /** Seconds to show this step (fallback if narration not awaited) */
  duration?: number;
  /** Camera framing offset [x, y, z] relative to node position */
  focusOffset?: [number, number, number];
  /** Visual/effect hints for GraphView */
  effects?: {
    halo?: boolean;
    trail?: boolean;
    particle?: boolean;
    dolly?: { distance?: number; speed?: number };
    orbit?: { radius?: number; speed?: number };
  };
}

export interface Tour {
  id: string;
  label: string;
  steps: TourStep[];
  autoAdvance?: boolean;
  /** default seconds per step if step.duration is not provided */
  delay?: number;
  loop?: boolean;
  /** Controlled by parent when present; GraphView can also manage internally */
  active?: boolean;
  currentIndex?: number;
}
