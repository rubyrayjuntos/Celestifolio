
import { PhysicsParams, ProjectCategory, FacetType } from './types';

// --- VISUAL GRAMMAR TABLES ---

export const PROJECT_PHYSICS: Record<ProjectCategory | 'DEFAULT', PhysicsParams> = {
  [ProjectCategory.ART]: {
    mass: 2.0,
    orbitRadius: 15.0,
    springK: 0.18,
    damping: 0.92,
    collisionRadius: 1.2,
    restitution: 0.1
  },
  [ProjectCategory.CODE]: {
    mass: 1.6,
    orbitRadius: 14.5,
    springK: 0.22, // Snappier
    damping: 0.90,
    collisionRadius: 1.0,
    restitution: 0.08
  },
  [ProjectCategory.WRITING]: {
    mass: 1.2,
    orbitRadius: 13.5,
    springK: 0.16, // Looser
    damping: 0.94,
    collisionRadius: 0.9,
    restitution: 0.06
  },
  'DEFAULT': {
    mass: 1.4,
    orbitRadius: 14.0,
    springK: 0.18,
    damping: 0.92,
    collisionRadius: 1.0,
    restitution: 0.08
  }
};

export const FACET_PHYSICS: Record<FacetType, PhysicsParams> = {
  [FacetType.GENRE]: {
    mass: 0.6,
    orbitRadius: 2.5, // Distance from Project
    springK: 0.10,
    damping: 0.98,
    collisionRadius: 0.35,
    restitution: 0.02
  },
  [FacetType.STYLE]: {
    mass: 0.5,
    orbitRadius: 2.2,
    springK: 0.15, // Tight
    damping: 0.99,
    collisionRadius: 0.3,
    restitution: 0.02
  },
  [FacetType.TECH]: {
    mass: 0.7,
    orbitRadius: 2.8,
    springK: 0.12,
    damping: 0.97,
    collisionRadius: 0.4,
    restitution: 0.03
  },
  [FacetType.MOOD]: {
    mass: 0.45,
    orbitRadius: 2.0,
    springK: 0.08, // Drift / Ephemeral
    damping: 0.995, // High drag = floats like smoke
    collisionRadius: 0.28,
    restitution: 0.01
  }
};

export const CENTER_PHYSICS: PhysicsParams = {
  mass: 1000,
  orbitRadius: 0,
  springK: 0,
  damping: 1,
  collisionRadius: 3.0,
  restitution: 0,
  pinned: true
};

export const GLOBAL_PHYSICS_CONFIG = {
  timeStep: 0.016,
  substeps: 4,
  globalRepulsion: 0.6,
  repulsionClamp: 2.0,
  spatialHashCellSize: 3.0
} as const;
