
export type BlockCategory = 'motion' | 'looks' | 'sound' | 'control' | 'data' | 'event' | 'ai';

export interface Block {
  id: string;
  type: string;
  category: BlockCategory;
  label: string;
  params: Record<string, any>;
  next?: Block;
}

export interface Sprite {
  id: string;
  name: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  opacity: number;
  visible: boolean;
  image: string;
  scripts: Block[];
}

export interface Project {
  id: string;
  name: string;
  sprites: Sprite[];
  variables: Record<string, number | string>;
  description?: string;
  author?: string;
}

export interface Asset {
  id: string;
  name: string;
  type: 'image' | 'sound';
  category: 'characters' | 'backgrounds' | 'items' | 'effects';
  url: string;
}

export interface ProjectTemplate extends Project {
  isFeatured?: boolean;
}
