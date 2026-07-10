"use client";

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  ComposedChart, Line, LineChart, BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { 
  Activity, Cpu, Terminal, Crosshair, Loader2, ArrowRightLeft, 
  Zap, PlayCircle, ShieldCheck, AlignLeft, Briefcase, PieChart as PieChartIcon
} from 'lucide-react';

const API_BASE = "http://localhost:8000/api";
axios.defaults.headers.common['ngrok-skip-browser-warning'] = "69420";

export default function ProfessionalQuantTerminal() {
  const [marketMap, setMarketMap] = useState<Record<string, string[]>>({});
  const [selectedSector, setSelectedSector] = useState<string>("");
  const [selectedTicker, setSelectedTicker] = useState<string>("");
  const [manualTicker, setManualTicker] = useState<string>(""); 
  const [viewState, setViewState] = useState<"HOME" | "LOADING" | "DASHBOARD">("HOME");
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "SIMULATOR">("OVERVIEW");
  const [assetData, setAssetData] = useState<any>(null);
  const [backtestData, setBacktestData] = useState<any>(null);
  const [topPicks, setTopPicks] = useState<any[]>([]);

  // --- PORTFOLIO GENERATOR STATE ---
  const [portfolioAmount, setPortfolioAmount] = useState<number>(500000);
  const [portfolioData, setPortfolioData] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [portfolioError, setPortfolioError] = useState('');
  const PORTFOLIO_COLORS = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'];

  useEffect(() => {
    axios.get(`${API_BASE}/market-structure`).then((res) => setMarketMap(res.data.sectors)).catch(() => {});
    axios.get(`${API_BASE}/dashboard/home`).then((res) => setTopPicks(res.data.top_picks)).catch(() => {});
  }, []);

  const handleAnalyze = async (targetTicker: string = selectedTicker) => {
    let finalTicker = (targetTicker || manualTicker).trim().toUpperCase();
    if (!finalTicker) return;
    
    if (!finalTicker.includes('.')) {
      finalTicker += '.NS';
    }
    
    setViewState("LOADING");
    setActiveTab("OVERVIEW");
    
    try {
      await axios.post(`${API_BASE}/asset/jit-trigger/${finalTicker}`);
      const [dataRes, backtestRes] = await Promise.all([
        axios.get(`${API_BASE}/asset/data/${finalTicker}`),
        axios.get(`${API_BASE}/asset/backtest/${finalTicker}`)
      ]);
      
      if (!dataRes.data.chart_data || dataRes.data.chart_data.length === 0) {
          alert(`Insufficient historical market data found for ${finalTicker}.`);
          setViewState("HOME");
          return;
      }

      setAssetData({ ...dataRes.data, chart_data: dataRes.data.chart_data.reverse(), sector: selectedSector || 'EQUITY' });
      setBacktestData(backtestRes.data);
      setViewState("DASHBOARD");
    } catch (err) {
      alert("Terminal Error: Failed to connect to Python Backend or asset not found.");
      setViewState("HOME");
    }
  };

  const handleGeneratePortfolio = async () => {
    setIsGenerating(true);
    setPortfolioError('');
    try {
      const res = await axios.get(`${API_BASE}/portfolio/generate?amount=${portfolioAmount}`);
      setPortfolioData(res.data);
    } catch (err: any) {
      setPortfolioError(err.response?.data?.detail || 'Failed to generate portfolio. Make sure ML data exists.');
    } finally {
      setIsGenerating(false);
    }
  };

  if (viewState === "HOME") {
    return (
      <div className="min-h-screen bg-brand-dark text-slate-300 flex flex-col font-sans">
        <header className="h-14 border-b border-brand-border bg-brand-dark flex justify-between items-center px-6">
          <div className="flex items-center gap-2 text-brand-accent font-black tracking-widest">
            <Terminal size={20} /> NEXUS<span className="text-white font-light">TERMINAL</span>
          </div>
          <div className="text-xs font-mono text-emerald-500 flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> DATALINK SECURE
          </div>
        </header>

        <main className="flex-1 flex flex-col p-6 relative overflow-y-auto">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none"></div>
          
          <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col gap-8 pb-12">
            <div className="w-full bg-brand-panel border border-brand-border rounded-xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
              <div className="w-full md:w-2/5 p-8 bg-gradient-to-br from-brand-panel to-brand-dark border-r border-brand-border flex flex-col justify-between">
                <div>
                  <Activity size={32} className="text-brand-accent mb-4" />
                  <h2 className="text-2xl font-bold text-white mb-2">Global Equities ML</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Access institutional-grade neural networks. Search an asset to compile real-time technicals, FinBERT sentiment, and forward return probabilities.
                  </p>
                </div>
                <div className="mt-8 text-xs font-mono text-slate-500 border-t border-brand-border pt-4">
                  ENGINE V3.0 // JIT ENABLED
                </div>
              </div>

              <div className="w-full md:w-3/5 p-8 flex flex-col gap-6 justify-center bg-brand-panel">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Directory Search</label>
                    <select 
                      className="w-full bg-brand-dark border border-brand-border text-white p-3 rounded text-sm focus:border-brand-accent outline-none" 
                      value={selectedSector}
                      onChange={(e) => { setSelectedSector(e.target.value); setSelectedTicker(""); setManualTicker(""); }}
                    >
                      <option value="">-- View All Sectors --</option>
                      {Object.keys(marketMap).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select 
                      className="w-full bg-brand-dark border border-brand-border text-white p-3 rounded text-sm focus:border-brand-accent outline-none mt-2 disabled:opacity-50" 
                      value={selectedTicker} 
                      onChange={(e) => { setSelectedTicker(e.target.value); setManualTicker(""); }} 
                      disabled={!selectedSector}
                    >
                      <option value="">-- Select Asset --</option>
                      {selectedSector && marketMap[selectedSector]?.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  
                  <div className="flex-1 border-t md:border-t-0 md:border-l border-brand-border pt-4 md:pt-0 md:pl-4">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Direct Ticker Lookup</label>
                    <input 
                      type="text" 
                      placeholder="e.g. ZOMATO" 
                      value={manualTicker} 
                      onChange={(e) => { setManualTicker(e.target.value); setSelectedTicker(""); setSelectedSector(""); }} 
                      className="w-full bg-brand-dark border border-brand-border text-white p-3 rounded text-sm focus:border-brand-accent outline-none placeholder-slate-600" 
                    />
                  </div>
                </div>

                <button 
                  onClick={() => handleAnalyze()} 
                  disabled={!selectedTicker && !manualTicker} 
                  className="w-full bg-brand-accent hover:bg-cyan-400 text-brand-dark font-black tracking-widest py-3 rounded transition-colors disabled:opacity-30 flex items-center justify-center gap-2 mt-2 uppercase text-sm"
                >
                  <Crosshair size={16} /> Execute Neural Compile
                </button>
              </div>
            </div>

            {/* AI RECOMMENDATIONS */}
            <div>
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Zap className="text-brand-accent"/> AI Recommended Movers (30-Day Outlook)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {topPicks.map((pick, i) => (
                  <div key={i} onClick={() => handleAnalyze(pick.ticker)} className="bg-brand-panel border border-brand-border hover:border-brand-accent/50 p-5 rounded-xl shadow-lg cursor-pointer transition-all hover:-translate-y-1 group">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-white text-lg">{pick.ticker}</h4>
                      <span className="text-[10px] text-brand-accent bg-brand-accent/10 px-2 py-1 rounded uppercase tracking-wider line-clamp-1">{pick.sector}</span>
                    </div>
                    <p className="text-xs text-slate-400 mb-4 line-clamp-1">{pick.company_name}</p>
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-semibold">30D Target</p>
                        <p className={`text-xl font-bold font-mono ${pick.predicted_return_30d >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {(pick.predicted_return_30d * 100).toFixed(2)}%
                        </p>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-accent"><ArrowRightLeft size={16} /></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* --- NEW: PORTFOLIO GENERATOR --- */}
            <div className="mt-6 border-t border-brand-border pt-10">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Briefcase className="text-brand-accent"/> Institutional Portfolio Optimizer
              </h3>
              
              <div className="bg-brand-panel border border-brand-border rounded-xl shadow-xl p-8">
                 <div className="flex flex-col md:flex-row gap-4 items-end mb-8">
                    <div className="flex-1 w-full max-w-md">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Investment Capital (₹)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-3 text-slate-500 font-bold">₹</span>
                        <input 
                          type="number" 
                          value={portfolioAmount}
                          onChange={(e) => setPortfolioAmount(Number(e.target.value))}
                          className="w-full bg-brand-dark border border-brand-border text-white p-3 pl-8 rounded text-sm focus:border-brand-accent outline-none font-mono"
                        />
                      </div>
                    </div>
                    <button 
                      onClick={handleGeneratePortfolio}
                      disabled={isGenerating || portfolioAmount < 1000}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded transition-colors disabled:opacity-50 flex items-center gap-2 h-[46px]"
                    >
                      {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <PieChartIcon size={18} />}
                      GENERATE ALLOCATION
                    </button>
                 </div>
                 
                 {portfolioError && (
                   <div className="bg-red-900/30 border border-red-500/50 text-red-400 p-4 rounded mb-6 text-sm">
                     {portfolioError}
                   </div>
                 )}

                 {portfolioData && (
                   <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 border-t border-brand-border pt-8">
                     <div className="lg:col-span-1 flex flex-col gap-4">
                        <div className="bg-brand-dark p-4 rounded border border-brand-border">
                          <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Projected 30D Return</p>
                          <p className="text-3xl font-mono text-emerald-400 font-bold">+{(portfolioData.projected_30d_return * 100).toFixed(2)}%</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-brand-dark p-4 rounded border border-brand-border">
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Invested</p>
                            <p className="text-lg font-mono text-white">₹{portfolioData.invested_capital.toLocaleString()}</p>
                          </div>
                          <div className="bg-brand-dark p-4 rounded border border-brand-border">
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Cash Left</p>
                            <p className="text-lg font-mono text-slate-400">₹{portfolioData.cash_remaining.toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="h-48 mt-4 relative">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={portfolioData.holdings} dataKey="allocated_amount" nameKey="ticker" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4}>
                                {portfolioData.holdings.map((entry: any, index: number) => (
                                  <Cell key={`cell-${index}`} fill={PORTFOLIO_COLORS[index % PORTFOLIO_COLORS.length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip formatter={(val: any) => `₹${val.toLocaleString()}`} contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '4px' }} />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none flex-col">
                             <span className="text-xs text-slate-500">Holdings</span>
                             <span className="text-lg font-bold text-white">{portfolioData.holdings.length}</span>
                          </div>
                        </div>
                     </div>
                     
                     <div className="lg:col-span-2 bg-brand-dark rounded border border-brand-border overflow-hidden">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-brand-panel border-b border-brand-border text-xs uppercase text-slate-500 tracking-wider">
                            <tr>
                              <th className="p-4 font-medium">Asset</th>
                              <th className="p-4 font-medium">Sector</th>
                              <th className="p-4 font-medium text-right">Shares</th>
                              <th className="p-4 font-medium text-right">Allocation</th>
                              <th className="p-4 font-medium text-right">Target (30D)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-brand-border text-slate-300">
                            {portfolioData.holdings.map((h: any, i: number) => (
                              <tr key={i} className="hover:bg-brand-panel/50 transition-colors cursor-pointer" onClick={() => handleAnalyze(h.ticker)}>
                                <td className="p-4">
                                  <div className="font-bold text-white flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full" style={{backgroundColor: PORTFOLIO_COLORS[i % PORTFOLIO_COLORS.length]}}></span>
                                    {h.ticker}
                                  </div>
                                  <div className="text-[10px] text-slate-500 truncate max-w-[150px] mt-1">{h.company_name}</div>
                                </td>
                                <td className="p-4 text-xs opacity-80">{h.sector}</td>
                                <td className="p-4 text-right font-mono">{h.shares} <div className="text-[10px] text-slate-500 mt-1">@ ₹{h.current_price}</div></td>
                                <td className="p-4 text-right font-mono text-white font-bold">₹{h.allocated_amount.toLocaleString()}</td>
                                <td className="p-4 text-right font-mono text-emerald-400">{(h.expected_30d_return * 100).toFixed(2)}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                     </div>
                   </div>
                 )}
              </div>
            </div>

          </div>
        </main>
      </div>
    );
  }

  if (viewState === "LOADING") {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center">
        <Loader2 size={48} className="text-brand-accent animate-spin mb-4" />
        <h2 className="text-xl font-mono font-bold text-white tracking-widest uppercase">Executing JIT Data Pipeline</h2>
        <p className="text-slate-500 font-mono text-sm mt-2">Connecting to Python Backend & MariaDB...</p>
      </div>
    );
  }

  const latest = assetData.chart_data[assetData.chart_data.length - 1];
  const prev = assetData.chart_data[assetData.chart_data.length - 2] || latest;
  const priceDelta = latest.close - prev.close;
  const priceDeltaPct = (priceDelta / prev.close) * 100;
  const isUp = priceDelta >= 0;

  let shapData: any[] = [];
  if (assetData.predictions?.shap_values) {
    try {
      const parsed = JSON.parse(assetData.predictions.shap_values);
      shapData = Object.entries(parsed).map(([key, val]) => ({
        feature: key.replace(/_/g, ' ').toUpperCase(),
        impact: Number(val),
      })).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)).slice(0, 5);
    } catch (e) {}
  }

  return (
    <div className="min-h-screen bg-brand-dark text-slate-300 flex flex-col font-sans">
      
      <header className="h-16 border-b border-brand-border bg-brand-panel flex justify-between items-center px-6">
        <div className="flex items-center gap-6">
          <button onClick={() => setViewState("HOME")} className="text-slate-400 hover:text-white flex items-center gap-2 text-sm font-semibold transition-colors">
            <ArrowRightLeft size={16} className="rotate-180" /> CLOSE
          </button>
          <div className="h-6 w-px bg-brand-border"></div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-black text-white">{assetData.ticker}</h1>
            <span className="text-xs font-mono text-brand-accent uppercase border border-brand-accent/30 px-2 py-0.5 rounded bg-brand-accent/10">
              {assetData.sector || 'EQUITY'}
            </span>
          </div>
        </div>
        
        <div className="flex bg-brand-dark p-1 rounded-lg border border-brand-border">
          <button onClick={() => setActiveTab("OVERVIEW")} className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors ${activeTab === 'OVERVIEW' ? 'bg-brand-accent text-brand-dark' : 'text-slate-400 hover:text-white'}`}>NEURAL DASHBOARD</button>
          <button onClick={() => setActiveTab("SIMULATOR")} className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors flex items-center gap-1 ${activeTab === 'SIMULATOR' ? 'bg-brand-accent text-brand-dark' : 'text-slate-400 hover:text-white'}`}><PlayCircle size={14}/> STRATEGY SIMULATOR</button>
        </div>

        <div className="flex items-center gap-6 font-mono bg-brand-dark px-4 py-1 rounded border border-brand-border">
          <div className="text-right">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Latest Close Price</div>
            <div className="flex items-baseline gap-3">
              <div className={`text-2xl font-bold ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>₹{latest.close.toFixed(2)}</div>
              <div className={`text-sm font-medium ${isUp ? 'text-emerald-500' : 'text-red-500'}`}>{isUp ? '▲' : '▼'} ₹{Math.abs(priceDelta).toFixed(2)} ({Math.abs(priceDeltaPct).toFixed(2)}%)</div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 overflow-hidden">
        
        {/* --- VIEW 1: OVERVIEW --- */}
        {activeTab === "OVERVIEW" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            
            {/* Main Left Section: Chart & Summary */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              <div className="bg-brand-panel border border-brand-border rounded shadow-sm p-5 h-[425px] flex flex-col">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Activity size={16}/> Historical Price & Volatility
                </h3>
                <div className="flex-1 w-full">
                  <ResponsiveContainer>
                    <ComposedChart data={assetData.chart_data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                      <XAxis dataKey="date" stroke="#475569" tick={{fontSize: 11}} tickMargin={10} minTickGap={30} />
                      <YAxis domain={['auto', 'auto']} stroke="#475569" tick={{fontSize: 11}} orientation="right" tickFormatter={(val) => `₹${val}`} />
                      <RechartsTooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '6px' }} itemStyle={{ color: '#f8fafc', fontSize: '13px', fontWeight: 'bold' }} labelStyle={{ color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }} />
                      <Area type="monotone" dataKey="bb_upper" stroke="none" fill="#1f2937" fillOpacity={0.2} name="Upper Volatility Bound" />
                      <Area type="monotone" dataKey="bb_lower" stroke="none" fill="#030712" fillOpacity={1} name="Lower Volatility Bound" />
                      <Line type="monotone" dataKey="close" stroke="#06b6d4" strokeWidth={3} dot={false} name="Closing Price" />
                      <Line type="monotone" dataKey="sma_50" stroke="#f59e0b" strokeWidth={1.5} dot={false} name="50-Day Average" strokeDasharray="5 5" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Analyst Summary moved here for better balance */}
              <div className="bg-brand-panel border border-brand-border rounded p-6 flex-1 flex flex-col min-h-[150px]">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Terminal size={16}/> Analyst Summary
                </h3>
                <div className="flex flex-col gap-3 flex-1 text-sm text-slate-300 leading-relaxed bg-brand-dark p-5 rounded border border-brand-border overflow-y-auto shadow-inner">
                  {assetData.predictions.justification || "Awaiting neural compilation..."}
                </div>
              </div>
            </div>

            {/* Right Section: AI Metrics */}
            <div className="lg:col-span-1 flex flex-col gap-6">
              <div className="bg-brand-panel border border-brand-accent/40 rounded shadow-[0_0_20px_rgba(6,182,212,0.15)] p-6 relative overflow-hidden shrink-0">
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 rounded-full blur-[40px] -mr-16 -mt-16"></div>
                <h3 className="text-sm font-bold text-brand-accent uppercase tracking-widest mb-6 flex items-center justify-between">
                  <span className="flex items-center gap-2"><Cpu size={16}/> AI XGBoost Targets</span>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                  </span>
                </h3>
                <div className="mb-6 relative z-10">
                  <p className="text-xs text-slate-500 uppercase font-bold mb-1">Expected 7-Day Return</p>
                  <div className={`text-4xl font-black font-mono ${assetData.predictions.pred_7d >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {assetData.predictions.pred_7d !== null ? `${(assetData.predictions.pred_7d * 100).toFixed(2)}%` : 'PENDING'}
                  </div>
                </div>
                <div className="relative z-10">
                  <p className="text-xs text-slate-500 uppercase font-bold mb-1">Expected 30-Day Return</p>
                  <div className={`text-3xl font-bold font-mono ${assetData.predictions.pred_30d >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {assetData.predictions.pred_30d !== null ? `${(assetData.predictions.pred_30d * 100).toFixed(2)}%` : 'PENDING'}
                  </div>
                </div>
              </div>

              {shapData.length > 0 && (
                <div className="bg-brand-panel border border-brand-border rounded p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <AlignLeft size={14}/> AI Brain X-Ray (SHAP)
                  </h3>
                  <div className="w-full h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={shapData} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="feature" type="category" width={85} tick={{fontSize: 9, fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <RechartsTooltip 
                          cursor={{fill: '#1f2937'}}
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '4px', fontSize: '12px' }}
                          formatter={(val: any) => [`${(val * 100).toFixed(2)}%`, 'Impact']}
                        />
                        <Bar dataKey="impact" radius={[0, 4, 4, 0]} barSize={12}>
                          {shapData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.impact >= 0 ? '#10b981' : '#ef4444'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 pt-2 border-t border-brand-border">
                    <p className="text-[9px] text-slate-500 leading-snug">
                      *Shows the top 5 metrics that mathematically pushed the prediction up (green) or down (red).
                    </p>
                  </div>
                </div>
              )}

              {assetData.performance?.win_rate_30d != null && (
                <div className="bg-brand-panel border border-brand-border rounded p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <ShieldCheck size={14}/> Accountability Track Record
                  </h3>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs text-slate-500">Directional Win Rate (30D)</span>
                    <span className={`text-sm font-bold font-mono ${assetData.performance.win_rate_30d > 0.5 ? 'text-emerald-400' : 'text-orange-400'}`}>
                      {(assetData.performance.win_rate_30d * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Avg Error Margin (MAE)</span>
                    <span className="text-sm font-bold font-mono text-slate-300">
                      ±{(assetData.performance.mae_30d * 100).toFixed(2)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- VIEW 2: STRATEGY SIMULATOR --- */}
        {activeTab === "SIMULATOR" && backtestData && (
          <div className="flex flex-col gap-6 h-full">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-brand-panel border border-brand-border rounded-xl p-5">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Starting Capital</p>
                <p className="text-2xl font-mono text-white">₹{backtestData.initial_capital.toLocaleString()}</p>
              </div>
              <div className="bg-brand-panel border border-brand-border rounded-xl p-5">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Buy & Hold Final</p>
                <p className={`text-2xl font-mono ${backtestData.final_bh >= backtestData.initial_capital ? 'text-slate-300' : 'text-red-400'}`}>
                  ₹{backtestData.final_bh.toLocaleString(undefined, {maximumFractionDigits: 0})}
                </p>
              </div>
              <div className="bg-brand-panel border border-brand-accent/30 rounded-xl p-5 shadow-[inset_0_0_15px_rgba(6,182,212,0.1)]">
                <p className="text-xs font-bold text-brand-accent uppercase tracking-widest mb-1">AI Strategy Final</p>
                <p className={`text-2xl font-mono ${backtestData.final_ai >= backtestData.initial_capital ? 'text-emerald-400' : 'text-red-400'}`}>
                  ₹{backtestData.final_ai.toLocaleString(undefined, {maximumFractionDigits: 0})}
                </p>
              </div>
              <div className={`border rounded-xl p-5 ${backtestData.alpha > 0 ? 'bg-emerald-900/20 border-emerald-500/50' : 'bg-red-900/20 border-red-500/50'}`}>
                <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-70">AI Alpha (Edge)</p>
                <p className="text-2xl font-black font-mono">
                  {backtestData.alpha > 0 ? '+' : ''}₹{backtestData.alpha.toLocaleString(undefined, {maximumFractionDigits: 0})}
                </p>
              </div>
            </div>

            <div className="bg-brand-panel border border-brand-border rounded shadow-sm p-6 flex-1 flex flex-col min-h-[500px]">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <PlayCircle size={16}/> Full Historical Strategy Simulation
                </h3>
                <div className="flex gap-4 text-xs font-bold uppercase">
                  <span className="text-brand-accent flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-brand-accent"></span> AI Portfolio</span>
                  <span className="text-slate-500 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-500"></span> Buy & Hold</span>
                </div>
              </div>
              
              <div className="w-full h-[400px]">
                <ResponsiveContainer>
                  <LineChart data={backtestData.chart_data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                    <XAxis dataKey="date" stroke="#475569" tick={{fontSize: 11}} tickMargin={10} minTickGap={40} />
                    <YAxis domain={['auto', 'auto']} stroke="#475569" tick={{fontSize: 11}} orientation="right" tickFormatter={(val) => `₹${(val/1000).toFixed(0)}k`} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '6px' }}
                      itemStyle={{ fontSize: '13px', fontWeight: 'bold' }}
                      labelStyle={{ color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}
                      formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString()}`, name === 'ai_portfolio' ? 'AI Strategy' : 'Buy & Hold']}
                    />
                    <Line type="stepAfter" dataKey="bh_portfolio" stroke="#475569" strokeWidth={2} dot={false} />
                    <Line type="stepAfter" dataKey="ai_portfolio" stroke="#06b6d4" strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              
              <div className="mt-4 pt-4 border-t border-brand-border text-xs text-slate-500 leading-relaxed">
                <strong>Simulation Parameters:</strong> Initial capital ₹1,00,000. The AI Strategy enters the asset when the XGBoost 7-day model predicts positive returns, and rotates to cash (0% yield) when predicted returns are negative. Buy & Hold assumes permanent market exposure regardless of conditions. Trading fees and slippage are not factored in.
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}