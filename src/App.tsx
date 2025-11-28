import { useState, useCallback, useEffect, useRef } from 'react';
import { useGit } from './useGit';
import { Terminal } from './components/Terminal';
import { GitGraph } from './components/GitGraph';
import { LiquidBackground } from './components/LiquidBackground';
import { useAuth } from './contexts/AuthContext';
import { AuthPage } from './components/Auth/AuthPage';
import { UserMenu } from './components/Auth/UserMenu';
import './App.css';

function MainApp() {
  const git = useGit();
  const [terminalHeight, setTerminalHeight] = useState(320);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastHeightRef = useRef(320);

  // Window Control Handlers
  const handleClose = () => {
    setIsTerminalOpen(false);
  };

  const handleMinimize = () => {
    lastHeightRef.current = terminalHeight;
    setTerminalHeight(32); // Approximate height of header
  };

  const handleMaximize = () => {
    if (containerRef.current) {
      setTerminalHeight(containerRef.current.clientHeight - 40);
    } else {
      setTerminalHeight(window.innerHeight - 40);
    }
  };

  const handleRestore = () => {
    setIsTerminalOpen(true);
    setTerminalHeight(lastHeightRef.current || 320);
  };

  // Resizing Logic
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    
    const containerHeight = containerRef.current.clientHeight;
    const newHeight = containerHeight - e.clientY;
    const constrainedHeight = Math.max(32, Math.min(containerHeight - 100, newHeight));
    
    setTerminalHeight(constrainedHeight);
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <>
      <LiquidBackground />
      <div className="app-container" ref={containerRef}>
        {/* Top Pane: Git Graph */}
        <div 
          className="glass-pane graph-pane" 
          style={{ height: isTerminalOpen ? `calc(100% - ${terminalHeight}px)` : '100%' }}
        >
          <div className="pane-header">
            <span className="pane-title">Git Graph</span>
            <div className="pane-header-actions">
              <UserMenu />
            </div>
          </div>
          <GitGraph git={git} />
        </div>
        
        {isTerminalOpen && (
          <>
            <div 
              className={`resizer ${isDragging ? 'dragging' : ''}`} 
              onMouseDown={handleMouseDown}
            />
            
            {/* Bottom Pane: Terminal */}
            {/* We pass the callbacks to Terminal which has the window controls */}
            <div className="terminal-pane" style={{ height: terminalHeight }}>
              <Terminal 
                git={git} 
                onClose={handleClose}
                onMinimize={handleMinimize}
                onMaximize={handleMaximize}
              />
            </div>
          </>
        )}

        {!isTerminalOpen && (
          <button className="restore-btn" onClick={handleRestore} title="Open Terminal">
            Terminal
          </button>
        )}
      </div>
    </>
  );
}

function LoadingScreen() {
  return (
    <>
      <LiquidBackground />
      <div className="loading-screen">
        <div className="loading-content">
          <div className="loading-spinner-large" />
          <p>Loading...</p>
        </div>
      </div>
    </>
  );
}

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return <MainApp />;
}

export default App;
