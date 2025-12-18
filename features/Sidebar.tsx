import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useStore } from '../entities/storeContext';
import { Icons } from '../shared/icons';
import { cn, downloadJson, readJsonFile } from '../shared/utils';
import { ContextMenu } from '../shared/components/ContextMenu';
import { Modal } from '../shared/components/Modal';

interface DragState {
  isDragging: boolean;
  type: 'note' | 'project';
  draggedId: string | null;
}

interface SidebarActions {
  handleDragStart: (e: React.DragEvent, id: string, type: 'note' | 'project') => void;
  handleDragEnd: () => void;
  handleDragOver: (e: React.DragEvent) => void;
  handleDrop: (e: React.DragEvent, targetProjectId: string | null) => void;
  selectNote: (noteId: string) => void;
  selectProject: (projectId: string | null) => void;
  handleContextMenu: (e: React.MouseEvent, id: string, type: 'note' | 'project') => void;
  toggleExpand: (projectId: string) => void;
  openProjectModal: (mode: 'create' | 'rename', targetId: string | null, parentId: string | null) => void;
  triggerNoteCreation: (projectId: string | null) => void;
}

interface FileTreeItemProps {
  projectId: string | null;
  level: number;
  dragState: DragState;
  actions: SidebarActions;
  isDeleteMode: boolean;
  onDeleteRequest: (id: string, type: 'note' | 'project') => void;
}

