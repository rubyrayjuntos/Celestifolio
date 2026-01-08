
import { Vector3 } from 'three';
import { Node, NodeType, ProjectCategory, FacetType, ProjectVariant } from './types';
import { PROJECT_PHYSICS, FACET_PHYSICS, CENTER_PHYSICS } from './physicsConfig';

// --- 1. Data Definitions ---

interface RawProject {
  id: string;
  label: string;
  category: ProjectCategory;
  variant: ProjectVariant;
  facets: string[];
  description?: string;
}

const rawProjects: RawProject[] = [
  { 
    id: 'nox', 
    label: 'Nox: Issue #1', 
    category: ProjectCategory.ART, 
    variant: ProjectVariant.SERIES,
    facets: ['genre_scifi', 'style_noir', 'mood_dramatic', 'tech_digital'],
    description: "A graphic novel following Nox, a rabbit-like resistance fighter in a dystopian city."
  },
  { 
    id: 'tarot', 
    label: 'Tarot Awakened', 
    category: ProjectCategory.ART, 
    variant: ProjectVariant.GALLERY,
    facets: ['genre_fantasy', 'style_surreal', 'mood_mystical', 'tech_ai_art'],
    description: "Reimagining the Major Arcana through modern mysticism and AI collaboration."
  },
  { 
    id: 'neuronote', 
    label: 'NeuroNote', 
    category: ProjectCategory.CODE, 
    variant: ProjectVariant.SYSTEM,
    facets: ['tech_python', 'tech_ai', 'mood_focused', 'genre_tool'],
    description: "A malleable software system for safe, robust AI integration."
  },
  { 
    id: 'kitchen_kontrol', 
    label: 'Kitchen Kontrol', 
    category: ProjectCategory.CODE, 
    variant: ProjectVariant.INTERACTIVE_APP,
    facets: ['tech_react', 'tech_aws', 'genre_saas', 'mood_clean'],
    description: "Comprehensive cafeteria management application for school districts."
  },
  { 
    id: 'chispa', 
    label: 'Chispa: Literacy Spark', 
    category: ProjectCategory.CODE, 
    variant: ProjectVariant.TALL,
    facets: ['tech_react', 'genre_education', 'mood_playful', 'style_accessible'],
    description: "Educational software designed to support adults with dyslexia."
  },
  { 
    id: 'astronova', 
    label: 'AstroNova Game', 
    category: ProjectCategory.CODE, 
    variant: ProjectVariant.FEATURED,
    facets: ['tech_threejs', 'genre_game', 'mood_playful', 'style_retro'],
    description: "Interactive 3D web game exploring space physics."
  },
  { 
    id: 'cartas', 
    label: 'Cartas del Deseo', 
    category: ProjectCategory.WRITING, 
    variant: ProjectVariant.WIDE,
    facets: ['genre_drama', 'mood_dramatic', 'style_surreal'],
    description: "Narrative exploration of desire and memory."
  },
  {
    id: 'infra_hub',
    label: 'RSwan.org Infra',
    category: ProjectCategory.CODE,
    variant: ProjectVariant.SYSTEM,
    facets: ['tech_ubuntu', 'tech_aws', 'genre_tool'],
    description: "Core infrastructure hosting the digital ecosystem."
  }
];

const facets = [
  { id: 'tech_react', label: 'React / Fiber', type: FacetType.TECH },
  { id: 'tech_python', label: 'Python', type: FacetType.TECH },
  { id: 'tech_ai', label: 'LLM / AI', type: FacetType.TECH },
  { id: 'tech_aws', label: 'AWS Cloud', type: FacetType.TECH },
  { id: 'tech_threejs', label: 'Three.js', type: FacetType.TECH },
  { id: 'tech_ubuntu', label: 'Ubuntu / Linux', type: FacetType.TECH },
  { id: 'tech_digital', label: 'Digital Paint', type: FacetType.TECH },
  { id: 'tech_ai_art', label: 'Gen-AI Art', type: FacetType.TECH },
  { id: 'mood_dramatic', label: 'Dramatic', type: FacetType.MOOD },
  { id: 'mood_mystical', label: 'Mystical', type: FacetType.MOOD },
  { id: 'mood_playful', label: 'Playful', type: FacetType.MOOD },
  { id: 'mood_clean', label: 'Clean / Pro', type: FacetType.MOOD },
  { id: 'mood_focused', label: 'Analytical', type: FacetType.MOOD },
  { id: 'genre_scifi', label: 'Sci-Fi', type: FacetType.GENRE },
  { id: 'genre_fantasy', label: 'Fantasy', type: FacetType.GENRE },
  { id: 'genre_tool', label: 'Tool / Utility', type: FacetType.GENRE },
  { id: 'genre_saas', label: 'SaaS Platform', type: FacetType.GENRE },
  { id: 'genre_game', label: 'Game', type: FacetType.GENRE },
  { id: 'genre_drama', label: 'Drama', type: FacetType.GENRE },
  { id: 'genre_education', label: 'EdTech', type: FacetType.GENRE },
  { id: 'style_noir', label: 'Noir', type: FacetType.STYLE },
  { id: 'style_surreal', label: 'Surrealist', type: FacetType.STYLE },
  { id: 'style_retro', label: 'Retro', type: FacetType.STYLE },
  { id: 'style_accessible', label: 'Accessible', type: FacetType.STYLE },
];

export const generateInitialNodes = (): Node[] => {
  const nodes: Node[] = [];

  // 1. Sun (Ray Swan)
  nodes.push({
    id: 'center',
    type: NodeType.CENTER,
    position: new Vector3(0, 0, 0),
    velocity: new Vector3(0, 0, 0),
    force: new Vector3(0, 0, 0),
    mass: CENTER_PHYSICS.mass,
    label: 'Ray Swan',
    connections: [],
    physics: CENTER_PHYSICS
  });

  // 2. Projects (Planets)
  rawProjects.forEach((project, index) => {
    const phi = Math.acos(1 - 2 * (index + 0.5) / rawProjects.length);
    const theta = Math.PI * (1 + Math.sqrt(5)) * index;
    const physProfile = PROJECT_PHYSICS[project.category] || PROJECT_PHYSICS.DEFAULT;
    const r = physProfile.orbitRadius;

    const pos = new Vector3(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta),
      r * Math.cos(phi)
    );

    nodes.push({
      id: project.id,
      type: NodeType.PROJECT,
      position: pos,
      velocity: new Vector3(0, 0, 0),
      force: new Vector3(0, 0, 0),
      mass: physProfile.mass,
      label: project.label,
      category: project.category,
      variant: project.variant,
      connections: project.facets,
      description: project.description,
      physics: physProfile
    });
  });

  // 3. Facets (Satellites)
  facets.forEach((facet) => {
    const physProfile = FACET_PHYSICS[facet.type];
    const pos = new Vector3(
      (Math.random() - 0.5) * 5,
      (Math.random() - 0.5) * 5,
      (Math.random() - 0.5) * 5
    );

    nodes.push({
      id: facet.id,
      type: NodeType.FACET,
      position: pos,
      velocity: new Vector3(0, 0, 0),
      force: new Vector3(0, 0, 0),
      mass: physProfile.mass,
      label: facet.label,
      facetType: facet.type,
      connections: [],
      physics: physProfile
    });
  });

  return nodes;
};
