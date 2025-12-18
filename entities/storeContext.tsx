import React, { createContext, useContext, useEffect, useReducer, useRef, useMemo } from 'react';
import { AppState, Note, Project } from '../types';
import { generateId, markdownToBlocks } from '../shared/utils';

type Action =
  | { type: 'INIT'; payload: AppState }
  | { type: 'IMPORT_DATA'; payload: AppState }
  | { type: 'RESET_ALL_DATA' }
  | { type: 'ADD_NOTE'; payload: { title: string; content: string; projectId: string | null } }
  | { type: 'UPDATE_NOTE'; payload: { id: string; title: string; content: string } }
  | { type: 'DELETE_NOTE'; payload: string }
  | { type: 'SET_ACTIVE_NOTE'; payload: string | null }
  | { type: 'ADD_PROJECT'; payload: { name: string; parentId: string | null } }
  | { type: 'RENAME_PROJECT'; payload: { id: string; name: string } }
  | { type: 'DELETE_PROJECT'; payload: string }
  | { type: 'SET_ACTIVE_PROJECT'; payload: string | null }
  | { type: 'TOGGLE_PROJECT_EXPAND'; payload: string }
  | { type: 'EXPAND_PATH'; payload: string }
  | { type: 'MOVE_NOTE_TO_PROJECT'; payload: { noteId: string; projectId: string | null } }
  | { type: 'MOVE_PROJECT'; payload: { projectId: string; targetParentId: string | null } }
  | { type: 'REORDER_NOTES'; payload: { fromIndex: number; toIndex: number } };

interface StoreContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const initialState: AppState = {
  version: 2,
  notes: {},
  noteIds: [],
  projects: {},
  projectIds: [],
  activeNoteId: null,
  activeProjectId: null,
};

const getDescendantProjectIds = (projects: Record<string, Project>, rootId: string): string[] => {
  const children = Object.values(projects).filter(p => p.parentId === rootId);
  let ids = children.map(c => c.id);
  children.forEach(c => {
    ids = [...ids, ...getDescendantProjectIds(projects, c.id)];
  });
  return ids;
};

