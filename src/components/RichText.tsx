import { memo } from 'react';

const TOKEN_RE = /(\*\*[^*]+\*\*|`[^`]+`)/g;

export const RichText = memo(function RichText({ text }: { text: string }) {
  if (!text.includes('**') && !text.includes('`')) return <>{text}</>;
  const parts = text.split(TOKEN_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={i} className="font-bold text-slate-900 dark:text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              className="mx-0.5 rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[0.92em] font-semibold text-indigo-700 dark:bg-white/10 dark:text-indigo-300"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return part;
      })}
    </>
  );
});
