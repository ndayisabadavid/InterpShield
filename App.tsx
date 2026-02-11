
import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, Settings as SettingsIcon, Play, Square, Pause, 
  ShieldCheck, Terminal, AlertTriangle, Monitor, Trash2,
  Cpu, Download, Code, X, Info, Zap
} from 'lucide-react';
import { AppStatus, TranscriptUtterance, AppSettings, STTProvider, VisibilityMode } from './types';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import CaptionOverlay from './components/CaptionOverlay';
import SettingsPanel from './components/SettingsPanel';
import CalibrationWizard from './components/CalibrationWizard';
import HistoryPanel from './components/HistoryPanel';
import ExportDialog from './components/ExportDialog';

const BuildInstructionsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[11000] flex items-center justify-center p-4">
    <div className="bg-[#1F2A44] w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-white/10 animate-in zoom-in-95 duration-200">
      <div className="p-8 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-[#2FBF71]/10 rounded-2xl">
            <Cpu className="w-8 h-8 text-[#2FBF71]" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Build Desktop App</h2>
            <p className="text-slate-400 text-sm">Convert this preview into a professional production tool.</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <X className="w-6 h-6 text-slate-400" />
        </button>
      </div>
      <div className="p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-xs font-black text-[#2FBF71] uppercase tracking-widest flex items-center space-x-2">
              <Code className="w-4 h-4" />
              <span>Developer Setup</span>
            </h3>
            <div className="bg-black/40 rounded-2xl p-4 font-mono text-[11px] text-slate-300 border border-white/5 space-y-2">
              <p><span className="text-slate-500"># 1. Install dependencies</span><br/>npm install</p>
              <p><span className="text-slate-500"># 2. Run in development</span><br/>npm run dev</p>
              <p><span className="text-slate-500"># 3. Package for Windows/Mac</span><br/>npm run build<br/>npm run dist</p>
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-xs font-black text-[#2FBF71] uppercase tracking-widest flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Production Features</span>
            </h3>
            <ul className="space-y-3">
              {[
                "Hardware-level System Audio Capture",
                "OS Keychain API Key Encryption",
                "Global Keyboard Shortcuts (Ctrl+Shift+S)",
                "Always-on-Top Floating Overlay",
                "Multi-channel Audio Mixing"
              ].map((text, i) => (
                <li key={i} className="flex items-center space-x-3 text-xs text-slate-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#2FBF71]" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="p-8 bg-black/20 flex justify-end">
        <button onClick={onClose} className="px-8 py-3 bg-[#2FBF71] hover:bg-[#28A762] text-white rounded-xl font-bold transition-all shadow-xl shadow-[#2FBF71]/10">
          GOT IT
        </button>
      </div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'captions' | 'settings' | 'history'>('captions');
  const [status, setStatus] = useState<AppStatus>(AppStatus.STOPPED);
  const [transcripts, setTranscripts] = useState<TranscriptUtterance[]>([]);
  const [showExport, setShowExport] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);
  const [debugLog, setDebugLog] = useState<string[]>([]);
  const [showDebug, setShowDebug] = useState(false);
  const [showBuildModal, setShowBuildModal] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  
  const [settings, setSettings] = useState<AppSettings>({
    onboarded: false,
    provider: STTProvider.SPEECHMATICS,
    language: 'en-US',
    captureSystemAudio: true,
    captureMicrophone: false,
    visibilityMode: VisibilityMode.VISIBLE,
    alwaysOnTop: true,
    fontSize: 'large',
    stressMode: false
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mockIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const init = async () => {
      if (window.interpShield) {
        setIsDesktop(true);
        const saved = await window.interpShield.getSettings();
        if (saved) {
          setSettings(saved);
          setOnboardingComplete(saved.onboarded);
        } else {
          setOnboardingComplete(false);
        }

        window.interpShield.onTranscriptUpdate((u) => {
          setTranscripts(prev => {
            const index = prev.findIndex(item => item.id === u.id);
            if (index !== -1) {
              const next = [...prev];
              next[index] = u;
              return next;
            }
            return [...prev, u];
          });
          if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          }
        });

        window.interpShield.onStatusChange(setStatus);
        window.interpShield.onDebugMessage(msg => setDebugLog(prev => [msg, ...prev].slice(0, 50)));
      } else {
        setIsDesktop(false);
        setOnboardingComplete(false);
        setDebugLog(prev => ["Web Preview Mode. System audio disabled. Using Mocks for demo.", ...prev]);
        setSettings(s => ({ ...s, captureSystemAudio: false }));
      }
    };
    init();
  }, []);

  const stopAudioCapture = () => {
    processorRef.current?.disconnect();
    audioContextRef.current?.close();
    audioContextRef.current = null;
    if (mockIntervalRef.current) {
      window.clearInterval(mockIntervalRef.current);
      mockIntervalRef.current = null;
    }
  };

  const startAudioCapture = async () => {
    if (!window.interpShield) {
      setStatus(AppStatus.LISTENING);
      const mockPhrases = [
        "Starting mock interpretation stream...",
        "Web preview detected. System audio requires the Electron build.",
        "Transcribing simulated audio signal...",
        "InterpShield uses hardware-level loopback in desktop mode.",
        "Privacy remains active: no data is sent to cloud unless authenticated.",
        "Stress mode can be toggled in settings for high-legibility captions."
      ];
      let i = 0;
      mockIntervalRef.current = window.setInterval(() => {
        const u: TranscriptUtterance = {
          id: `web-mock-${Date.now()}`,
          timestamp: Date.now(),
          speaker: 'Web Preview',
          text: mockPhrases[i % mockPhrases.length],
          isFinal: true
        };
        setTranscripts(prev => [...prev, u]);
        i++;
      }, 4000);
      return;
    }

    try {
      const streams: MediaStream[] = [];
      if (settings.captureMicrophone) {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streams.push(micStream);
      }
      if (settings.captureSystemAudio) {
        const sourceId = await window.interpShield.onSystemAudioRequest();
        if (sourceId) {
          const sysStream = await navigator.mediaDevices.getUserMedia({
            audio: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: sourceId } } as any,
            video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: sourceId } } as any
          });
          streams.push(sysStream);
        }
      }

      if (streams.length === 0) return;

      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      const merger = audioContextRef.current.createChannelMerger(streams.length);
      streams.forEach((s, i) => {
        const source = audioContextRef.current!.createMediaStreamSource(s);
        source.connect(merger, 0, i);
      });

      processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      merger.connect(processorRef.current);
      processorRef.current.connect(audioContextRef.current.destination);

      processorRef.current.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const int16Buffer = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          int16Buffer[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
        }
        window.interpShield.sendAudioChunk(new Uint8Array(int16Buffer.buffer));
      };
    } catch (e) {
      console.error('Capture failed:', e);
      setDebugLog(prev => [`Capture Error: ${e}`, ...prev]);
    }
  };

  const handleStart = () => {
    setTranscripts([]);
    startAudioCapture();
    window.interpShield?.startSession();
  };

  const handleStop = async () => {
    stopAudioCapture();
    window.interpShield?.stopSession();
    if (!isDesktop) setStatus(AppStatus.STOPPED);
    
    if (transcripts.length > 0) {
      await window.interpShield?.saveSessionRecord({
        id: `sess-${Date.now()}`,
        startTime: Date.now() - 3600000,
        duration: 3600000,
        transcriptCount: transcripts.length,
        provider: settings.provider,
        language: settings.language
      });
      setShowExport(true);
    }
  };

  if (onboardingComplete === false) {
    return (
      <CalibrationWizard 
        onComplete={() => {
          setOnboardingComplete(true);
          const updated = { ...settings, onboarded: true };
          setSettings(updated);
          window.interpShield?.saveSettings(updated);
        }} 
        settings={settings} 
        onUpdateSettings={setSettings} 
      />
    );
  }

  return (
    <div className="flex h-screen bg-[#0F1115] text-slate-200 overflow-hidden select-none">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        status={status} 
        isDesktop={isDesktop} 
        onBuildClick={() => setShowBuildModal(true)} 
      />

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <Header status={status} />

        {!isDesktop && (
          <div className="bg-[#2FBF71] text-black px-6 py-3 flex items-center justify-between shadow-lg z-20">
            <div className="flex items-center space-x-3 text-[11px] font-black uppercase tracking-widest">
              <Zap className="w-4 h-4" />
              <span>Web Preview Mode: Hardware Capture Disabled</span>
            </div>
            <button 
              onClick={() => setShowBuildModal(true)}
              className="flex items-center space-x-2 bg-black text-white px-4 py-1.5 rounded-lg text-xs font-black uppercase hover:scale-105 active:scale-95 transition-all shadow-xl"
            >
              <Cpu className="w-4 h-4" />
              <span>Build Desktop App</span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-hidden p-6">
          {activeTab === 'captions' && (
            <div className="h-full flex flex-col space-y-4">
              <div ref={scrollRef} className="flex-1 bg-black/40 rounded-3xl p-8 overflow-y-auto border border-white/5 shadow-inner transition-all duration-500">
                {transcripts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-8 text-center animate-in fade-in duration-700">
                    <div className="w-24 h-24 bg-[#1F2A44]/50 rounded-full flex items-center justify-center border border-white/10 mb-2">
                      <Mic className="w-12 h-12 text-[#2FBF71] opacity-50" />
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-2xl font-black text-slate-100 uppercase tracking-tighter">
                        {isDesktop ? "Ready for Interpretation" : "Web Preview Mode"}
                      </h3>
                      <p className="max-w-sm text-sm leading-relaxed text-slate-400">
                        {isDesktop 
                          ? "Start the session to begin live transcription. All data remains encrypted and volatile."
                          : "This version is a functional UI prototype. Real hardware audio capture requires the Desktop client."}
                      </p>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <button 
                        onClick={handleStart} 
                        className="px-12 py-5 bg-[#2FBF71] hover:bg-[#28A762] text-white rounded-2xl font-black transition-all shadow-2xl shadow-[#2FBF71]/20 flex items-center space-x-3 active:scale-95 hover:scale-105"
                      >
                        <Play className="w-6 h-6 fill-current" />
                        <span className="text-lg uppercase tracking-tight">{isDesktop ? "START SESSION" : "PREVIEW UI"}</span>
                      </button>

                      {!isDesktop && (
                        <button 
                          onClick={() => setShowBuildModal(true)} 
                          className="px-12 py-5 bg-[#1F2A44] hover:bg-[#2A3B5F] text-white rounded-2xl font-black transition-all border border-white/10 flex items-center space-x-3 active:scale-95 hover:scale-105"
                        >
                          <Cpu className="w-6 h-6" />
                          <span className="text-lg uppercase tracking-tight">BUILD DESKTOP APP</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8 max-w-4xl mx-auto pb-10">
                    {transcripts.map((u) => (
                      <div key={u.id} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <p className={`${settings.stressMode ? 'text-5xl font-black uppercase' : 'text-2xl font-medium'} leading-relaxed ${u.isFinal ? 'text-white' : 'text-[#2FBF71] opacity-60'}`}>
                          {u.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-6 py-5 bg-[#1F2A44]/30 rounded-2xl border border-white/10 backdrop-blur-md">
                <div className="flex items-center space-x-8">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${status === AppStatus.LISTENING ? 'bg-[#2FBF71] animate-pulse shadow-[0_0_10px_#2FBF71]' : 'bg-slate-600'}`} />
                    <span className="text-xs font-black tracking-widest text-slate-400 uppercase">{status}</span>
                  </div>
                  <div className="h-6 w-px bg-white/10 hidden md:block" />
                  <div className="hidden md:flex items-center space-x-3 text-slate-500">
                    <ShieldCheck className="w-4 h-4 text-[#2FBF71]" />
                    <span className="text-[10px] font-black uppercase tracking-widest">{settings.provider} ENGINE</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                   {status !== AppStatus.STOPPED ? (
                     <>
                        <button onClick={() => isDesktop ? window.interpShield?.pauseSession() : setStatus(s => s === AppStatus.PAUSED ? AppStatus.LISTENING : AppStatus.PAUSED)} className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold transition-all">
                          {status === AppStatus.PAUSED ? 'RESUME' : 'PAUSE'}
                        </button>
                        <button onClick={handleStop} className="px-6 py-2.5 bg-red-600/80 hover:bg-red-600 rounded-xl text-xs font-bold transition-all shadow-lg shadow-red-900/30">
                          STOP
                        </button>
                     </>
                   ) : (
                     <div className="flex items-center space-x-2">
                       <button onClick={() => setShowDebug(!showDebug)} className={`p-2.5 rounded-xl transition-all ${showDebug ? 'bg-[#2FBF71]/20 text-[#2FBF71]' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
                         <Terminal className="w-5 h-5" />
                       </button>
                       <button onClick={() => setTranscripts([])} className="p-2.5 text-slate-500 hover:text-red-500 transition-all hover:bg-red-500/10 rounded-xl">
                         <Trash2 className="w-5 h-5" />
                       </button>
                     </div>
                   )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && <SettingsPanel isDesktop={isDesktop} settings={settings} onSave={(s) => { setSettings(s); window.interpShield?.saveSettings(s); }} />}
          {activeTab === 'history' && <HistoryPanel isDesktop={isDesktop} />}
        </div>

        {showDebug && (
          <div className="absolute bottom-24 left-6 right-6 h-56 bg-[#0F1115]/95 rounded-2xl border border-[#2FBF71]/30 p-6 font-mono text-[10px] overflow-y-auto z-50 shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2">
              <span className="text-[#2FBF71] font-black tracking-widest">DIAGNOSTIC CONSOLE</span>
              <button onClick={() => setShowDebug(false)} className="text-slate-500 hover:text-white text-[9px] font-bold">ESC TO CLOSE</button>
            </div>
            <div className="space-y-1.5">
              {debugLog.map((log, i) => <div key={i} className="text-slate-400 border-l border-[#2FBF71]/20 pl-4">{log}</div>)}
            </div>
          </div>
        )}
      </main>

      {status === AppStatus.LISTENING && settings.visibilityMode !== VisibilityMode.HIDDEN && (
        <CaptionOverlay transcripts={transcripts} settings={settings} />
      )}

      {showExport && (
        <ExportDialog 
          onClose={() => setShowExport(false)} 
          onExport={async (f) => { 
            if (isDesktop) {
              await window.interpShield?.exportTranscript(f, transcripts);
            } else {
              alert("Exporting requires the desktop app. In web preview, use Copy/Paste for now.");
            }
            setShowExport(false); 
          }} 
        />
      )}

      {showBuildModal && <BuildInstructionsModal onClose={() => setShowBuildModal(false)} />}
    </div>
  );
};

export default App;