const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'INIT':
      return action.payload;

    case 'IMPORT_DATA':
      return { ...action.payload };

    case 'RESET_ALL_DATA':
      return { ...initialState };

    case 'ADD_NOTE': {
      const id = generateId();
      const newNote: Note = {
        id,
        title: action.payload.title,
        blocks: markdownToBlocks(action.payload.content),
        projectId: action.payload.projectId,
        createdAt: Date.now(),
      };
      return {
        ...state,
        notes: { ...state.notes, [id]: newNote },
        noteIds: [id, ...state.noteIds],
        activeNoteId: id,
        projects: action.payload.projectId ? {
          ...state.projects,
          [action.payload.projectId]: { ...state.projects[action.payload.projectId], isExpanded: true }
        } : state.projects
      };
    }

    case 'UPDATE_NOTE': {
      const note = state.notes[action.payload.id];
      if (!note) return state;
      return {
        ...state,
        notes: {
          ...state.notes,
          [action.payload.id]: {
            ...note,
            title: action.payload.title,
            blocks: markdownToBlocks(action.payload.content)
          }
        }
      };
    }

    case 'DELETE_NOTE': {
      const { [action.payload]: deleted, ...remainingNotes } = state.notes;
      return {
        ...state,
        notes: remainingNotes,
        noteIds: state.noteIds.filter(id => id !== action.payload),
        activeNoteId: state.activeNoteId === action.payload ? null : state.activeNoteId
      };
    }

    case 'SET_ACTIVE_NOTE':
      return { ...state, activeNoteId: action.payload };

    case 'ADD_PROJECT': {
      const id = generateId();
      const newProject: Project = {
        id,
        name: action.payload.name,
        parentId: action.payload.parentId,
        isExpanded: true
      };

      const newState = {
        ...state,
        projects: { ...state.projects, [id]: newProject },
        projectIds: [...state.projectIds, id],
        activeProjectId: id
      };

      if (action.payload.parentId && newState.projects[action.payload.parentId]) {
        newState.projects[action.payload.parentId].isExpanded = true;
      }

      return newState;
    }

    case 'RENAME_PROJECT':
      return {
        ...state,
        projects: {
          ...state.projects,
          [action.payload.id]: { ...state.projects[action.payload.id], name: action.payload.name }
        }
      };

    case 'DELETE_PROJECT': {
      const projectsToDelete = [action.payload, ...getDescendantProjectIds(state.projects, action.payload)];

      const remainingProjects = { ...state.projects };
      const remainingProjectIds = state.projectIds.filter(id => !projectsToDelete.includes(id));
      projectsToDelete.forEach(id => delete remainingProjects[id]);

      const remainingNotes = { ...state.notes };
      let remainingNoteIds = [...state.noteIds];

      const notesToDelete = Object.values(state.notes)
        .filter(n => n.projectId && projectsToDelete.includes(n.projectId))
        .map(n => n.id);

      notesToDelete.forEach(id => {
        delete remainingNotes[id];
      });
      remainingNoteIds = remainingNoteIds.filter(id => !notesToDelete.includes(id));

      return {
        ...state,
        projects: remainingProjects,
        projectIds: remainingProjectIds,
        notes: remainingNotes,
        noteIds: remainingNoteIds,
        activeProjectId: state.activeProjectId && projectsToDelete.includes(state.activeProjectId) ? null : state.activeProjectId,
        activeNoteId: state.activeNoteId && notesToDelete.includes(state.activeNoteId) ? null : state.activeNoteId
      };
    }

    case 'SET_ACTIVE_PROJECT':
      return { ...state, activeProjectId: action.payload };

    case 'TOGGLE_PROJECT_EXPAND': {
      const project = state.projects[action.payload];
      if (!project) return state;
      return {
        ...state,
        projects: {
          ...state.projects,
          [action.payload]: { ...project, isExpanded: !project.isExpanded }
        }
      };
    }

    case 'EXPAND_PATH': {
      const targetId = action.payload;
      if (!state.projects[targetId]) return state;

      const newProjects = { ...state.projects };
      let currentId: string | null = targetId;

      while(currentId) {
        if(newProjects[currentId]) {
          newProjects[currentId] = { ...newProjects[currentId], isExpanded: true };
          currentId = newProjects[currentId].parentId;
        } else {
          currentId = null;
        }
      }

      return {
        ...state,
        projects: newProjects,
        activeProjectId: targetId
      };
    }

    case 'MOVE_NOTE_TO_PROJECT': {
      if (!state.notes[action.payload.noteId]) return state;
      return {
        ...state,
        notes: {
          ...state.notes,
          [action.payload.noteId]: {
            ...state.notes[action.payload.noteId],
            projectId: action.payload.projectId
          }
        }
      };
    }

    case 'MOVE_PROJECT': {
      const { projectId, targetParentId } = action.payload;
      if (projectId === targetParentId) return state;

      const descendants = getDescendantProjectIds(state.projects, projectId);
      if (targetParentId && descendants.includes(targetParentId)) {
        return state;
      }

      return {
        ...state,
        projects: {
          ...state.projects,
          [projectId]: { ...state.projects[projectId], parentId: targetParentId }
        }
      };
    }

    case 'REORDER_NOTES': {
      const { fromIndex, toIndex } = action.payload;
      const newIds = [...state.noteIds];
      const [removed] = newIds.splice(fromIndex, 1);
      newIds.splice(toIndex, 0, removed);
      return { ...state, noteIds: newIds };
    }

    default:
      return state;
  }
};

const STORAGE_KEY = 'gnotes-state-v2';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const isLoaded = useRef(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        dispatch({ type: 'INIT', payload: parsed });
      } else {
        const oldData = localStorage.getItem('gnotes-state');
        if (oldData) {
          const parsedOld = JSON.parse(oldData);
          const newProjects: Record<string, Project> = {};
          Object.values(parsedOld.projects as Record<string, any>).forEach((p: any) => {
            newProjects[p.id] = { ...p, parentId: null, isExpanded: true };
          });

          const migratedState: AppState = {
            ...parsedOld,
            version: 2,
            projects: newProjects
          };
          dispatch({ type: 'INIT', payload: migratedState });
        }
      }
    } catch (e) {
      console.error("Data load failed", e);
    }
    isLoaded.current = true;
  }, []);

  useEffect(() => {
    if (!isLoaded.current) return;
    const handler = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }, 500);
    return () => clearTimeout(handler);
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state, dispatch]);

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within a StoreProvider');
  return context;
};