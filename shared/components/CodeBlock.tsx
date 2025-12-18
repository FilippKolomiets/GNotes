import React, { useState } from 'react';
import { Highlight, themes } from 'prism-react-renderer';
import { Icons } from '../icons';
import { cn } from '../utils';

export const CodeBlock = ({ inline, className, children, ...props }: any) => {
  const match = /language-(\w+)/.exec(className || '');
  const language = match ? match[1] : '';
  const code = String(children).replace(/\n$/, '');
  const [isCopied, setIsCopied] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  if (inline) {
    return (
      <code className={cn("bg-gray-800 text-blue-200 px-1.5 py-0.5 rounded text-sm font-mono border border-gray-700/50", className)} {...props}>
        {children}
      </code>
    );
  }

  return (
    <div className="my-6 rounded-lg overflow-hidden border border-gray-700 bg-[#1e1e1e] shadow-lg">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#252526] border-b border-[#333] text-xs text-gray-400 select-none">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 mr-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50"></div>
          </div>
          <span className="font-mono font-medium lowercase text-gray-300">
            {language || 'text'}
            </span>
        </div>

        <button
          onClick={copyToClipboard}
          className="flex items-center gap-1.5 hover:text-white transition-colors group"
          title="Copy code"
        >
          {isCopied ? (
            <>
              <Icons.Check size={14} className="text-green-400" />
              <span className="text-green-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Icons.Copy size={14} className="group-hover:scale-110 transition-transform" />
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <Highlight
          theme={themes.vsDark}
          code={code}
          language={language || 'text'}
        >
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre style={{...style, backgroundColor: 'transparent'}} className="p-4 float-left min-w-full text-[13px] font-mono leading-relaxed">
                {tokens.map((line, i) => (
                  <div key={i} {...getLineProps({ line })} className="table-row">
                    <span className="table-cell text-right pr-4 text-gray-600 select-none w-8 text-xs">{i + 1}</span>
                    <span className="table-cell">
                        {line.map((token, key) => (
                          <span key={key} {...getTokenProps({ token })} />
                        ))}
                    </span>
                  </div>
                ))}
              </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
};