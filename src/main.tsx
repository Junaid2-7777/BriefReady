import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App.tsx';

export function mountApp(container: HTMLElement): () => void {
  const root = createRoot(container);
  flushSync(() => root.render(<StrictMode><App /></StrictMode>));
  return () => root.unmount();
}
