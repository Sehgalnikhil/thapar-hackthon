import React, { useState, useRef } from 'react';
import { 
  Search, 
  Terminal, 
  FileCode, 
  Cpu, 
  Database, 
  CloudUpload, 
  GitBranch, 
  ChevronRight, 
  Layout, 
  Activity,
  Zap,
  BookOpen,
  Code,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// --- Types ---
interface SearchResult {
  name: string;
  module: string;
  type: 'function' | 'class' | 'method';
  description: string;
  source: string;
  distance: number;
}

interface PipelineStatus {
  parse?: 'idle' | 'running' | 'success' | 'error';
  enhance?: 'idle' | 'running' | 'success' | 'error';
  generate?: 'idle' | 'running' | 'success' | 'error';
  index?: 'idle' | 'running' | 'success' | 'error';
  upload?: 'idle' | 'running' | 'success' | 'error';
}

const App: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [pipelineState, setPipelineState] = useState<PipelineStatus>({});
  const [message, setMessage] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showMessage = (text: string, type: 'info' | 'success' | 'error' = 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleGithubConnect = async () => {
    if (!repoUrl) {
      showMessage("Please enter a valid GitHub repository URL", "error");
      return;
    }
    setPipelineState(prev => ({ ...prev, upload: 'running' }));
    try {
      await axios.post(`${API_URL}/upload/github`, { repo_url: repoUrl });
      setPipelineState(prev => ({ ...prev, upload: 'success' }));
      showMessage("Repository cloned successfully!", "success");
      setActiveStep(1);
    } catch (e: any) {
      setPipelineState(prev => ({ ...prev, upload: 'error' }));
      showMessage(e.response?.data?.detail || "Failed to clone repository", "error");
    }
  };

  const handleZipUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setPipelineState(prev => ({ ...prev, upload: 'running' }));
    try {
      await axios.post(`${API_URL}/upload/zip`, formData);
      setPipelineState(prev => ({ ...prev, upload: 'success' }));
      showMessage("ZIP file processed successfully!", "success");
      setActiveStep(1);
    } catch (e: any) {
      setPipelineState(prev => ({ ...prev, upload: 'error' }));
      showMessage(e.response?.data?.detail || "Failed to upload ZIP", "error");
    }
  };

  const runPipelineStep = async (step: keyof PipelineStatus, endpoint: string) => {
    setPipelineState(prev => ({ ...prev, [step]: 'running' }));
    try {
      const res = await axios.post(`${API_URL}${endpoint}`);
      setPipelineState(prev => ({ ...prev, [step]: 'success' }));
      showMessage(res.data.message || "Step completed successfully", "success");
      
      // Advance to next step automatically
      if (step === 'parse') setActiveStep(2);
      else if (step === 'enhance') setActiveStep(3);
      else if (step === 'generate') setActiveStep(4);
    } catch (e: any) {
      setPipelineState(prev => ({ ...prev, [step]: 'error' }));
      showMessage(e.response?.data?.detail || `Failed to run ${step}`, "error");
    }
  };

  const handleSearch = async () => {
    if (!query) return;
    setIsSearching(true);
    try {
      const res = await axios.post(`${API_URL}/search`, { query, top_k: 5 });
      setSearchResults(res.data.results || []);
    } catch (e) {
      console.error(e);
      showMessage("Search failed. Ensure the index is built.", "error");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-obsidian-void overflow-hidden text-slate-300 font-body">
      
      {/* 1. Glass Sidebar */}
      <aside className="w-72 bg-obsidian-low border-r border-white/5 flex flex-col p-6 z-20 backdrop-blur-3xl overflow-y-auto">
        <div className="flex items-center gap-3 mb-10 pl-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#6a11cb] to-[#2575fc] flex items-center justify-center">
            <Cpu className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-heading font-bold tracking-tight text-white">OBSIDIAN</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <p className="text-[10px] font-bold text-slate-500 tracking-[0.2em] mb-3 ml-2">DATA ARCHIVE</p>
          <NavItem 
            icon={<GitBranch size={20}/>} 
            label="Connect GitHub" 
            onClick={() => setActiveStep(-1)} 
            active={activeStep === -1}
            status={pipelineState.upload}
          />
          <NavItem 
            icon={<CloudUpload size={20}/>} 
            label="Source Bundle" 
            onClick={() => fileInputRef.current?.click()} 
            status={pipelineState.upload}
          />
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".zip" 
            onChange={handleZipUpload} 
          />

          <div className="h-[1px] bg-white/5 my-6 mx-2" />

          <p className="text-[10px] font-bold text-slate-500 tracking-[0.2em] mb-3 ml-2">PIPELINE ENGINE</p>
          <NavItem 
            icon={<Terminal size={20}/>} 
            label="AST Analysis" 
            onClick={() => runPipelineStep('parse', '/parse')} 
            active={activeStep === 1} 
            status={pipelineState.parse} 
          />
          <NavItem 
            icon={<Cpu size={20}/>} 
            label="AI Synthesis" 
            onClick={() => runPipelineStep('enhance', '/enhance')} 
            active={activeStep === 2} 
            status={pipelineState.enhance} 
          />
          <NavItem 
            icon={<BookOpen size={20}/>} 
            label="Doc Generation" 
            onClick={() => runPipelineStep('generate', '/generate-docs')} 
            active={activeStep === 3} 
            status={pipelineState.generate}
          />
          <NavItem 
            icon={<Database size={20}/>} 
            label="Vector Indexing" 
            onClick={() => runPipelineStep('index', '/index')} 
            active={activeStep === 4} 
            status={pipelineState.index}
          />
        </nav>

        <div className="mt-auto pt-6">
          <div className="p-4 glass-sheet bg-accent-primary/10 border-accent-primary/20">
            <div className="flex items-center gap-2 mb-2 text-accent-primary">
              <Zap size={16} />
              <span className="text-xs font-bold uppercase tracking-wider">Engine Healthy</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-medium">Ready to process local clusters and synthesize logic.</p>
          </div>
        </div>
      </aside>

      {/* 2. Main Workspace */}
      <main className="flex-1 flex flex-col relative overflow-y-auto">
        
        {/* Top Navigation */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-10 sticky top-0 bg-obsidian-void/80 backdrop-blur-xl z-10">
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-400">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                SYSTEM ONLINE
             </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 cursor-pointer hover:text-white transition-colors">
              <BookOpen size={16} />
              DOCS
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 cursor-pointer hover:text-white transition-colors">
              <Activity size={16} />
              TELEMETRY
            </div>
            <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center ml-2 border-dashed">
               <span className="text-xs font-bold">NS</span>
            </div>
          </div>
        </header>

        {/* Floating Messages */}
        <AnimatePresence>
          {message && (
            <motion.div 
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
              className={`absolute top-24 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl flex items-center gap-3 z-50 glass-sheet border-l-4 ${
                message.type === 'success' ? 'border-emerald-500 text-emerald-400' : 
                message.type === 'error' ? 'border-red-500 text-red-400' : 'border-accent-primary text-accent-primary'
              }`}
            >
              {message.type === 'success' ? <CheckCircle2 size={18}/> : message.type === 'error' ? <AlertCircle size={18}/> : <Activity size={18}/>}
              <span className="text-sm font-bold uppercase tracking-wider">{message.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-6xl w-full mx-auto p-12 space-y-12">
          
          {/* GitHub Connection UI if active */}
          {activeStep === -1 && (
            <motion.section 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-sheet p-10 bg-white/[0.02] border-white/5 flex flex-col items-center text-center space-y-6"
            >
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
                <GitBranch size={40} className="text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-heading font-bold text-white mb-2">Connect Your Repository</h2>
                <p className="text-slate-400 max-w-md mx-auto">Input a public GitHub URL to begin the automated logic extraction and documentation sequence.</p>
              </div>
              <div className="flex items-center gap-4 w-full max-w-lg">
                <input 
                  type="text" 
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/project"
                  className="flex-1 bg-obsidian-low border border-white/10 rounded-xl px-5 py-4 outline-none focus:border-accent-primary/50 text-white font-medium transition-all"
                />
                <button 
                  onClick={handleGithubConnect}
                  disabled={pipelineState.upload === 'running'}
                  className="btn-primary"
                >
                  {pipelineState.upload === 'running' ? <Loader2 className="animate-spin" /> : 'CONNECT'}
                </button>
              </div>
            </motion.section>
          )}

          {/* Search Stage */}
          <section className="space-y-8">
            <div className="max-w-3xl">
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-5xl font-heading font-bold text-white leading-tight mb-4"
              >
                Intelligence <span className="text-accent-primary">Lens</span>
              </motion.h2>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-lg text-slate-400 leading-relaxed max-w-xl"
              >
                Discover intent and traverse logic across your entire codebase with semantic awareness.
              </motion.p>
            </div>

            <div className="relative group max-w-4xl">
              <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-accent-primary/30 to-transparent" />
              <div className="absolute -inset-1 bg-gradient-to-tr from-accent-primary/20 via-transparent to-accent-tertiary/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition duration-1000 group-hover:duration-200" />
              <div className="relative flex items-center glass-sheet p-2 pr-4 bg-obsidian-high/40 group-focus-within:bg-obsidian-high/60 transition-all">
                <div className="flex items-center justify-center w-12 h-12 text-slate-400">
                  <Search size={22} />
                </div>
                <input 
                  type="text" 
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="flex-1 bg-transparent border-none outline-none text-white text-lg placeholder-slate-500 font-medium h-12"
                  placeholder="Ask your logic: 'How is the session validated?'"
                />
                <button 
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="btn-primary flex items-center gap-2 ml-4"
                >
                  {isSearching ? <Loader2 className="animate-spin" size={18}/> : <ChevronRight size={18}/>}
                  EXECUTE
                </button>
              </div>
            </div>
          </section>

          {/* Results Grid */}
          <section className="space-y-6 pt-10">
            <div className="flex items-center justify-between">
               <h3 className="text-sm font-bold tracking-[0.2em] text-slate-500 flex items-center gap-2 uppercase">
                  <Layout size={14} /> Semantic Outcomes
               </h3>
               {searchResults.length > 0 && <span className="text-[10px] text-slate-400 bg-white/5 px-2 py-1 rounded">MATCHES: {searchResults.length}</span>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AnimatePresence>
                {searchResults.map((result, idx) => (
                  <ResultCard key={idx} result={result} index={idx} />
                ))}
              </AnimatePresence>

              {searchResults.length === 0 && !isSearching && (
                <div className="col-span-full py-20 flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-3xl opacity-40">
                   <Layout size={64} className="mb-6 text-slate-600" />
                   <p className="text-sm font-medium tracking-wide">Enter a query to visualize codebase intelligence.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* 4. Context Lens (Right Rail) */}
      <aside className="w-[480px] bg-obsidian-void border-l border-white/5 flex flex-col z-10 overflow-y-auto">
        <div className="h-20 border-b border-white/5 flex items-center px-8 text-white font-bold tracking-tight">
           LOGIC LENS
        </div>
        <div className="flex-1 p-8 space-y-8">
           <div className="space-y-4">
              <div className="flex items-center gap-2 text-accent-tertiary">
                 <Activity size={18} />
                 <span className="text-xs font-bold uppercase tracking-widest">Real-time Telemetry</span>
              </div>
              <div className="space-y-3">
                 <StatusLine label="Repositories Attached" value={repoUrl ? 1 : 0} />
                 <StatusLine label="Logic Clusters" value={searchResults.length} />
                 <StatusLine label="Doc Generation" value={pipelineState.generate === 'success' ? 'Ready' : 'Pending'} />
                 <StatusLine label="Index Sync" value={pipelineState.index === 'success' ? 'Active' : 'Offline'} />
              </div>
           </div>

           <div className="h-[1px] bg-white/5" />

           <div className="space-y-4">
              <div className="flex items-center gap-2 text-accent-primary">
                 <FileCode size={18} />
                 <span className="text-xs font-bold uppercase tracking-widest">Pipeline Health</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <PipelineBadge label="Parser" status={pipelineState.parse} />
                <PipelineBadge label="AI synthesis" status={pipelineState.enhance} />
                <PipelineBadge label="Indexing" status={pipelineState.index} />
              </div>
           </div>

           <div className="h-[1px] bg-white/5" />

           <div className="space-y-4">
              <div className="flex items-center gap-2 text-white">
                 <BookOpen size={18} />
                 <span className="text-xs font-bold uppercase tracking-widest">System Architecture</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Obsidian processes your codebase using AST (Abstract Syntax Tree) traversal, then enriches it via multi-layered LLM synthesis before vectorizing into a high-dimensional FAISS index for real-time reachability.
              </p>
           </div>
        </div>
      </aside>

    </div>
  );
};

// --- Sub-components ---

const NavItem: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  active?: boolean; 
  status?: 'idle' | 'running' | 'success' | 'error'; 
  onClick: () => void 
}> = ({ icon, label, active, status, onClick }) => (
  <div 
    onClick={onClick}
    className={`nav-btn cursor-pointer ${active ? 'nav-btn-active' : ''} flex items-center justify-between group`}
  >
    <div className="flex items-center gap-3">
      <div className={`${active ? 'text-accent-primary' : 'text-slate-400'} group-hover:text-white transition-colors`}>
        {icon}
      </div>
      <span className="text-sm tracking-tight">{label}</span>
    </div>
    {status === 'running' && <Loader2 className="animate-spin text-accent-primary" size={14} />}
    {status === 'success' && <CheckCircle2 className="text-emerald-500" size={14} />}
    {status === 'error' && <AlertCircle className="text-red-500" size={14} />}
  </div>
);

const PipelineBadge: React.FC<{ label: string; status?: string }> = ({ label, status }) => (
  <div className="flex items-center justify-between p-3 glass-sheet bg-white/[0.01] border-white/5 rounded-xl">
    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</span>
    <span className={`text-[10px] uppercase font-bold ${
      status === 'success' ? 'text-emerald-400' : 
      status === 'running' ? 'text-accent-primary' : 
      status === 'error' ? 'text-red-400' : 'text-slate-600'
    }`}>
      {status || 'Idle'}
    </span>
  </div>
);

const ResultCard: React.FC<{ result: SearchResult; index: number }> = ({ result, index }) => (
  <motion.div 
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.1 }}
    className="glass-sheet p-6 bg-white/[0.02] hover:bg-white/[0.04] group cursor-pointer border-white/5 hover:border-accent-primary/30 active:scale-[0.98] transition-all"
  >
    <div className="flex items-start justify-between mb-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
           <span className="text-white font-heading font-bold text-lg">{result.name}</span>
           <span className="px-2 py-0.5 rounded-md bg-accent-primary/10 text-accent-primary text-[9px] font-bold uppercase tracking-widest">{result.type}</span>
        </div>
        <p className="text-[11px] text-slate-500 font-medium tracking-tight uppercase">{result.module}</p>
      </div>
      <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-white/5 text-[10px] font-bold text-slate-400">
         <ChevronRight size={12} /> {(1 - result.distance).toFixed(1)} Match
      </div>
    </div>
    
    <div className="mb-4 bg-obsidian-void p-4 rounded-xl border border-white/5 font-mono text-[11px] text-slate-400 overflow-hidden line-clamp-3 group-hover:line-clamp-none transition-all">
       <div className="flex items-center gap-2 mb-2 text-slate-500">
          <Code size={12} />
          <span className="text-[10px] uppercase">Logic Definition</span>
       </div>
       {result.description}
    </div>

    <div className="flex items-center gap-4 text-[10px] font-bold tracking-wider text-slate-500 pt-2 group-hover:text-accent-primary transition-colors">
       <span>VIEW SOURCE</span>
       <span>•</span>
       <span>LINEAGE</span>
    </div>
  </motion.div>
);

const StatusLine: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div className="flex items-center justify-between text-xs">
    <span className="text-slate-500 font-medium">{label}</span>
    <span className="text-white font-bold">{value}</span>
  </div>
);

export default App;
