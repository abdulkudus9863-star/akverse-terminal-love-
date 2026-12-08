import { useEffect, useMemo, useState } from 'react';
import {
  SandpackProvider,
  SandpackFileExplorer,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackConsole,
  useSandpack,
} from '@codesandbox/sandpack-react';
import { initialCodeFiles } from './codeStudioFiles';
import { Code2, Copy, Download, FilePlus2, FolderTree, MonitorPlay, RotateCcw, TerminalSquare, Trash2 } from 'lucide-react';

const STORAGE_KEY = 'akverse-terminal-love-code-workspace-v1';
type WorkspaceFile = { code: string; [key: string]: unknown };

function loadWorkspace(): Record<string, WorkspaceFile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialCodeFiles;
    const parsed = JSON.parse(raw) as Record<string, WorkspaceFile>;
    return parsed && typeof parsed === 'object' && Object.keys(parsed).length
      ? parsed
      : initialCodeFiles;
  } catch {
    return initialCodeFiles;
  }
}

function StudioWorkspace() {
  const { sandpack, updateFile, openFile, deleteFile, dispatch } = useSandpack();
  const [panel, setPanel] = useState<'preview' | 'console'>('preview');
  const [mobileView, setMobileView] = useState<'editor' | 'preview' | 'console'>('editor');
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [message, setMessage] = useState('Changes save automatically in this browser.');
  const activeFile = sandpack.activeFile;
  const activeCode = sandpack.files[activeFile]?.code ?? '';
  const filePaths = useMemo(() => Object.keys(sandpack.files).filter((path) => !path.includes('/node_modules/')).sort(), [sandpack.files]);

  useEffect(() => {
    try {
      const serializable = Object.fromEntries(
        Object.entries(sandpack.files).map(([path, file]) => [path, { code: file.code ?? '' }])
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      setMessage('All changes saved locally.');
    } catch {
      setMessage('Browser storage is full. Export a workspace backup.');
    }
  }, [sandpack.files]);

  async function copyCurrentFile() {
    try {
      await navigator.clipboard.writeText(activeCode);
      setMessage('Copied ' + activeFile + ' to clipboard.');
    } catch {
      setMessage('Clipboard access was blocked by this browser.');
    }
  }

  function addFile() {
    const raw = window.prompt('New file path (example: /src/components/Heart.tsx)');
    if (!raw) return;
    const path = raw.startsWith('/') ? raw : '/' + raw;
    if (!/\.[a-z0-9]+$/i.test(path)) {
      setMessage('Add a file extension such as .tsx, .ts, .css, or .json.');
      return;
    }
    if (sandpack.files[path]) {
      setMessage('That file already exists.');
      openFile(path);
      return;
    }
    const extension = path.split('.').pop()?.toLowerCase();
    const starter = extension === 'tsx' || extension === 'jsx'
      ? 'export default function NewComponent() {\\n  return <div>New component</div>;\\n}\\n'
      : extension === 'json' ? '{\\n  \\n}\\n' : '// Start writing here\\n';
    updateFile(path, starter);
    openFile(path);
    setMessage('Created ' + path + '.');
    setMobileView('editor');
  }

  function removeCurrentFile() {
    if (['/src/App.tsx', '/src/index.tsx', '/src/index.css', '/package.json'].includes(activeFile)) {
      setMessage('This core file is protected so the workspace can keep running.');
      return;
    }
    if (!window.confirm('Delete ' + activeFile + '? This cannot be undone.')) return;
    deleteFile(activeFile);
    setMessage('Deleted ' + activeFile + '.');
  }

  function exportWorkspace() {
    try {
      const payload = Object.fromEntries(
        Object.entries(sandpack.files).map(([path, file]) => [path, file.code ?? ''])
      );
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'akverse-terminal-love-workspace.json';
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage('Workspace backup downloaded.');
    } catch {
      setMessage('Could not export this workspace.');
    }
  }

  function restoreStarter() {
    if (!window.confirm('Restore the original starter workspace? Your local code edits will be replaced.')) return;
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  }

  return (
    <div className="code-studio-inner">
      <div className="code-studio-toolbar">
        <div className="code-studio-project">
          <span className="code-studio-project-icon"><Code2 size={16} /></span>
          <div><strong>terminal-love</strong><small>WORKSPACE · REACT + TYPESCRIPT</small></div>
        </div>
        <div className="code-studio-actions">
          <button type="button" onClick={copyCurrentFile}><Copy size={14} /> <span>Copy file</span></button>
          <button type="button" onClick={exportWorkspace}><Download size={14} /> <span>Export</span></button>
          <button type="button" onClick={restoreStarter}><RotateCcw size={14} /> <span>Reset</span></button>
        </div>
      </div>

      <div className="code-studio-mobile-tabs">
        <button className={mobileView === 'editor' ? 'active' : ''} onClick={() => setMobileView('editor')}><Code2 size={14}/> Code</button>
        <button className={mobileView === 'preview' ? 'active' : ''} onClick={() => { setMobileView('preview'); setPanel('preview'); }}><MonitorPlay size={14}/> Preview</button>
        <button className={mobileView === 'console' ? 'active' : ''} onClick={() => { setMobileView('console'); setPanel('console'); }}><TerminalSquare size={14}/> Console</button>
      </div>

      <div className={'code-studio-workspace view-' + mobileView}>
        <aside className={'code-studio-explorer ' + (explorerOpen ? '' : 'is-hidden')}>
          <div className="code-studio-panel-heading">
            <span><FolderTree size={13}/> EXPLORER</span>
            <button type="button" title="Add file" aria-label="Add file" onClick={addFile}><FilePlus2 size={14}/></button>
          </div>
          <SandpackFileExplorer />
          <div className="code-studio-explorer-footer">
            <span>{filePaths.length} files</span>
            <button type="button" onClick={removeCurrentFile} title="Delete current file"><Trash2 size={13}/></button>
          </div>
        </aside>

        <section className="code-studio-editor-panel">
          <div className="code-studio-panel-heading">
            <button type="button" className="explorer-toggle" onClick={() => setExplorerOpen((value) => !value)}><FolderTree size={13}/></button>
            <span className="active-file-label">{activeFile}</span>
            <span className="editor-state"><i/> EDITABLE</span>
          </div>
          <SandpackCodeEditor showTabs showLineNumbers showInlineErrors wrapContent={false} />
          <div className="code-studio-editor-footer"><span>UTF-8</span><span>TypeScript / CSS</span><span>Autosave ON</span></div>
        </section>

        <section className="code-studio-preview-panel">
          <div className="code-studio-panel-heading preview-heading">
            <div className="preview-panel-tabs">
              <button className={panel === 'preview' ? 'selected' : ''} onClick={() => { setPanel('preview'); setMobileView('preview'); }}><MonitorPlay size={13}/> PREVIEW</button>
              <button className={panel === 'console' ? 'selected' : ''} onClick={() => { setPanel('console'); setMobileView('console'); }}><TerminalSquare size={13}/> CONSOLE</button>
            </div>
            <button type="button" className="run-preview" onClick={() => dispatch({ type: 'refresh' })}><span>▶</span> RUN APP</button>
          </div>
          <div className="code-studio-preview-content">
            {panel === 'preview'
              ? <SandpackPreview showNavigator={false} showOpenInCodeSandbox={false} showRefreshButton={false} showOpenNewtab />
              : <SandpackConsole />}
          </div>
        </section>
      </div>
      <div className="code-studio-status"><span><i/> SANDBOX READY</span><span>{message}</span><span>{activeFile}</span></div>
      <p className="code-studio-note">Edits are saved in this browser and run in an isolated preview. Export a backup before clearing browser data. These edits do not publish to GitHub or change the live website automatically.</p>
    </div>
  );
}

export default function CodeStudio() {
  const [files] = useState(loadWorkspace);
  return (
    <section className="code-studio-section" id="code-studio">
      <div className="code-studio-intro">
        <div><span className="studio-kicker">BUILT FOR CREATORS WHO CODE</span><h2>Code Studio<span>.</span></h2><p>Edit the project, run a live preview, and inspect output without leaving the workspace.</p></div>
        <span className="code-studio-version">IDE / 01</span>
      </div>
      <SandpackProvider
        template="react-ts"
        files={files}
        theme="dark"
        customSetup={{ dependencies: { 'lucide-react': '^0.468.0', tailwindcss: '^3.4.17', postcss: '^8.5.1', autoprefixer: '^10.4.20' } }}
        options={{ activeFile: '/src/App.tsx', visibleFiles: ['/src/App.tsx', '/src/index.css', '/src/index.tsx', '/package.json'], autorun: true, recompileMode: 'delayed', recompileDelay: 700 }}
      >
        <StudioWorkspace />
      </SandpackProvider>
    </section>
  );
}
