import React, { useState, useEffect, useMemo } from 'react';
import { Activity, AlertTriangle, ArrowDown, ArrowUp, Download, Globe, Lock, RefreshCw, Search, Shield, Users, AlertCircle, CheckCircle, FileText, Settings } from 'lucide-react';

// --- MOCK DATA & SEED ---

const INITIAL_WATCHLIST = {
  "updated": "2025-11-19T08:00:00Z",
  "suppliers": [
    {"id": 1, "name":"AMCOR","category":"Printed Packaging", "latestSignal": "Resin price hike announced", "riskType": "Commercial", "etaImpact": 3, "owner": "J. Doe", "nextStep": "Review contracts", "link": "#", "rag": "Amber", "updatedUtc": "2025-11-19T09:30:00Z"},
    {"id": 2, "name":"GPI","category":"Printed Packaging", "latestSignal": "No material updates", "riskType": "Operational", "etaImpact": 1, "owner": "J. Doe", "nextStep": "None", "link": "#", "rag": "Green", "updatedUtc": "2025-11-18T14:00:00Z"},
    {"id": 3, "name":"Huizhou BYD", "category":"EMS", "latestSignal": "Factory labor dispute rumors", "riskType": "Operational", "etaImpact": 4, "owner": "S. Smith", "nextStep": "Call Account Mgr", "link": "#", "rag": "Red", "updatedUtc": "2025-11-20T07:15:00Z"},
    {"id": 4, "name":"Texas Instruments","category":"EE Component", "latestSignal": "Q4 Guidance Miss", "riskType": "Financial", "etaImpact": 2, "owner": "S. Smith", "nextStep": "Monitor stock", "link": "#", "rag": "Green", "updatedUtc": "2025-11-19T16:00:00Z"},
    {"id": 5, "name":"Infineon","category":"EE Component", "latestSignal": "New CISA KEV Alert", "riskType": "Cyber", "etaImpact": 5, "owner": "IT Security", "nextStep": "Patch Verification", "link": "#", "rag": "Red", "updatedUtc": "2025-11-20T06:00:00Z"},
    {"id": 6, "name":"Sappi","category":"Printing Substrates", "latestSignal": "Strike at EU Mill", "riskType": "Operational", "etaImpact": 4, "owner": "M. Brown", "nextStep": "Secure alt supply", "link": "#", "rag": "Red", "updatedUtc": "2025-11-18T09:00:00Z"},
  ]
};

const MOCK_SIGNALS = [
  { id: 1, entity: "Infineon", topic: "Cyber Vulnerability", event: "CISA KEV: CVE-2024-9876 Actively Exploited", impact: 5, urgency: "H", confidence: 95, riskType: "Cyber", link: "#" },
  { id: 2, entity: "Macro (China)", topic: "Policy", event: "PBoC cuts LPR by 25bps, signaling stimulus", impact: 3, urgency: "M", confidence: 90, riskType: "Financial", link: "#" },
  { id: 3, entity: "Sappi", topic: "Labor", event: "Strike action confirmed at Lanaken Mill", impact: 4, urgency: "H", confidence: 85, riskType: "Operational", link: "#" },
  { id: 4, entity: "BAT", topic: "Competitor", event: "Announces entry into synthetic nicotine pouch market", impact: 2, urgency: "L", confidence: 100, riskType: "Commercial", link: "#" },
  { id: 5, entity: "Macro (US)", topic: "Inflation", event: "BLS: CPI rises 0.4%, exceeding forecast", impact: 2, urgency: "M", confidence: 90, riskType: "Financial", link: "#" },
];

const MOCK_MACRO = [
  { region: "US", text: "Fed minutes suggest 'higher for longer' rate path remains.", source: "FOMC" },
  { region: "EU", text: "Eurozone manufacturing PMI dips to 45.2 (Contraction).", source: "Eurostat" },
  { region: "CN", text: "Industrial output rose 4.5% y/y in Oct, slightly beating est.", source: "NBS" },
];

const MOCK_PEERS = [
  { name: "BAT", text: "Q3 Update: Combustibles volume down 2%, New Cats up 15%.", time: "4h ago" },
  { name: "PMI", text: "Acquisition of Swedish Match synergies ahead of schedule.", time: "12h ago" },
  { name: "Imperial", text: "No material updates in last 48h.", time: "Checked 1h ago" },
  { name: "JTI", text: "Japan Tobacco raises dividend forecast.", time: "1d ago" },
];

