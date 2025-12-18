import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Modal } from '../shared/components/Modal';
import { Icons } from '../shared/icons';
import { CodeBlock } from '../shared/components/CodeBlock';

interface NoteEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title: string, content: string) => void;
  initialTitle?: string;
  initialContent?: string;
  mode: 'create' | 'edit';
}

export const NoteEditorModal: React.FC<NoteEditorModalProps> = ({
                                                                  isOpen,
                                                                  onClose,
                                                                  onSave,
                                                                  initialTitle = '',
                                                                  initialContent = '',
                                                                  mode,
                                                                }) => {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setContent(initialContent);
      setViewMode('edit');
    }
  }, [isOpen, initialTitle, initialContent]);

  const insertText = (before: string, after: string = '') => {
    if (viewMode === 'preview') return;

    const ta = textareaRef.current;
    if (!ta) return;

    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const scrollTop = ta.scrollTop;
    const text = ta.value;
    const selectedText = text.substring(start, end);
    const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);

    setContent(newText);

    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, end + before.length);
      ta.scrollTop = scrollTop;
    });
  };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave(title, content);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      showCloseButton={false}
      className="w-full h-full md:w-[95vw] md:h-[95vh] max-w-none bg-zinc-900 md:rounded-xl overflow-hidden shadow-2xl"
    >
      <div className="flex flex-col h-full w-full bg-zinc-900">

        <div className="flex items-center justify-between px-4 py-3 md:py-4 border-b border-gray-800 bg-zinc-900 shrink-0 gap-4 z-20">
          <input
            type="text"
            placeholder="Note Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 bg-transparent text-xl md:text-2xl font-bold text-white placeholder-gray-600 border-none outline-none focus:ring-0 min-w-0"
            autoFocus
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setViewMode(prev => prev === 'edit' ? 'preview' : 'edit')}
              className="p-2 text-gray-400 hover:text-blue-400 hover:bg-gray-800 rounded transition-colors flex items-center gap-2"
              title={viewMode === 'edit' ? "Switch to Preview" : "Back to Editing"}
            >
              {viewMode === 'edit' ? <Icons.Eye size={20} /> : <Icons.EyeOff size={20} />}
              <span className="text-xs font-medium hidden md:inline">{viewMode === 'edit' ? 'Preview' : 'Edit'}</span>
            </button>
          </div>
        </div>

        {viewMode === 'edit' && (
          <div className="flex items-center gap-1 px-4 py-2 bg-gray-800/90 border-b border-gray-700 shrink-0 overflow-x-auto touch-pan-x no-scrollbar z-10">
            <ToolbarButton label="H1" tooltip="Large Heading" onClick={() => insertText('# ')} />
            <ToolbarButton label="H2" tooltip="Medium Heading" onClick={() => insertText('## ')} />
            <ToolbarButton label="B" tooltip="Bold" onClick={() => insertText('**', '**')} />
            <ToolbarButton label="I" tooltip="Italic" onClick={() => insertText('*', '*')} />
            <div className="w-px h-5 bg-gray-600 mx-2 shrink-0" />
            <ToolbarButton label="Code" tooltip="Code Block" onClick={() => insertText('```\n', '\n```')} />
            <ToolbarButton label="• List" tooltip="Bullet List" onClick={() => insertText('- ')} />
            <ToolbarButton label="1. List" tooltip="Numbered List" onClick={() => insertText('1. ')} />
            <div className="w-px h-5 bg-gray-600 mx-2 shrink-0" />
            <ToolbarButton label="Line" tooltip="Divider" onClick={() => insertText('\n---\n')} />
          </div>
        )}

        <div className="flex-1 relative w-full min-h-0 bg-zinc-900 z-0">
          {viewMode === 'edit' ? (
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start typing your note here..."
              className="absolute inset-0 w-full h-full p-4 md:p-8 bg-transparent resize-none text-gray-200 outline-none font-mono text-base leading-relaxed overflow-auto"
              style={{ tabSize: 2 }}
              spellCheck={false}
            />
          ) : (
            <div className="absolute inset-0 w-full h-full p-4 md:p-8 overflow-y-auto custom-scrollbar bg-zinc-900">
              <div className="prose prose-invert prose-lg max-w-3xl mx-auto markdown-body">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    pre: ({children}) => <>{children}</>,
                    code: CodeBlock
                  }}
                >
                  {content}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        <div className="p-3 md:p-4 border-t border-gray-800 flex justify-end gap-3 bg-zinc-900 shrink-0 z-20">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors text-sm font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim()}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm"
          >
            {mode === 'create' ? 'Create Note' : 'Save Changes'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const ToolbarButton: React.FC<{ label: string; tooltip: string; onClick: () => void }> = ({ label, tooltip, onClick }) => (
  <button
    onClick={onClick}
    title={tooltip}
    className="px-3 py-1.5 text-sm font-semibold text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors whitespace-nowrap min-w-[2.5rem]"
  >
    {label}
  </button>
);