const FileTreeItem: React.FC<FileTreeItemProps> = React.memo(({ projectId, level, dragState, actions, isDeleteMode, onDeleteRequest }) => {
  const { state } = useStore();

  const { childProjects, childNotes } = useMemo(() => {
    const sortedProjects = state.projectIds
      .map(id => state.projects[id])
      .filter(p => p.parentId === projectId)
      .sort((a, b) => a.name.localeCompare(b.name));

    const sortedNotes = state.noteIds
      .map(id => state.notes[id])
      .filter(n => n.projectId === projectId)
      .sort((a, b) => b.createdAt - a.createdAt);

    return { childProjects: sortedProjects, childNotes: sortedNotes };
  }, [state.projectIds, state.projects, state.noteIds, state.notes, projectId]);

  const project = projectId ? state.projects[projectId] : null;
  const isExpanded = project ? project.isExpanded : true;
  const isActive = state.activeProjectId === projectId;

  if (projectId !== null && !project) return null;

  return (
    <div className="select-none">
      {projectId !== null && (
        <div
          draggable={!isDeleteMode}
          onDragStart={(e) => !isDeleteMode && actions.handleDragStart(e, projectId, 'project')}
          onDragEnd={actions.handleDragEnd}
          onDragOver={actions.handleDragOver}
          onDrop={(e) => !isDeleteMode && actions.handleDrop(e, projectId)}
          onClick={() => {
            if (isDeleteMode) onDeleteRequest(projectId, 'project');
            else actions.selectProject(projectId);
          }}
          onContextMenu={(e) => !isDeleteMode && actions.handleContextMenu(e, projectId, 'project')}
          className={cn(
            "flex items-center gap-1.5 py-1 pr-2 rounded cursor-pointer transition-colors group border border-transparent relative",
            isActive ? "bg-blue-500/10 text-blue-200 border-blue-500/20" : "text-gray-400 hover:text-gray-100 hover:bg-gray-800",
            dragState.draggedId === projectId && dragState.type === 'project' ? "opacity-50" : "",
            isDeleteMode ? "hover:bg-red-900/20 hover:text-red-300" : ""
          )}
          style={{ paddingLeft: `${level * 12 + 8}px` }}
        >
          <button
            onClick={(e) => { e.stopPropagation(); actions.toggleExpand(projectId); }}
            className="p-0.5 hover:bg-white/10 rounded transition-colors"
          >
            <Icons.ChevronRight size={14} className={cn("transition-transform duration-200", isExpanded ? "rotate-90" : "")} />
          </button>

          {isExpanded ? <Icons.FolderOpen size={16} className={cn("shrink-0", isDeleteMode ? "text-red-400" : "text-blue-400")} /> : <Icons.Folder size={16} className={cn("shrink-0", isDeleteMode ? "text-red-400" : "text-blue-400")} />}

          <span className="truncate text-sm font-medium flex-1">{project?.name}</span>

          {!isDeleteMode && (
            <div className="opacity-0 group-hover:opacity-100 flex items-center transition-opacity absolute right-2 bg-gray-950/80 rounded shadow-sm border border-gray-800">
              <button
                onClick={(e) => { e.stopPropagation(); actions.openProjectModal('create', null, projectId); }}
                className="p-1 hover:text-white hover:bg-gray-700 rounded-l"
                title="New Subfolder"
              >
                <Icons.FolderPlus size={13} />
              </button>
              <div className="w-px h-3 bg-gray-700"></div>
              <button
                onClick={(e) => { e.stopPropagation(); actions.triggerNoteCreation(projectId); }}
                className="p-1 hover:text-white hover:bg-gray-700 rounded-r"
                title="New Note Here"
              >
                <Icons.FilePlus size={13} />
              </button>
            </div>
          )}

          {isDeleteMode && (
            <Icons.Trash size={14} className="text-red-500 shrink-0" />
          )}
        </div>
      )}

      {(isExpanded || projectId === null) && (
        <div className="relative">
          {projectId !== null && childProjects.length + childNotes.length > 0 && (
            <div
              className="absolute bg-gray-800 w-px bottom-0 top-0"
              style={{ left: `${level * 12 + 15}px` }}
            />
          )}

          <div
            onDragOver={actions.handleDragOver}
            onDrop={(e) => !isDeleteMode && actions.handleDrop(e, projectId)}
            className="min-h-[5px]"
          >
            {childProjects.map(p => (
              <FileTreeItem
                key={p.id}
                projectId={p.id}
                level={projectId === null ? 0 : level + 1}
                dragState={dragState}
                actions={actions}
                isDeleteMode={isDeleteMode}
                onDeleteRequest={onDeleteRequest}
              />
            ))}

            {childNotes.map(note => (
              <div
                key={note.id}
                draggable={!isDeleteMode}
                onDragStart={(e) => !isDeleteMode && actions.handleDragStart(e, note.id, 'note')}
                onDragEnd={actions.handleDragEnd}
                onDragOver={actions.handleDragOver}
                onDrop={(e) => !isDeleteMode && actions.handleDrop(e, projectId)}
                onClick={() => {
                  if (isDeleteMode) onDeleteRequest(note.id, 'note');
                  else actions.selectNote(note.id);
                }}
                onContextMenu={(e) => !isDeleteMode && actions.handleContextMenu(e, note.id, 'note')}
                className={cn(
                  "flex items-center gap-2 py-1 pr-2 rounded cursor-pointer border border-transparent transition-all group relative",
                  state.activeNoteId === note.id && !isDeleteMode ? "bg-gray-800 text-white" : "text-gray-400 hover:text-gray-200 hover:bg-gray-800/50",
                  dragState.draggedId === note.id && dragState.type === 'note' ? "opacity-50" : "",
                  isDeleteMode ? "hover:bg-red-900/20 hover:text-red-300" : ""
                )}
                style={{ paddingLeft: `${(projectId === null ? 0 : level + 1) * 12 + 24}px` }}
              >
                <Icons.File size={14} className={cn("shrink-0", state.activeNoteId === note.id && !isDeleteMode ? "text-blue-400" : "text-gray-600", isDeleteMode ? "text-red-500/70" : "")} />
                <span className="truncate text-sm flex-1">{note.title || "Untitled"}</span>

                {!isDeleteMode && (
                  <div className="opacity-0 group-hover:opacity-100 absolute right-2 bg-gray-800 shadow-sm rounded">
                    <button onClick={(e) => { e.stopPropagation(); actions.handleContextMenu(e, note.id, 'note'); }} className="p-1 hover:text-white"><Icons.More size={14} /></button>
                  </div>
                )}
                {isDeleteMode && (
                  <Icons.Trash size={14} className="text-red-500 opacity-0 group-hover:opacity-100" />
                )}
              </div>
            ))}

            {projectId !== null && childProjects.length === 0 && childNotes.length === 0 && (
              <div
                className="py-1 text-xs text-gray-600 italic select-none"
                style={{ paddingLeft: `${(level + 1) * 12 + 24}px` }}
              >
                Empty
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

interface SidebarProps {
  onCreateNote: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCreateNote, isOpen, onClose }) => {
  const { state, dispatch } = useStore();
  const [dragState, setDragState] = useState<DragState>({ isDragging: false, type: 'note', draggedId: null });
  const [searchQuery, setSearchQuery] = useState('');
  const [isDeleteMode, setIsDeleteMode] = useState(false);

  const [contextMenu, setContextMenu] = useState<{ isOpen: boolean; x: number; y: number; id: string; type: 'note' | 'project' } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string; type: 'note' | 'project' } | null>(null);
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [projectModal, setProjectModal] = useState<{ isOpen: boolean; mode: 'create' | 'rename'; targetId: string | null; parentId: string | null; initialName?: string } | null>(null);
  const [projectInput, setProjectInput] = useState('');
  const [deleteTimer, setDeleteTimer] = useState(5);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (deleteAllConfirm) {
      setDeleteTimer(5);
      interval = setInterval(() => {
        setDeleteTimer(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [deleteAllConfirm]);

  const handleDeleteAll = () => {
    if (deleteTimer > 0) return;
    dispatch({ type: 'RESET_ALL_DATA' });
    setDeleteAllConfirm(false);
    setIsDeleteMode(false);
  };

  const handleDragStart = useCallback((e: React.DragEvent, id: string, type: 'note' | 'project') => {
    e.stopPropagation();
    e.dataTransfer.setData('id', id);
    e.dataTransfer.setData('type', type);
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => {
      setDragState({ isDragging: true, type, draggedId: id });
    }, 0);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDragState({ isDragging: false, type: 'note', draggedId: null });
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetProjectId: string | null) => {
    e.preventDefault();
    e.stopPropagation();

    const id = e.dataTransfer.getData('id');
    const type = e.dataTransfer.getData('type') as 'note' | 'project';

    if (!id) return;

    if (type === 'note') {
      dispatch({ type: 'MOVE_NOTE_TO_PROJECT', payload: { noteId: id, projectId: targetProjectId } });
    } else if (type === 'project') {
      if (id === targetProjectId) return;
      dispatch({ type: 'MOVE_PROJECT', payload: { projectId: id, targetParentId: targetProjectId } });
    }

    setDragState({ isDragging: false, type: 'note', draggedId: null });
  }, [dispatch]);

  const selectNote = useCallback((noteId: string) => {
    dispatch({ type: 'SET_ACTIVE_NOTE', payload: noteId });
    if (window.innerWidth < 768) onClose();
  }, [dispatch, onClose]);

  const selectProject = useCallback((projectId: string | null) => {
    dispatch({ type: 'SET_ACTIVE_PROJECT', payload: projectId });
  }, [dispatch]);

  const handleContextMenu = useCallback((e: React.MouseEvent, id: string, type: 'note' | 'project') => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ isOpen: true, x: e.clientX, y: e.clientY, id, type });
  }, []);

  const toggleExpand = useCallback((projectId: string) => {
    dispatch({ type: 'TOGGLE_PROJECT_EXPAND', payload: projectId });
  }, [dispatch]);

  const handleRenameInit = useCallback((id: string, name: string) => {
    setProjectModal({ isOpen: true, mode: 'rename', targetId: id, parentId: null, initialName: name });
    setProjectInput(name);
  }, []);

  const handleCreateInit = useCallback((parentId: string | null) => {
    setProjectModal({ isOpen: true, mode: 'create', targetId: null, parentId, initialName: '' });
    setProjectInput('');
  }, []);

  const triggerNoteCreation = useCallback((projectId: string | null) => {
    dispatch({ type: 'SET_ACTIVE_PROJECT', payload: projectId });
    onCreateNote();
  }, [dispatch, onCreateNote]);

  const actions = useMemo<SidebarActions>(() => ({
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    selectNote,
    selectProject,
    handleContextMenu,
    toggleExpand,
    openProjectModal: (mode, targetId, parentId) => {
      if (mode === 'create') handleCreateInit(parentId);
      else {
        setProjectModal({ isOpen: true, mode, targetId, parentId, initialName: '' });
        setProjectInput('');
      }
    },
    triggerNoteCreation
  }), [handleDragStart, handleDragEnd, handleDragOver, handleDrop, selectNote, selectProject, handleContextMenu, toggleExpand, handleCreateInit, triggerNoteCreation]);

  const handleCreateProject = () => {
    if (!projectInput.trim() || !projectModal) return;

    if (projectModal.mode === 'create') {
      dispatch({ type: 'ADD_PROJECT', payload: { name: projectInput, parentId: projectModal.parentId } });
    } else {
      if (projectModal.targetId) {
        dispatch({ type: 'RENAME_PROJECT', payload: { id: projectModal.targetId, name: projectInput } });
      }
    }

    setProjectModal(null);
    setProjectInput('');
  };

  const handleExport = () => {
    downloadJson(state, `gnotes-backup-${new Date().toISOString().split('T')[0]}.json`);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await readJsonFile(file);
      if (data && data.version && data.notes) {
        dispatch({ type: 'IMPORT_DATA', payload: data });
      } else {
        alert('Invalid backup file format');
      }
    } catch (err) {
      console.error('Import failed', err);
      alert('Failed to import data');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSearchResultClick = (type: 'note' | 'project', id: string) => {
    if (type === 'project') {
      dispatch({ type: 'EXPAND_PATH', payload: id });
      dispatch({ type: 'SET_ACTIVE_NOTE', payload: null });
    } else {
      dispatch({ type: 'SET_ACTIVE_NOTE', payload: id });
    }
    setSearchQuery('');
    if (window.innerWidth < 768) onClose();
  };

  const filteredResults = useMemo(() => {
    if (!searchQuery) return null;
    const lowerQuery = searchQuery.toLowerCase();

    const foundNotes = state.noteIds
      .map(id => state.notes[id])
      .filter(note => note.title.toLowerCase().includes(lowerQuery));

    const foundProjects = state.projectIds
      .map(id => state.projects[id])
      .filter(project => project.name.toLowerCase().includes(lowerQuery));

    return { foundNotes, foundProjects };
  }, [searchQuery, state.noteIds, state.notes, state.projectIds, state.projects]);


  return (
    <>
      <div
        className={cn(
          "fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity md:hidden",
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-gray-950 border-r border-gray-800 flex flex-col h-full shrink-0 select-none transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 shadow-xl",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>

        <div className="flex flex-col border-b border-gray-800 shrink-0">
          <div className="p-3 flex items-center justify-between gap-2">
            <div className="font-bold text-gray-200 px-2 tracking-wider flex items-center gap-2 mr-auto truncate">
              <div className={cn("w-3 h-3 rounded-full shrink-0 transition-colors", isDeleteMode ? "bg-red-500 animate-pulse" : "bg-blue-500")} />
              <span className="truncate">WORKSPACE</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsDeleteMode(!isDeleteMode)}
                className={cn(
                  "p-1.5 rounded transition-colors relative",
                  isDeleteMode ? "text-red-400 bg-red-900/20" : "text-gray-400 hover:text-white hover:bg-gray-800"
                )}
                title={isDeleteMode ? "Exit Delete Mode" : "Delete Mode"}
              >
                <Icons.Trash size={16} />
              </button>

              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".json"
                onChange={handleImportFile}
              />
              {!isDeleteMode && (
                <>
                  <button
                    onClick={handleImportClick}
                    className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                    title="Import Data"
                  >
                    <Icons.Upload size={16} />
                  </button>
                  <button
                    onClick={handleExport}
                    className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                    title="Export Data"
                  >
                    <Icons.Download size={16} />
                  </button>
                </>
              )}
              <button onClick={onClose} className="md:hidden text-gray-400 p-1.5 ml-1">
                <Icons.Close size={20} />
              </button>
            </div>
          </div>

          {isDeleteMode && (
            <div className="px-3 pb-3 animate-in fade-in slide-in-from-top-1">
              <button
                onClick={() => setDeleteAllConfirm(true)}
                className="w-full bg-red-900/30 text-red-400 hover:bg-red-900/50 border border-red-900/50 py-1.5 rounded text-xs font-bold tracking-wide uppercase transition-colors"
              >
                Delete All Data
              </button>
            </div>
          )}

          {!isDeleteMode && (
            <div className="px-3 pb-3 flex items-center gap-2">
              <div className="relative group flex-1">
                <Icons.Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full bg-gray-900 border border-gray-800 rounded-md py-1.5 pl-8 pr-3 text-sm text-gray-200 focus:outline-none focus:border-blue-500/50 focus:bg-gray-800 transition-all placeholder:text-gray-600"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                  >
                    <Icons.Close size={12} />
                  </button>
                )}
              </div>

              <div className="w-px h-6 bg-gray-800 shrink-0"></div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleCreateInit(null)}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                  title="New Root Folder"
                >
                  <Icons.FolderPlus size={18} />
                </button>
                <button
                  onClick={onCreateNote}
                  className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 rounded transition-colors"
                  title="New Note"
                >
                  <Icons.FilePlus size={18} />
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          className="flex-1 overflow-y-auto custom-scrollbar p-2"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, null)}
        >
          {!searchQuery ? (
            <>
              <div
                className={cn(
                  "mb-2 px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-between group cursor-pointer hover:bg-gray-900 rounded",
                  state.activeProjectId === null ? "text-blue-400" : ""
                )}
                onClick={() => selectProject(null)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, null)}
              >
                <span>Root</span>
              </div>

              <FileTreeItem
                projectId={null}
                level={-1}
                dragState={dragState}
                actions={actions}
                isDeleteMode={isDeleteMode}
                onDeleteRequest={(id, type) => setDeleteConfirm({ isOpen: true, id, type })}
              />

              {state.noteIds.length === 0 && state.projectIds.length === 0 && (
                <div className="text-center mt-10 text-gray-600 text-sm px-4">
                  <p>No files yet.</p>
                  <button onClick={onCreateNote} className="text-blue-500 hover:underline mt-2">Create a note</button>
                </div>
              )}
            </>
          ) : (
            <div className="px-1">
              <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider px-2">Search Results</div>

              {filteredResults?.foundProjects.map(project => (
                <div
                  key={project.id}
                  onClick={() => handleSearchResultClick('project', project.id)}
                  className="flex items-center gap-2 py-1.5 px-2 rounded cursor-pointer hover:bg-gray-800 text-gray-300 mb-0.5 group"
                >
                  <Icons.FolderOpen size={14} className="text-blue-400 shrink-0" />
                  <span className="truncate text-sm flex-1">{project.name}</span>
                  <Icons.ChevronRight size={14} className="opacity-0 group-hover:opacity-100 text-gray-500" />
                </div>
              ))}

              {filteredResults?.foundNotes.map(note => (
                <div
                  key={note.id}
                  onClick={() => handleSearchResultClick('note', note.id)}
                  className="flex items-center gap-2 py-1.5 px-2 rounded cursor-pointer hover:bg-gray-800 text-gray-300 mb-0.5"
                >
                  <Icons.File size={14} className="text-gray-500 shrink-0" />
                  <span className="truncate text-sm">{note.title}</span>
                </div>
              ))}

              {filteredResults?.foundProjects.length === 0 && filteredResults?.foundNotes.length === 0 && (
                <div className="text-center mt-8 text-gray-600 text-sm">
                  No results found.
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {contextMenu && (
        <ContextMenu
          isOpen={contextMenu.isOpen}
          onClose={() => setContextMenu(null)}
          position={contextMenu}
          items={[
            ...(contextMenu.type === 'project' ? [
              {
                label: 'New Subfolder',
                icon: <Icons.FolderPlus size={14} />,
                onClick: () => handleCreateInit(contextMenu.id)
              },
              {
                label: 'New Note',
                icon: <Icons.FilePlus size={14} />,
                onClick: () => triggerNoteCreation(contextMenu.id)
              },
              {
                label: 'Rename',
                icon: <Icons.Edit size={14} />,
                onClick: () => handleRenameInit(contextMenu.id, state.projects[contextMenu.id]?.name || '')
              },
            ] : []),
            {
              label: 'Delete',
              icon: <Icons.Trash size={14} />,
              danger: true,
              onClick: () => setDeleteConfirm({ isOpen: true, id: contextMenu.id, type: contextMenu.type }),
            },
          ]}
        />
      )}

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title={deleteConfirm?.type === 'project' ? "Delete Folder" : "Delete Note"}
        className="max-w-sm"
      >
        <div className="p-4">
          <p className="text-gray-300 mb-6">
            {deleteConfirm?.type === 'project'
              ? "Are you sure? This will delete the folder and ALL items inside it."
              : "Are you sure you want to delete this note?"}
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-gray-400 hover:text-white">Cancel</button>
            <button
              onClick={() => {
                if (deleteConfirm) {
                  if (deleteConfirm.type === 'project') dispatch({ type: 'DELETE_PROJECT', payload: deleteConfirm.id });
                  else dispatch({ type: 'DELETE_NOTE', payload: deleteConfirm.id });
                }
                setDeleteConfirm(null);
              }}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded text-sm"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={deleteAllConfirm}
        onClose={() => { setDeleteAllConfirm(false); setDeleteTimer(5); }}
        title="Delete Everything?"
        className="max-w-sm border-red-900/50"
      >
        <div className="p-4">
          <div className="flex flex-col items-center justify-center mb-6 text-center">
            <div className="w-12 h-12 bg-red-900/20 rounded-full flex items-center justify-center text-red-500 mb-4">
              <Icons.Trash size={24} />
            </div>
            <p className="text-gray-300">
              This will wipe <strong>ALL</strong> notes and folders. This action cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => { setDeleteAllConfirm(false); setDeleteTimer(5); }} className="px-4 py-2 text-gray-400 hover:text-white">Cancel</button>
            <button
              onClick={handleDeleteAll}
              disabled={deleteTimer > 0}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all min-w-[100px]"
            >
              {deleteTimer > 0 ? `Wait ${deleteTimer}s` : "Delete All"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!projectModal}
        onClose={() => setProjectModal(null)}
        title={projectModal?.mode === 'create' ? "New Folder" : "Rename Folder"}
        className="max-w-sm"
      >
        <div className="p-4 flex flex-col gap-4">
          <input
            type="text"
            value={projectInput}
            onChange={(e) => setProjectInput(e.target.value)}
            placeholder="Folder Name"
            className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white outline-none focus:border-blue-500"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
          />
          <div className="flex justify-end gap-3">
            <button onClick={() => setProjectModal(null)} className="text-gray-400 hover:text-white text-sm">Cancel</button>
            <button onClick={handleCreateProject} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded text-white text-sm">
              {projectModal?.mode === 'create' ? "Create" : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};