const MOCK_SOURCES = [
  { name: "CISA KEV", status: "Online", lastRun: "10 mins ago", nextRun: "50 mins", type: "JSON" },
  { name: "UK Product Recalls", status: "Online", lastRun: "10 mins ago", nextRun: "50 mins", type: "RSS" },
  { name: "OFSI Sanctions", status: "Online", lastRun: "1h ago", nextRun: "23h", type: "CSV" },
  { name: "SEC EDGAR", status: "Degraded", lastRun: "Failed", nextRun: "10 mins", type: "API" },
  { name: "BAT IR", status: "Online", lastRun: "2h ago", nextRun: "2h", type: "HTML" },
  { name: "PMI IR", status: "Online", lastRun: "2h ago", nextRun: "2h", type: "HTML" },
];

// --- COMPONENTS ---

const Card = ({ children, className = "" }) => (
  <div className={`bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-sm ${className}`}>
    {children}
  </div>
);

const Badge = ({ type, text }) => {
  const colors = {
    red: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    amber: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
    green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
    blue: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    gray: "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300",
  };
  
  let color = colors.gray;
  if (text === "H" || text === "Red" || (typeof text === 'number' && text >= 4)) color = colors.red;
  else if (text === "M" || text === "Amber" || (typeof text === 'number' && text === 3)) color = colors.amber;
  else if (text === "L" || text === "Green" || (typeof text === 'number' && text <= 2)) color = colors.green;
  else if (type === "risk") color = colors.blue;

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${color}`}>
      {text}
    </span>
  );
};

// --- MAIN APP ---

export default function CPOIntelligence() {
  const [view, setView] = useState('dashboard'); // dashboard, watchlist, sources, admin
  const [watchlist, setWatchlist] = useState(INITIAL_WATCHLIST.suppliers);
  const [lastUpdated, setLastUpdated] = useState(new Date().toISOString());
  const [darkMode, setDarkMode] = useState(false);

  // Derived Day RAG
  const dayRag = useMemo(() => {
    const hasRed = MOCK_SIGNALS.some(s => s.impact >= 4 && s.urgency === "H");
    const score = MOCK_SIGNALS.reduce((acc, s) => acc + s.impact, 0);
    if (hasRed) return { color: "Red", text: "CRITICAL: Cyber/Supply Risk detected." };
    if (score >= 6) return { color: "Amber", text: "MONITOR: Multiple mid-level material events." };
    return { color: "Green", text: "STABLE: No immediate disruptions." };
  }, []);

  const exportCSV = () => {
    const headers = ["Supplier,Category,Latest Signal,Risk Type,ETA Impact,Owner,Next Step,Link,RAG,Updated(UTC)"];
    const rows = watchlist.map(w => 
      `"${w.name}","${w.category}","${w.latestSignal}","${w.riskType}",${w.etaImpact},"${w.owner}","${w.nextStep}","${w.link}","${w.rag}","${w.updatedUtc}"`
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "cpo_watchlist_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- VIEWS ---

  const DashboardView = () => (
    <div className="space-y-4 h-full overflow-y-auto pb-20">
      {/* Top Row: Day Status & Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
           <Card className={`px-4 py-2 flex items-center space-x-3 border-l-4 ${dayRag.color === 'Red' ? 'border-l-red-500' : dayRag.color === 'Amber' ? 'border-l-amber-500' : 'border-l-emerald-500'}`}>
             <div className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">Day Status</div>
             <Badge text={dayRag.color} />
             <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{dayRag.text}</span>
           </Card>
        </div>
        <div className="flex space-x-2">
           <button onClick={() => window.print()} className="flex items-center space-x-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 rounded text-xs font-medium text-slate-700 dark:text-slate-200 transition">
             <Download size={14} />
             <span>Save View</span>
           </button>
        </div>
      </div>

      {/* Top Signals */}
      <Card className="overflow-hidden">
        <div className="bg-slate-50 dark:bg-slate-900 px-4 py-2 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center text-sm">
            <Activity size={16} className="mr-2 text-blue-500" /> Top 5 Signals (Prioritized)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Entity/Topic</th>
                <th className="px-4 py-2">Event</th>
                <th className="px-4 py-2">Impact</th>
                <th className="px-4 py-2">Urg.</th>
                <th className="px-4 py-2">Conf.</th>
                <th className="px-4 py-2">Risk Type</th>
                <th className="px-4 py-2">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {MOCK_SIGNALS.map(s => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                  <td className="px-4 py-2 font-medium text-slate-900 dark:text-slate-100">{s.entity}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300 max-w-xs truncate" title={s.event}>{s.event}</td>
                  <td className="px-4 py-2"><Badge text={s.impact} /></td>
                  <td className="px-4 py-2"><Badge text={s.urgency} /></td>
                  <td className="px-4 py-2 text-slate-500">{s.confidence}%</td>
                  <td className="px-4 py-2"><Badge type="risk" text={s.riskType} /></td>
                  <td className="px-4 py-2"><a href={s.link} className="text-blue-600 hover:underline">Link</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Macro */}
        <Card className="flex flex-col">
          <div className="bg-slate-50 dark:bg-slate-900 px-4 py-2 border-b border-slate-200 dark:border-slate-700">
             <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center text-sm">
               <Globe size={16} className="mr-2 text-purple-500" /> Macro Intelligence
             </h3>
          </div>
          <div className="p-4 flex-1 space-y-3">
             {MOCK_MACRO.map((m, i) => (
               <div key={i} className="flex items-start space-x-3">
                 <span className="shrink-0 w-8 text-xs font-bold text-slate-400 mt-0.5">{m.region}</span>
                 <div className="text-sm text-slate-700 dark:text-slate-300">
                   {m.text} <span className="text-xs text-slate-400 ml-1">({m.source})</span>
                 </div>
               </div>
             ))}
          </div>
        </Card>

        {/* Peers */}
        <Card className="flex flex-col">
           <div className="bg-slate-50 dark:bg-slate-900 px-4 py-2 border-b border-slate-200 dark:border-slate-700">
             <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center text-sm">
               <Users size={16} className="mr-2 text-indigo-500" /> Peer Activity
             </h3>
          </div>
          <div className="p-4 flex-1 space-y-3">
            {MOCK_PEERS.map((p, i) => (
              <div key={i} className="flex items-start space-x-3">
                 <span className="shrink-0 w-16 text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">{p.name}</span>
                 <div className="text-sm text-slate-600 dark:text-slate-400 leading-tight">
                   {p.text} <span className="text-xs text-slate-400 block mt-1">{p.time}</span>
                 </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  const WatchlistView = () => (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Supplier Watchlist</h2>
        <div className="flex space-x-2">
          <button onClick={exportCSV} className="flex items-center space-x-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 rounded text-xs font-medium text-slate-700 dark:text-slate-200">
             <Download size={14} />
             <span>Export CSV</span>
          </button>
           <button className="flex items-center space-x-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-xs font-medium text-white">
             <span>+ Add Supplier</span>
          </button>
        </div>
      </div>
      
      <Card className="flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1">
           <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-4 py-3 border-b dark:border-slate-700">Supplier</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">Category</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">Latest Signal</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">Risk</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">Imp.</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">Owner</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">RAG</th>
                <th className="px-4 py-3 border-b dark:border-slate-700">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {watchlist.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 group cursor-pointer">
                  <td className="px-4 py-2 font-medium text-slate-900 dark:text-slate-100">{w.name}</td>
                  <td className="px-4 py-2 text-slate-500 text-xs">{w.category}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300 max-w-xs truncate group-hover:whitespace-normal group-hover:overflow-visible group-hover:bg-white group-hover:absolute group-hover:shadow-lg group-hover:z-20 group-hover:rounded group-hover:border group-hover:border-slate-200">
                    {w.latestSignal}
                  </td>
                  <td className="px-4 py-2"><Badge type="risk" text={w.riskType} /></td>
                  <td className="px-4 py-2"><Badge text={w.etaImpact} /></td>
                  <td className="px-4 py-2 text-slate-500">{w.owner}</td>
                  <td className="px-4 py-2"><Badge text={w.rag} /></td>
                  <td className="px-4 py-2 text-xs text-slate-400 font-mono">{w.updatedUtc.split("T")[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const SourcesView = () => (
    <div className="h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Intelligence Sources & Status</h2>
        <button className="flex items-center space-x-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-medium transition">
           <RefreshCw size={14} />
           <span>Force Refresh All</span>
        </button>
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500">
             <tr>
               <th className="px-6 py-3">Source Name</th>
               <th className="px-6 py-3">Type</th>
               <th className="px-6 py-3">Status</th>
               <th className="px-6 py-3">Last Run</th>
               <th className="px-6 py-3">Next Run</th>
             </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
             {MOCK_SOURCES.map((s, i) => (
               <tr key={i}>
                 <td className="px-6 py-3 font-medium text-slate-800 dark:text-slate-200">{s.name}</td>
                 <td className="px-6 py-3"><span className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">{s.type}</span></td>
                 <td className="px-6 py-3">
                   <span className={`flex items-center space-x-2 ${s.status === 'Online' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {s.status === 'Online' ? <CheckCircle size={14}/> : <AlertCircle size={14}/>}
                      <span>{s.status}</span>
                   </span>
                 </td>
                 <td className="px-6 py-3 text-slate-500">{s.lastRun}</td>
                 <td className="px-6 py-3 text-slate-400">{s.nextRun}</td>
               </tr>
             ))}
          </tbody>
        </table>
      </Card>
      <div className="mt-4 text-xs text-slate-500 p-4 border border-dashed border-slate-300 rounded">
        <strong>Note:</strong> Sources are restricted to Free/Official endpoints (Gov, IR, Regulators). Paywalled content (Bloomberg, FT) is automatically skipped by the fetcher logic.
      </div>
    </div>
  );

  const AdminView = () => (
    <div className="max-w-2xl mx-auto">
       <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-6">System Administration</h2>
       
       <div className="space-y-6">
         <Card className="p-6">
           <h3 className="font-medium text-slate-800 dark:text-slate-200 mb-4 flex items-center"><Settings size={16} className="mr-2"/> Configuration</h3>
           <div className="space-y-4">
             <div className="flex items-center justify-between">
               <span className="text-sm text-slate-600 dark:text-slate-400">Run Frequency (Cron)</span>
               <select className="bg-slate-50 border border-slate-200 rounded text-sm p-1">
                 <option>Hourly (06:00-18:00)</option>
                 <option>Every 4 Hours</option>
                 <option>Daily (08:00)</option>
               </select>
             </div>
             <div className="flex items-center justify-between">
               <span className="text-sm text-slate-600 dark:text-slate-400">Impact Threshold (Alerting)</span>
               <input type="number" className="w-16 border border-slate-200 rounded p-1 text-sm" defaultValue={4} />
             </div>
             <div className="flex items-center justify-between">
               <span className="text-sm text-slate-600 dark:text-slate-400">Auth Rotation</span>
               <button className="text-xs text-blue-600 hover:underline">Rotate API Keys</button>
             </div>
           </div>
         </Card>

         <Card className="p-6 border-l-4 border-l-amber-500">
            <h3 className="font-medium text-slate-800 dark:text-slate-200 mb-4 flex items-center"><Lock size={16} className="mr-2"/> Security Context</h3>
            <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
              <p>Currently running as: <span className="font-mono bg-slate-100 px-1">BASIC_AUTH_USER</span></p>
              <p>IP Allowlist: <span className="font-mono text-emerald-600">Enabled (Corporate VPN)</span></p>
              <p>Last Login: <span className="font-mono">Today, 08:05 UTC</span></p>
            </div>
         </Card>
       </div>
    </div>
  );

  return (
    <div className={`h-screen flex flex-col ${darkMode ? 'dark' : ''}`}>
      <div className="bg-slate-100 dark:bg-slate-900 min-h-screen text-slate-900 dark:text-slate-100 font-sans">
        {/* Navbar */}
        <nav className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-2.5 flex justify-between items-center shrink-0">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <Shield className="text-blue-600" size={20} />
              <span className="font-bold text-lg tracking-tight">CPO<span className="font-light text-slate-500">Intel</span></span>
            </div>
            <div className="hidden md:flex space-x-1">
               <button onClick={() => setView('dashboard')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === 'dashboard' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-700'}`}>Dashboard</button>
               <button onClick={() => setView('watchlist')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === 'watchlist' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-700'}`}>Watchlist</button>
               <button onClick={() => setView('sources')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === 'sources' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-700'}`}>Sources</button>
            </div>
          </div>
          <div className="flex items-center space-x-4">
             <div className="hidden md:block text-xs text-right text-slate-500">
               <div className="font-medium">Last Sync</div>
               <div>{lastUpdated.split("T")[0]} 08:00 UTC</div>
             </div>
             <button onClick={() => setView('admin')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
               <Settings size={18} />
             </button>
             <button onClick={() => setDarkMode(!darkMode)} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300">
               {darkMode ? "☀" : "☾"}
             </button>
          </div>
        </nav>

        {/* Content */}
        <main className="p-4 h-[calc(100vh-60px)] overflow-hidden">
          <div className="max-w-[1600px] mx-auto h-full">
            {view === 'dashboard' && <DashboardView />}
            {view === 'watchlist' && <WatchlistView />}
            {view === 'sources' && <SourcesView />}
            {view === 'admin' && <AdminView />}
          </div>
        </main>
      </div>
    </div>
  );
}