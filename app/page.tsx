"use client";

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ComposedChart, Line } from 'recharts';
import { 
  Activity, Newspaper, Cpu, Terminal, Crosshair, Loader2, ArrowRightLeft, Zap
} from 'lucide-react';

const API_BASE = (typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_BASE) 
  ? process.env.NEXT_PUBLIC_API_BASE 
  : "http://localhost:8000/api";

axios.defaults.headers.common['ngrok-skip-browser-warning'] = "69420";

export default function ProfessionalQuantTerminal() {
  const [marketMap, setMarketMap] = useState<Record<string, string[]>>({});
  const [selectedSector, setSelectedSector] = useState<string>("");
  const [selectedTicker, setSelectedTicker] = useState<string>("");
  const [manualTicker, setManualTicker] = useState<string>(""); 
  const [viewState, setViewState] = useState<"HOME" | "LOADING" | "DASHBOARD">("HOME");
  const [assetData, setAssetData] = useState<any>(null);
  const [topPicks, setTopPicks] = useState<any[]>([]);

  useEffect(() => {
    axios.get(`${API_BASE}/market-structure`).then((res) => setMarketMap(res.data.sectors)).catch(() => {});
    axios.get(`${API_BASE}/dashboard/home`).then((res) => setTopPicks(res.data.top_picks)).catch(() => {});
  }, []);

  const handleAnalyze = async (targetTicker: string = selectedTicker) => {
    let finalTicker = (targetTicker || manualTicker).trim().toUpperCase();
    if (!finalTicker) return;
    
    // --- UX UPGRADE: Auto-append .NS if user doesn't type an exchange suffix ---
    if (!finalTicker.includes('.')) {
      finalTicker += '.NS';
    }
    
    setViewState("LOADING");
    
    try {
      await axios.post(`${API_BASE}/asset/jit-trigger/${finalTicker}`);
      const res = await axios.get(`${API_BASE}/asset/data/${finalTicker}`);
      
      // --- CRITICAL SAFETY CHECK: Prevent React from crashing if DB returns empty data ---
      if (!res.data.chart_data || res.data.chart_data.length === 0) {
          alert(`Insufficient historical market data found for ${finalTicker}. The asset may be too new, delisted, or experiencing an API block.`);
          setViewState("HOME");
          return;
      }

      setAssetData({ ...res.data, chart_data: res.data.chart_data.reverse(), sector: selectedSector || 'EQUITY' });
      setViewState("DASHBOARD");
    } catch (err) {
      alert("Terminal Error: Failed to connect to Python Backend or asset not found.");
      setViewState("HOME");
    }
  };

  // --- HOME / DIRECTORY VIEW ---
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
          
          <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col gap-8">
            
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
                  ENGINE V2.6 // AUTO-DISCOVERY ENABLED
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
                    <p className="text-[10px] text-slate-500 mt-2 italic">Type any company name. System defaults to NSE if exchange suffix is omitted.</p>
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

            {/* TOP AI RECOMMENDATIONS */}
            <div>
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Zap className="text-brand-accent"/> AI Recommended Movers (30-Day Outlook)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {topPicks.map((pick, i) => (
                  <div 
                    key={i} 
                    onClick={() => handleAnalyze(pick.ticker)}
                    className="bg-brand-panel border border-brand-border hover:border-brand-accent/50 p-5 rounded-xl shadow-lg cursor-pointer transition-all hover:-translate-y-1 group"
                  >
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
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-accent">
                        <ArrowRightLeft size={16} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </main>
      </div>
    );
  }

  // --- LOADING VIEW ---
  if (viewState === "LOADING") {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center">
        <Loader2 size={48} className="text-brand-accent animate-spin mb-4" />
        <h2 className="text-xl font-mono font-bold text-white tracking-widest uppercase">Executing JIT Data Pipeline</h2>
        <p className="text-slate-500 font-mono text-sm mt-2">Connecting to Python Backend & MariaDB...</p>
      </div>
    );
  }

  // --- DASHBOARD VIEW ---
  const latest = assetData.chart_data[assetData.chart_data.length - 1];
  const prev = assetData.chart_data[assetData.chart_data.length - 2] || latest;
  const priceDelta = latest.close - prev.close;
  const priceDeltaPct = (priceDelta / prev.close) * 100;
  const isUp = priceDelta >= 0;

  return (
    <div className="min-h-screen bg-brand-dark text-slate-300 flex flex-col font-sans">
      
      {/* TERMINAL HEADER */}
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
        
        {/* CLEARER HEADER METRICS */}
        <div className="flex items-center gap-6 font-mono bg-brand-dark px-4 py-1 rounded border border-brand-border">
          <div className="text-right">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Latest Close Price</div>
            <div className="flex items-baseline gap-3">
              <div className={`text-2xl font-bold ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
                ₹{latest.close.toFixed(2)}
              </div>
              <div className={`text-sm font-medium ${isUp ? 'text-emerald-500' : 'text-red-500'}`}>
                {isUp ? '▲' : '▼'} ₹{Math.abs(priceDelta).toFixed(2)} ({Math.abs(priceDeltaPct).toFixed(2)}%)
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* DASHBOARD GRID */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 overflow-hidden">
        
        {/* LEFT COLUMN: Main Chart & News (Span 3) */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          
          <div className="bg-brand-panel border border-brand-border rounded shadow-sm p-5 h-[500px] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Activity size={16}/> Historical Price & Volatility
              </h3>
            </div>
            <div className="flex-1 w-full">
              <ResponsiveContainer>
                <ComposedChart data={assetData.chart_data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="date" stroke="#475569" tick={{fontSize: 11}} tickMargin={10} minTickGap={30} />
                  <YAxis domain={['auto', 'auto']} stroke="#475569" tick={{fontSize: 11}} orientation="right" tickFormatter={(val) => `₹${val}`} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '6px' }}
                    itemStyle={{ color: '#f8fafc', fontSize: '13px', fontWeight: 'bold' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}
                  />
                  {/* Volatility Bands */}
                  <Area type="monotone" dataKey="bb_upper" stroke="none" fill="#1f2937" fillOpacity={0.2} name="Upper Volatility Bound" />
                  <Area type="monotone" dataKey="bb_lower" stroke="none" fill="#030712" fillOpacity={1} name="Lower Volatility Bound" />
                  <Line type="monotone" dataKey="close" stroke="#06b6d4" strokeWidth={3} dot={false} name="Closing Price" />
                  <Line type="monotone" dataKey="sma_50" stroke="#f59e0b" strokeWidth={1.5} dot={false} name="50-Day Average" strokeDasharray="5 5" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* EXPANDED NLP News Panel */}
          <div className="bg-brand-panel border border-brand-border rounded shadow-sm p-5 flex flex-col flex-1">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Newspaper size={16}/> FinBERT Live News Sentiment Feed
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 overflow-y-auto pr-2">
              {assetData.news.length > 0 ? assetData.news.slice(0, 4).map((n: any, i: number) => (
                <a key={i} href={n.url} target="_blank" rel="noreferrer" className="block p-4 border border-brand-border rounded bg-brand-dark hover:border-slate-600 transition-colors flex flex-col justify-between h-full">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] font-mono text-slate-500 uppercase">{n.publisher}</span>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase ${n.article_sentiment > 0.1 ? 'text-emerald-400 bg-emerald-400/10' : n.article_sentiment < -0.1 ? 'text-red-400 bg-red-400/10' : 'text-slate-400 bg-slate-800'}`}>
                        Score: {n.article_sentiment.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-snug line-clamp-3">{n.title}</p>
                  </div>
                  <div className="mt-4 text-[10px] text-brand-accent uppercase tracking-widest">Read Article →</div>
                </a>
              )) : <div className="col-span-full text-slate-500 text-sm italic p-4 text-center bg-brand-dark rounded border border-brand-border">No recent news tracked for this asset.</div>}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: AI Inference (Span 1) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          {/* Machine Learning Output */}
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

          {/* NEW: MODEL ACCOUNTABILITY TRACKER */}
          {assetData.performance?.win_rate_30d !== null && (
            <div className="bg-brand-panel border border-brand-border rounded p-5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Activity size={14}/> Model Accountability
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
              <div className="mt-3 pt-3 border-t border-brand-border">
                <p className="text-[10px] text-slate-500 leading-snug">
                  *Win Rate tracks how often the AI correctly guessed if the stock would go UP or DOWN historically.
                </p>
              </div>
            </div>
          )}

          {/* Qwen-2.5 Layman Analysis */}
          <div className="bg-brand-panel border border-brand-border rounded p-6 flex-1 flex flex-col">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Terminal size={16}/> Analyst Summary
            </h3>
            
            <div className="flex flex-col gap-3 flex-1 text-sm text-slate-300 leading-relaxed bg-brand-dark p-5 rounded border border-brand-border overflow-y-auto shadow-inner">
              {assetData.predictions.justification || "Awaiting neural compilation..."}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}