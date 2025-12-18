export type BlockType = 'text' | 'code' | 'divider' | 'section';

export interface NoteBlock {
  id: string;
  type: BlockType;
  content: string;
  language?: string;
}

export interface Note {
  id: string;
  title: string;
  blocks: NoteBlock[];
  projectId: string | null;
  createdAt: number;
}

export interface Project {
  id: string;
  name: string;
  parentId: string | null;
  isExpanded: boolean;
}

export interface AppState {
  version: number;
  notes: Record<string, Note>;
  noteIds: string[];
  projects: Record<string, Project>;
  projectIds: string[];
  activeNoteId: string | null;
  activeProjectId: string | null;
}

export type ViewMode = 'VIEW' | 'EDIT';