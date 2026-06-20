import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Search, Sparkles, BrainCircuit, Activity, Zap, Database, Layers, Info, LayoutGrid, Terminal as TerminalIcon, ShieldAlert } from 'lucide-react';
import { GeminiResearchService } from './services/geminiService';
import { ResearchStep, ResearchResult, ResearchPhase, LogEntry, ResearchDepth } from './types';
import { ResearchProgress } from './components/ResearchProgress';
import { ReportViewer } from './components/ReportViewer';
import { Background } from './components/Background';
import { Terminal } from './components/Terminal';
import { Updates } from './components/Updates';
import { About } from './components/About';

type ViewState = 'research' | 'updates' | 'about';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('research');
  const [topic, setTopic] = useState('');
  const [depth, setDepth] = useState<ResearchDepth>('standard');
  const [phase, setPhase] = useState<ResearchPhase>(ResearchPhase.IDLE);
  const [steps, setSteps] = useState<ResearchStep[]>([]);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const researchService = useRef<GeminiResearchService | null>(null);

  useEffect(() => {
    try {
      researchService.current = new GeminiResearchService();
    } catch (e: any) {
      console.error("Failed to initialize AI Service", e);
      setError(e.message || "Initialization Error");
    }
  }, []);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      message,
      type
    }]);
  }, []);

  const handleResearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) return;

    setPhase(ResearchPhase.ANALYZING);
    setError(null);
    setResult(null);
    setLogs([]);
    
    addLog(`INIT: Research protocol for "${topic}"`, 'info');
    addLog(`CONFIG: Depth level set to ${depth.toUpperCase()}`, 'info');

    if (depth === 'lite' || depth === 'standard') {
      try {
        if (!researchService.current) {
          researchService.current = new GeminiResearchService();
        }
        const answer = await researchService.current.quickAnswer(topic);
        setResult({
          report: answer,
          sources: [],
          timestamp: Date.now()
        });
        setPhase(ResearchPhase.COMPLETED);
      } catch (err: any) {
        console.error(err);
        const errorMsg = err.message || 'Mission failure: Unidentified system error.';
        setError(errorMsg);
        setPhase(ResearchPhase.ERROR);
      }
      return;
    }

    const initialSteps: ResearchStep[] = [
      { id: '1', label: 'Semantic Analysis & Decomposition', status: 'loading' },
      { id: '2', label: 'Web Reconnaissance & Data Harvesting', status: 'pending' },
      { id: '3', label: 'Reasoning Synthesis & Composition', status: 'pending' },
    ];
    setSteps(initialSteps);

    try {
      if (!researchService.current) {
        researchService.current = new GeminiResearchService();
      }

      // Phase 1: Planning
      addLog('Planning phase initiated. Mapping knowledge domains...', 'info');
      await new Promise(res => setTimeout(res, 2000));
      const subQuestions = await researchService.current.planResearch(topic, depth);
      addLog(`Knowledge map complete. Identified ${subQuestions.length} core search vectors.`, 'success');
      setSteps(prev => prev.map(s => s.id === '1' ? { ...s, status: 'completed', details: `Decomposed into ${subQuestions.length} strategic vectors` } : s));
      
      // Phase 2: Searching
      setPhase(ResearchPhase.SEARCHING);
      setSteps(prev => prev.map(s => s.id === '2' ? { ...s, status: 'loading' } : s));
      addLog('Launching parallel reconnaissance modules...', 'warning');
      await new Promise(res => setTimeout(res, 4000));

      const searchPromises = subQuestions.map(async (q, i) => {
        addLog(`[NODE-${i + 1}] Investigating: ${q.substring(0, 40)}...`, 'info');
        try {
          const res = await researchService.current!.searchQuestion(q);
          addLog(`[NODE-${i + 1}] Verified data found. Captured ${res.sources.length} citations.`, 'success');
          return res;
        } catch (err) {
          addLog(`[NODE-${i + 1}] Connection timeout or restricted node. Skipping...`, 'warning');
          return { text: '', sources: [] };
        }
      });

      const searchResults = await Promise.all(searchPromises);
      const allFindings = searchResults.map(r => r.text).filter(Boolean);
      const allSources = searchResults.flatMap(r => r.sources).filter((v, i, a) => a.findIndex(t => t.uri === v.uri) === i);

      if (allFindings.length === 0) {
        throw new Error("Zero-signal detected. All research nodes failed to return data.");
      }

      addLog(`Reconnaissance complete. Aggregated ${allSources.length} unique verified sources.`, 'success');
      setSteps(prev => prev.map(s => s.id === '2' ? { ...s, status: 'completed', details: `Indexed ${allSources.length} high-fidelity sources` } : s));

      // Phase 3: Synthesis
      setPhase(ResearchPhase.SYNTHESIZING);
      setSteps(prev => prev.map(s => s.id === '3' ? { ...s, status: 'loading', details: 'Compiling neural synthesis...' } : s));
      addLog(`Engaging deep reasoning core (FLYAI 2 Pro). Thinking budget: ${depth === 'deep' ? '32k' : '12k'} tokens.`, 'warning');
      await new Promise(res => setTimeout(res, 4000));

      const finalReport = await researchService.current.synthesizeReport(topic, allFindings, depth);
      
      addLog('Synthesis protocol successful. Final report compiled.', 'success');
      setSteps(prev => prev.map(s => s.id === '3' ? { ...s, status: 'completed', details: 'Report generation finalized' } : s));
      
      setResult({
        report: finalReport,
        sources: allSources,
        timestamp: Date.now()
      });
      setPhase(ResearchPhase.COMPLETED);

    } catch (err: any) {
      console.error(err);
      const errorMsg = err.message || 'Mission failure: Unidentified system error.';
      setError(errorMsg);
      addLog(`CRITICAL ERROR: ${errorMsg}`, 'error');
      setPhase(ResearchPhase.ERROR);
      setSteps(prev => prev.map(s => s.status === 'loading' ? { ...s, status: 'error', details: errorMsg } : s));
    }
  };

  const reset = () => {
    setTopic('');
    setPhase(ResearchPhase.IDLE);
    setSteps([]);
    setResult(null);
    setError(null);
    setLogs([]);
    setCurrentView('research');
  };

  return (
    <div className="min-h-screen text-zinc-100 selection:bg-blue-500/30 relative flex flex-col font-sans overflow-x-hidden">
      <Background />

      {/* Modern Navigation */}
      <nav className="border-b border-white/5 bg-[#030712]/60 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 group cursor-pointer" onClick={reset}>
              <div className="relative">
                <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                <div className="relative w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center border border-white/10 shadow-2xl">
                  <BrainCircuit className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="flex flex-col">
                <h1 className="text-xl font-black tracking-tighter text-white group-hover:text-blue-400 transition-colors">
                  FLYAI
                </h1>
                <span className="text-[9px] text-zinc-500 font-mono tracking-[0.2em] uppercase leading-none">Autonomous Intelligence Agent</span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 ml-4">
               {(['research', 'updates', 'about'] as ViewState[]).map(v => (
                 <button
                    key={v}
                    onClick={() => setCurrentView(v)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${currentView === v ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]' : 'text-zinc-500 hover:text-zinc-300'}`}
                 >
                   {v.charAt(0).toUpperCase() + v.slice(1)}
                 </button>
               ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-zinc-400 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
               <span className={`w-1.5 h-1.5 rounded-full ${phase === ResearchPhase.IDLE || phase === ResearchPhase.COMPLETED ? 'bg-emerald-500' : 'bg-blue-400 animate-pulse'}`}></span>
               {phase !== ResearchPhase.IDLE && phase !== ResearchPhase.COMPLETED ? 'SYSTEM_BUSY' : 'CORE_READY'}
             </div>
             
             <div className="md:hidden flex gap-2">
                <button onClick={() => setCurrentView('research')} className={`p-2 rounded-lg transition-colors ${currentView === 'research' ? 'bg-blue-600/20 text-blue-400' : 'text-zinc-500'}`}><LayoutGrid className="w-5 h-5"/></button>
                <button onClick={() => setCurrentView('about')} className={`p-2 rounded-lg transition-colors ${currentView === 'about' ? 'bg-blue-600/20 text-blue-400' : 'text-zinc-500'}`}><Info className="w-5 h-5"/></button>
             </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full relative z-10 flex flex-col">
        {currentView === 'research' && (
          <div className="flex-1 flex flex-col">
            {phase === ResearchPhase.IDLE || phase === ResearchPhase.ERROR ? (
              <div className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full space-y-12 py-12 animate-in fade-in duration-1000">
                <div className="text-center space-y-8">
                  <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-[0.2em] mb-2 shadow-inner">
                    <Sparkles className="w-3.5 h-3.5" />
                    Deep Reconnaissance Engine v3.5
                  </div>
                  <h2 className="text-6xl md:text-8xl font-black tracking-tighter text-white">
                    Uncover the <span className="text-blue-500 italic drop-shadow-[0_0_15px_rgba(59,130,246,0.3)]">Signal.</span>
                  </h2>
                  <p className="text-zinc-400 text-lg md:text-2xl max-w-2xl mx-auto leading-relaxed font-light">
                    Deploy high-order autonomous agents to synthesize disparate web data into verified intelligence.
                  </p>
                </div>

                <div className="w-full space-y-6 relative z-20">
                  <div className="flex justify-center">
                    <div className="inline-flex bg-zinc-900/60 p-1.5 rounded-2xl border border-white/10 backdrop-blur-xl shadow-2xl">
                      {(['lite', 'standard', 'deep'] as const).map((d) => (
                        <button
                          key={d}
                          onClick={() => setDepth(d)}
                          className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
                            depth === d 
                            ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(59,130,246,0.3)] scale-105' 
                            : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                          }`}
                        >
                          {d === 'lite' && <Zap className="w-3.5 h-3.5" />}
                          {d === 'standard' && <Layers className="w-3.5 h-3.5" />}
                          {d === 'deep' && <Database className="w-3.5 h-3.5" />}
                          {d.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleResearch} className="w-full relative group">
                    <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 rounded-[2rem] blur-2xl opacity-10 group-hover:opacity-30 transition duration-700"></div>
                    <div className="relative bg-[#0b0f19]/80 border border-white/10 rounded-2xl p-2.5 flex items-center shadow-2xl transition-all duration-500 group-focus-within:border-blue-500/50 group-focus-within:bg-[#0b0f19]">
                      <Search className="ml-5 w-7 h-7 text-zinc-500" />
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="Define mission objective..."
                        className="w-full bg-transparent px-5 py-6 focus:outline-none text-2xl text-zinc-100 placeholder-zinc-700 font-medium"
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={!topic.trim()}
                        className="bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 px-12 py-5 rounded-xl font-black transition-all flex items-center gap-3 shadow-xl text-white active:scale-95 group-hover:shadow-[0_0_30px_rgba(59,130,246,0.3)]"
                      >
                        DEPLOY
                        <Zap className="w-5 h-5 fill-current" />
                      </button>
                    </div>
                  </form>
                </div>

                {error && (
                  <div className="w-full p-5 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-4 text-red-400 animate-in slide-in-from-bottom-4 shadow-[0_0_30px_rgba(239,68,68,0.1)]">
                    <ShieldAlert className="w-6 h-6 shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-black uppercase tracking-wider">Mission Failure</p>
                      <p className="text-xs opacity-80 mt-0.5">{error}</p>
                    </div>
                    <button onClick={reset} className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-xs font-bold transition-colors">ABORT & RESET</button>
                  </div>
                )}
              </div>
            ) : phase === ResearchPhase.COMPLETED && result ? (
              <ReportViewer result={result} onReset={reset} />
            ) : (
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 h-full min-h-[500px] animate-in fade-in duration-700">
                <div className="flex flex-col gap-8">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 text-blue-400">
                      <TerminalIcon className="w-7 h-7" />
                      <h2 className="text-3xl font-black tracking-tight text-white uppercase italic">Active Operations</h2>
                    </div>
                    <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                      <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-1">Target Mission Objective</p>
                      <p className="text-xl text-zinc-100 font-medium truncate">"{topic}"</p>
                    </div>
                  </div>
                  
                  <ResearchProgress steps={steps} />
                  
                  <div className="holo-card p-6 rounded-2xl border-l-4 border-l-blue-500 shadow-2xl">
                    <div className="flex items-center gap-5">
                      <div className="relative">
                        <div className="absolute inset-0 bg-blue-500 blur-lg opacity-40 animate-pulse"></div>
                        <BrainCircuit className="w-10 h-10 text-blue-400 relative animate-spin [animation-duration:3s]" />
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-white uppercase tracking-[0.2em]">Neural Processing</h4>
                        <p className="text-xs text-blue-400/80 mt-1 font-mono">
                          {phase === ResearchPhase.ANALYZING && "ANALYZING_DIRECTIVES >> DECONSTRUCTING_INTENT"}
                          {phase === ResearchPhase.SEARCHING && "RECONNAISSANCE_BOTS >> CRAWLING_GROUNDING_NODES"}
                          {phase === ResearchPhase.SYNTHESIZING && "REASONING_CORE >> COMPILING_SYNTHESIS"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col h-full">
                  <Terminal logs={logs} />
                </div>
              </div>
            )}
          </div>
        )}
        {currentView === 'updates' && <Updates />}
        {currentView === 'about' && <About />}
      </main>

      <footer className="border-t border-white/5 mt-auto bg-[#030712]/80 backdrop-blur-xl relative z-10">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row justify-between items-center gap-6">
          <p className="text-zinc-600 text-[10px] font-black font-mono tracking-[0.3em] uppercase">
            &copy; 2025 FLYAI SYSTEMS // FLYAI 2 PRO V-SERIES
          </p>
          <div className="flex gap-8 text-[10px] text-zinc-500 font-black uppercase tracking-[0.2em]">
            <span className="flex items-center gap-2 transition-colors hover:text-emerald-400"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>CORE_ONLINE</span>
            <span className="flex items-center gap-2 transition-colors hover:text-blue-400"><span className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span>ENCRYPTED_SSL</span>
            <span className="opacity-50">V3.5.0-STABLE</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;