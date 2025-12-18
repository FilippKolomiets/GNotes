import React from 'react';
import { createPortal } from 'react-dom';
import { Icons } from '../icons';
import { cn } from '../utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
  showCloseButton?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
                                              isOpen,
                                              onClose,
                                              title,
                                              children,
                                              className,
                                              showCloseButton = true,
                                            }) => {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div
        className={cn(
          "relative bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-lg flex flex-col transform transition-all animate-in fade-in zoom-in-95 duration-200 max-h-[100vh]",
          className
        )}
      >
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between p-4 border-b border-gray-800 shrink-0">
            {title && <h3 className="text-lg font-semibold text-gray-100">{title}</h3>}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="p-1 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
              >
                <Icons.Close size={20} />
              </button>
            )}
          </div>
        )}

        <div className="p-0 flex-1 min-h-0 flex flex-col w-full relative">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};