import React, { useState } from 'react';
import { StoreProvider, useStore } from './entities/storeContext';
import { Sidebar } from './features/Sidebar';
import { ChatArea } from './widgets/ChatArea';
import { NoteEditorModal } from './features/NoteEditorModal';

const AppLayout: React.FC = () => {
  const { state, dispatch } = useStore();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const handleCreateNote = (title: string, content: string) => {
    dispatch({ type: 'ADD_NOTE', payload: { title, content, projectId: state.activeProjectId } });
  };

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-gray-100 font-sans overflow-hidden relative">
      <Sidebar
        onCreateNote={() => {
          setIsCreateModalOpen(true);
          setIsMobileSidebarOpen(false);
        }}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      <ChatArea onOpenSidebar={() => setIsMobileSidebarOpen(true)} />

      <NoteEditorModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={handleCreateNote}
        mode="create"
      />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <StoreProvider>
      <AppLayout />
    </StoreProvider>
  );
};

export default App;