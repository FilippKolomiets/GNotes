import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { NoteBlock, BlockType } from "../types";

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
};

export const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs));
};

export const formatDate = (timestamp: number): string => {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(new Date(timestamp));
};

export const blocksToMarkdown = (blocks: NoteBlock[]): string => {
  return blocks.map(b => {
    if (b.type === 'code') {
      const backtickSequences: string[] = b.content.match(/`+/g) || [];
      const longestBacktick = backtickSequences.reduce((max: number, str: string) => Math.max(max, str.length), 0);
      const fenceLength = Math.max(3, longestBacktick + 1);
      const fence = '`'.repeat(fenceLength);

      return `${fence}${b.language || ''}\n${b.content}\n${fence}`;
    }
    if (b.type === 'divider') return '---';
    return b.content;
  }).join('\n\n');
};

export const markdownToBlocks = (text: string): NoteBlock[] => {
  const blocks: NoteBlock[] = [];
  const lines = text.split('\n');
  let buffer: string[] = [];
  let inCode = false;
  let lang = '';
  let currentFence = '';

  const flushBuffer = (type: BlockType = 'text') => {
    if (buffer.length > 0) {
      blocks.push({
        id: generateId(),
        type,
        content: buffer.join('\n'),
        ...(type === 'code' ? { language: lang } : {})
      });
      buffer = [];
    }
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^(\s*)(`{3,}|~{3,})(.*)$/);

    if (inCode) {
      if (fenceMatch) {
        const [_, indent, fenceStr] = fenceMatch;
        if (fenceStr.charAt(0) === currentFence.charAt(0) && fenceStr.length >= currentFence.length) {
          flushBuffer('code');
          inCode = false;
          currentFence = '';
          lang = '';
          continue;
        }
      }

      buffer.push(line);
      continue;
    }

    if (fenceMatch) {
      flushBuffer('text');
      inCode = true;
      currentFence = fenceMatch[2];
      lang = fenceMatch[3].trim();
      continue;
    }

    if (line.trim().match(/^#{1,6}\s/)) {
      flushBuffer('text');
      blocks.push({
        id: generateId(),
        type: 'section',
        content: line
      });
      continue;
    }

    if (line.trim().match(/^---$/) || line.trim().match(/^\*\*\*$/)) {
      flushBuffer('text');
      blocks.push({
        id: generateId(),
        type: 'divider',
        content: ''
      });
      continue;
    }

    if (line.trim() === '') {
      flushBuffer('text');
      continue;
    }

    buffer.push(line);
  }

  if (inCode) {
    flushBuffer('code');
  } else {
    flushBuffer('text');
  }

  return blocks;
};

export const downloadJson = (data: any, filename: string) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const readJsonFile = (file: File): Promise<any> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        resolve(json);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
};