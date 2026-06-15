import { useState, useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import './index.css';

function App() {
  const [isServerRunning, setIsServerRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Esperando inicio de servidor");
  const [isConnected, setIsConnected] = useState(false);
  const [isEmbedded, setIsEmbedded] = useState(false);
  
  const videoContainerRef = useRef<HTMLElement>(null);

  // Polling for UxPlay window
  useEffect(() => {
    if (!isServerRunning) return;

    const interval = setInterval(async () => {
      try {
        const windowFound: boolean = await invoke('check_window_status');
        if (windowFound && !isConnected) {
          setIsConnected(true);
          setStatusMessage("¡iPhone conectado y transmitiendo!");
        } else if (!windowFound && isConnected) {
          setIsConnected(false);
          setIsEmbedded(false);
          setStatusMessage("Servidor AirPlay iniciado. Busca 'AirStream-iOS' en tu iPhone.");
        }
      } catch {
        // ignore
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isServerRunning, isConnected]);

  // Try to embed when connected
  useEffect(() => {
    if (isConnected && !isEmbedded && videoContainerRef.current) {
      const tryEmbed = async () => {
        await new Promise(r => setTimeout(r, 1500));
        if (videoContainerRef.current) {
          const rect = videoContainerRef.current.getBoundingClientRect();
          try {
            await invoke('embed_window', {
              x: Math.round(rect.left),
              y: Math.round(rect.top),
              width: Math.round(rect.width),
              height: Math.round(rect.height)
            });
            setIsEmbedded(true);
          } catch (e) {
            console.error("Error embedding window:", e);
          }
        }
      };
      tryEmbed();
    }
  }, [isConnected, isEmbedded]);

  const handleConnectToggle = async () => {
    try {
      if (isServerRunning) {
        await invoke('stop_connection');
        setIsServerRunning(false);
        setIsConnected(false);
        setIsEmbedded(false);
        setStatusMessage("Servidor detenido");
      } else {
        const msg: string = await invoke('start_connection');
        setIsServerRunning(true);
        setStatusMessage(msg);
      }
    } catch (e: any) {
      console.error(e);
      setStatusMessage("Error: " + e);
      setIsServerRunning(false);
    }
  };

  return (
    <div className="app-container">
      {/* Main Video Area */}
      <main 
        className="video-container" 
        ref={videoContainerRef}
      >
        {isServerRunning ? (
          isConnected ? (
            <div className="video-placeholder" style={{ borderColor: '#00ff88', boxShadow: '0 0 30px rgba(0, 255, 136, 0.2)' }}>
              <div className="pulse-ring" style={{ animation: 'none' }}>
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#00ff88" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h2 style={{ color: '#00ff88' }}>¡Transmitiendo a 120 FPS y 1080p!</h2>
              {isEmbedded && (
                <>
                  <p style={{ color: '#00ff88', fontSize: '12px', marginTop: '10px' }}>✓ Ventana incrustada en calidad HEVC</p>
                </>
              )}
            </div>
          ) : (
            <div className="video-placeholder">
              <div className="pulse-ring">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--primary-color)" strokeWidth="2">
                  <path d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <h2>Servidor AirPlay Activo</h2>
              <p>1. Conecta tu iPhone a esta PC</p>
              <p>2. Abre el Centro de Control del iPhone</p>
              <p>3. Toca "Duplicar Pantalla" y elige "AirStream-iOS"</p>
              <p style={{ marginTop: '16px', color: '#00ff88', fontWeight: 'bold' }}>¡Optimizado para Alto Rendimiento (120 FPS)!</p>
            </div>
          )
        ) : (
          <div className="video-placeholder">
            <div style={{ opacity: 0.5 }}>
              <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                <path d="M12 18v.01" />
              </svg>
            </div>
            <h2>Servidor Apagado</h2>
            <p>Inicia el servidor desde el panel de control</p>
          </div>
        )}
      </main>

      {/* Control Panel Sidebar */}
      <aside className="sidebar">
        <div>
          <h2 className="text-gradient">AirStream-iOS</h2>
          <p className="stat-label" style={{ marginTop: '8px' }}>Duplicador de Pantalla</p>
        </div>

        <button 
          className={`btn ${isServerRunning ? 'btn-danger' : 'btn-primary'}`}
          onClick={handleConnectToggle}
        >
          {isServerRunning ? 'Detener Servidor' : 'Iniciar Servidor'}
        </button>

        <div className="glass-panel p-4" style={{ padding: '16px' }}>
          <h3 style={{ fontSize: '14px', marginBottom: '8px' }}>Estado del Sistema</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '10px', height: '10px', borderRadius: '50%',
              background: isConnected ? '#00ff88' : isServerRunning ? '#ffaa00' : '#ff4444',
              boxShadow: isConnected ? '0 0 8px #00ff88' : 'none'
            }} />
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
              {statusMessage}
            </p>
          </div>
        </div>

        <div className="setting-group glass-panel" style={{ padding: '16px' }}>
          <h3 style={{ fontSize: '14px', marginBottom: '8px' }}>Ajustes de Calidad</h3>
          <ul style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <li><strong style={{ color: '#00ff88' }}>120 FPS</strong> activos.</li>
            <li><strong style={{ color: '#00ff88' }}>1080p Nativo</strong> sin escalado.</li>
            <li><strong style={{ color: '#00ff88' }}>H.265 (HEVC)</strong> habilitado para menor latencia.</li>
            <li>Si Windows Firewall te pide permisos de red, acéptalos.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

export default App;
