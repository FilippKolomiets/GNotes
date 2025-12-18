import React, { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useStore } from '../entities/storeContext';
import { Icons } from '../shared/icons';
import { formatDate, blocksToMarkdown } from '../shared/utils';
import { NoteEditorModal } from '../features/NoteEditorModal';
import { CodeBlock } from '../shared/components/CodeBlock';
import { Project } from '../types';

interface ChatAreaProps {
  onOpenSidebar: () => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ onOpenSidebar }) => {
  const { state, dispatch } = useStore();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const activeNote = useMemo(() =>
      state.activeNoteId ? state.notes[state.activeNoteId] : null
    , [state.notes, state.activeNoteId]);

  const markdownContent = useMemo(() =>
      activeNote ? blocksToMarkdown(activeNote.blocks) : ''
    , [activeNote]);

  const breadcrumbs = useMemo(() => {
    if (!activeNote || !activeNote.projectId) return [];

    const path: Project[] = [];
    let currentId: string | null = activeNote.projectId;

    while (currentId && state.projects[currentId]) {
      const project = state.projects[currentId];
      path.unshift(project);
      currentId = project.parentId;
    }
    return path;
  }, [state.projects, activeNote?.projectId]);

  const handleNavigate = (projectId: string | null) => {
    dispatch({ type: 'SET_ACTIVE_PROJECT', payload: projectId });
    dispatch({ type: 'SET_ACTIVE_NOTE', payload: null });
  };

  const handleUpdate = (title: string, content: string) => {
    if (!activeNote) return;
    dispatch({ type: 'UPDATE_NOTE', payload: { id: activeNote.id, title, content } });
  };

  const markdownComponents = useMemo(() => ({
    pre: ({children}: any) => <>{children}</>,
    code: CodeBlock
  }), []);

  if (!activeNote) {
    return (
      <div className="flex-1 flex flex-col h-full bg-gray-900 relative">
        <header className="md:hidden flex items-center px-4 py-4 border-b border-gray-800 bg-gray-900">
          <button onClick={onOpenSidebar} className="p-2 -ml-2 text-gray-400 hover:text-white">
            <Icons.Menu size={24} />
          </button>
          <span className="ml-4 font-semibold text-gray-200">GNotes</span>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center text-gray-500 select-none p-4 text-center">
          <div className="w-16 h-16 bg-gray-800/50 rounded-2xl flex items-center justify-center mb-4 border border-gray-800">
            <Icons.CornerDown size={32} className="opacity-40" />
          </div>
          <h2 className="text-xl font-medium mb-2 text-gray-300">No Note Selected</h2>
          <p className="max-w-xs text-sm text-gray-500">
            Open the menu to select a note or create a new one.
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 flex flex-col h-full bg-gray-900 overflow-hidden relative w-full">
      <header className="flex items-center justify-between px-4 md:px-8 py-3 md:py-4 border-b border-gray-800 bg-gray-900 z-10 sticky top-0 shrink-0">
        <div className="flex items-center gap-3 md:gap-4 overflow-hidden min-w-0 flex-1">
          <button onClick={onOpenSidebar} className="md:hidden p-1 text-gray-400 hover:text-white shrink-0">
            <Icons.Menu size={24} />
          </button>

          <div className="flex flex-col gap-1 overflow-hidden min-w-0 flex-1">
            <h1 className="text-lg md:text-xl font-bold text-gray-100 truncate tracking-tight leading-tight">{activeNote.title}</h1>

            <div className="text-xs text-gray-500 flex items-center h-6 w-full">
              <div className="flex items-center gap-x-1.5 overflow-x-auto whitespace-nowrap no-scrollbar mask-fade-right pr-4">
                <span className="shrink-0">{formatDate(activeNote.createdAt)}</span>

                {breadcrumbs.length > 0 && (
                  <>
                    <span className="text-gray-700 shrink-0">•</span>
                    <div className="flex items-center gap-1 text-blue-400/80 shrink-0">
                      <Icons.Folder size={10} className="shrink-0 mr-0.5" />
                      <span
                        onClick={() => handleNavigate(null)}
                        className="hover:text-blue-300 cursor-pointer transition-colors hover:underline"
                      >
                                    Root
                                </span>

                      {breadcrumbs.map((p) => (
                        <div key={p.id} className="flex items-center gap-1">
                          <Icons.ChevronRight size={10} className="text-gray-600 shrink-0" />
                          <span
                            onClick={() => handleNavigate(p.id)}
                            className="hover:text-blue-300 cursor-pointer transition-colors hover:underline"
                          >
                                            {p.name}
                                        </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsEditModalOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-gray-800 hover:bg-gray-700 hover:text-white text-gray-300 rounded-md border border-gray-700 transition-colors text-sm font-medium shrink-0 ml-2"
        >
          <Icons.Edit size={16} />
          <span className="hidden md:inline">Edit</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto custom-scrollbar w-full">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">

          <div className="flex justify-end mb-8 opacity-80">
            <div className="bg-gray-800/50 text-gray-400 px-3 py-1.5 md:px-4 md:py-2 rounded-lg border border-gray-800 text-xs font-mono max-w-[80%] truncate">
              Context: {activeNote.title}
            </div>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="prose prose-invert prose-base md:prose-lg max-w-none markdown-body text-gray-300 break-words">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {markdownContent}
              </ReactMarkdown>
            </div>
          </div>

          <div className="h-32" />
        </div>
      </div>

      <NoteEditorModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleUpdate}
        initialTitle={activeNote.title}
        initialContent={markdownContent}
        mode="edit"
      />
    </main>
  );
};