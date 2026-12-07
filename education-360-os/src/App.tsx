import { useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BookOpen, Building2, CalendarDays,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Command, CreditCard, GraduationCap,
  LayoutDashboard, LifeBuoy, Menu, MessageSquare, MoreHorizontal, Plus, Search, Settings2,
  ShieldCheck, Sparkles, Users, Wallet, X, ClipboardCheck, UserRoundSearch, ChartNoAxesCombined,
  PanelLeftClose, PanelLeft, Globe2, LockKeyhole
} from "lucide-react";

type ModuleKey = "Overview" | "Institutes" | "Students" | "Admissions" | "Finance" | "Attendance" | "Assessments" | "Communication" | "Reports" | "Settings";
const modules: {name: ModuleKey; desc:string; icon: typeof Users; group:string}[] = [
  {name:"Overview",desc:"Institute operations at a glance",icon:LayoutDashboard,group:"Workspace"},
  {name:"Institutes",desc:"Tenants, branches and onboarding",icon:Building2,group:"Platform"},
  {name:"Students",desc:"Student Master and 360 profiles",icon:GraduationCap,group:"Academics"},
  {name:"Admissions",desc:"Enquiries, counselling and admissions",icon:UserRoundSearch,group:"Academics"},
  {name:"Finance",desc:"Fee catalogue, instalments and receipts",icon:Wallet,group:"Operations"},
  {name:"Attendance",desc:"Student and staff attendance",icon:CalendarDays,group:"Operations"},
  {name:"Assessments",desc:"Tests, marks and academic progress",icon:ClipboardCheck,group:"Academics"},
  {name:"Communication",desc:"Parent messaging and announcements",icon:MessageSquare,group:"Engagement"},
  {name:"Reports",desc:"Operational and academic insights",icon:ChartNoAxesCombined,group:"Insights"},
  {name:"Settings",desc:"Branding, roles and integrations",icon:Settings2,group:"Administration"}
];
const quick = [
  {label:"Add institute",desc:"Create a new tenant workspace",icon:Building2,area:"Institutes"},
  {label:"Register student",desc:"Create a permanent student identity",icon:GraduationCap,area:"Students"},
  {label:"Create admission",desc:"Start an enquiry or admission",icon:UserRoundSearch,area:"Admissions"},
  {label:"Record payment",desc:"Open the fee collection workspace",icon:CreditCard,area:"Finance"}
];
function App(){
 const [active,setActive]=useState<ModuleKey>("Overview");
 const [collapsed,setCollapsed]=useState(false);
 const [mobileOpen,setMobileOpen]=useState(false);
 const [search,setSearch]=useState("");
 const [showTenant,setShowTenant]=useState(false);
 const [notice,setNotice]=useState("This is the development foundation. Connect a staging database to activate live records.");
 const groups=[...new Set(modules.map(m=>m.group))];
 const activeModule=modules.find(m=>m.name===active)!;
 const select=(name:string)=>{setActive(name as ModuleKey);setMobileOpen(false)};
 return <div className="app-shell">
  {mobileOpen&&<button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
  <aside className={`sidebar ${collapsed?"collapsed":""} ${mobileOpen?"mobile-open":""}`}>
   <div className="brand"><div className="brand-mark"><Command size={21}/></div>{!collapsed&&<div className="brand-copy"><strong>Education<span>360</span></strong><small>OPERATING SYSTEM</small></div>}<button className="icon-btn collapse-btn" onClick={()=>setCollapsed(!collapsed)} title="Toggle sidebar">{collapsed?<PanelLeft size={18}/>:<PanelLeftClose size={18}/>}</button></div>
   <button className="tenant-switch" onClick={()=>setShowTenant(!showTenant)}><div className="tenant-avatar">E</div>{!collapsed&&<><div className="tenant-copy"><b>Platform workspace</b><small>Development environment</small></div><ChevronDown size={16}/></>}</button>
   {showTenant&&!collapsed&&<div className="tenant-pop"><b>Workspace selector</b><p>No institute tenant is connected yet.</p><span>Tenant provisioning will be enabled after the secure database foundation is configured.</span></div>}
   <div className="nav-scroll">{groups.map(group=><div className="nav-group" key={group}><div className="nav-label">{!collapsed&&group}</div>{modules.filter(m=>m.group===group).map(m=>{const Icon=m.icon;return <button key={m.name} title={collapsed?m.name:undefined} className={`nav-item ${active===m.name?"active":""}`} onClick={()=>select(m.name)}><Icon size={18}/>{!collapsed&&<span>{m.name}</span>}{!collapsed&&m.name==="Institutes"&&<span className="nav-tag">NEW</span>}</button>})}</div>)}</div>
   <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={17}/>{!collapsed&&<span>Tenant isolation first</span>}</div><button className="nav-item" onClick={()=>setNotice("Help centre and product documentation will be added during the foundation phase.")}><CircleHelp size={18}/>{!collapsed&&<span>Help & support</span>}</button><div className="user-mini"><div className="user-avatar">SJ</div>{!collapsed&&<div><b>Platform owner</b><small>Super administrator</small></div>}{!collapsed&&<MoreHorizontal size={18}/>}</div></div>
  </aside>
  <main className="main-area">
   <header className="topbar"><div className="top-left"><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><div className="crumb"><span>Workspace</span><ChevronRight size={14}/><b>{active}</b></div></div><div className="top-actions"><div className="global-search"><Search size={16}/><input placeholder="Search anything..." value={search} onChange={e=>setSearch(e.target.value)}/><kbd>⌘ K</kbd></div><button className="icon-btn notification" onClick={()=>setNotice("You are all caught up. Notifications will appear here once enabled.")}><Bell size={18}/><i/></button><div className="top-divider"/><div className="profile-chip"><div className="user-avatar">SJ</div><div><b>Owner</b><small>Platform admin</small></div><ChevronDown size={15}/></div></div></header>
   <div className="content">
    <div className="welcome-row"><div><div className="eyebrow"><span className="pulse"/> SAAS CONTROL CENTRE <span className="env-pill">STAGING FOUNDATION</span></div><h1>{active==="Overview"?"Good afternoon.":active}</h1><p>{active==="Overview"?"Your education management platform starts here. Build, configure and scale every institute from one secure workspace.":activeModule.desc}</p></div><div className="date-pill"><CalendarDays size={16}/> Monday, 7 December 2026</div></div>
    {notice&&<div className="notice"><ShieldCheck size={17}/><span>{notice}</span><button onClick={()=>setNotice("")}><X size={16}/></button></div>}
    {active==="Overview"?<>
      <section className="hero-panel"><div className="hero-content"><div className="hero-kicker"><Sparkles size={15}/> BUILT FOR EVERY LEARNING BUSINESS</div><h2>One platform.<br/><em>Every institute.</em></h2><p>Manage students, admissions, finance and academic outcomes with a connected education operating system designed to grow with you.</p><div className="hero-actions"><button className="primary-btn" onClick={()=>select("Institutes")}><Plus size={17}/> Set up first institute</button><button className="secondary-btn" onClick={()=>select("Settings")}>Explore platform settings <ArrowUpRight size={16}/></button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><GraduationCap size={42}/></div><div className="float-card float-top"><span className="float-icon violet"><Building2 size={17}/></span><div><b>Multi-tenant</b><small>Ready architecture</small></div><span className="tiny-check">✓</span></div><div className="float-card float-bottom"><span className="float-icon mint"><ShieldCheck size={17}/></span><div><b>Secure by design</b><small>RLS-first foundation</small></div><span className="tiny-check">✓</span></div><div className="art-dot dot-a"/><div className="art-dot dot-b"/></div><div className="hero-watermark">360</div></section>
      <div className="section-head"><div><h3>Platform foundation</h3><p>Core capabilities being prepared for your first institute</p></div><span className="section-meta">PHASE 1 · FOUNDATION</span></div>
      <section className="metric-grid"><div className="metric-card"><div className="metric-top"><span>Tenant architecture</span><span className="metric-icon lavender"><Globe2 size={18}/></span></div><b>In setup</b><small>Isolated institute workspaces</small><div className="metric-foot"><span className="status-dot amber"/> Schema and RLS design</div></div><div className="metric-card"><div className="metric-top"><span>Identity & access</span><span className="metric-icon blue"><LockKeyhole size={18}/></span></div><b>In setup</b><small>Central users and memberships</small><div className="metric-foot"><span className="status-dot amber"/> Role model planned</div></div><div className="metric-card"><div className="metric-top"><span>Institute onboarding</span><span className="metric-icon mint"><Building2 size={18}/></span></div><b>Not connected</b><small>Provision tenants and branches</small><div className="metric-foot"><span className="status-dot gray"/> Awaiting staging database</div></div><div className="metric-card"><div className="metric-top"><span>Product modules</span><span className="metric-icon peach"><BookOpen size={18}/></span></div><b>10 workspaces</b><small>Modular product navigation</small><div className="metric-foot"><span className="status-dot green"/> Foundation UI scaffolded</div></div></section>
      <div className="two-col"><section className="panel quick-panel"><div className="panel-head"><div><h3>Quick actions</h3><p>Start with the essential setup tasks</p></div><span className="panel-icon"><Sparkles size={17}/></span></div><div className="quick-grid">{quick.map(q=>{const Icon=q.icon;return <button className="quick-action" key={q.label} onClick={()=>select(q.area)}><span className="quick-icon"><Icon size={19}/></span><span><b>{q.label}</b><small>{q.desc}</small></span><ArrowUpRight size={16}/></button>})}</div></section><section className="panel journey-panel"><div className="panel-head"><div><h3>Getting started</h3><p>Foundation milestones</p></div><span className="progress-label">0 / 5 complete</span></div><div className="journey-list">{["Create staging database and tenant schema","Configure platform owner authentication","Build institute onboarding and branch setup","Implement Student Master and permanent IDs","Connect admission and fee workflows"].map((item,i)=><div className="journey-item" key={item}><span className="journey-number">{String(i+1).padStart(2,"0")}</span><span>{item}</span><span className="journey-state">Planned</span></div>)}</div></section></div>
      <section className="panel modules-panel"><div className="panel-head"><div><h3>Explore workspaces</h3><p>Each module will have its own focused operating area</p></div><button className="text-btn" onClick={()=>select("Settings")}>Manage modules <ArrowUpRight size={15}/></button></div><div className="module-grid">{modules.filter(m=>m.name!=="Overview").map(m=>{const Icon=m.icon;return <button className="module-tile" key={m.name} onClick={()=>select(m.name)}><span className="module-icon"><Icon size={19}/></span><b>{m.name}</b><small>{m.desc}</small><ChevronRight size={16}/></button>})}</div></section>
      <footer className="footer"><span>Education 360 OS <b>·</b> Product foundation v0.1</span><span><ShieldCheck size={14}/> Secure multi-tenant architecture in progress</span></footer>
    </>:<section className="module-placeholder panel"><div className="placeholder-icon"><activeModule.icon size={27}/></div><span className="section-meta">WORKSPACE FOUNDATION</span><h2>{active}</h2><p>{activeModule.desc}. This workspace is mapped in the product navigation and will be implemented against the shared tenant-aware data model.</p><div className="placeholder-callout"><Activity size={18}/><span>No live records are connected. Configure the staging database and permissions before enabling data entry.</span></div><button className="primary-btn" onClick={()=>select("Overview")}><ChevronLeft size={17}/> Back to overview</button></section>}
   </div>
  </main>
 </div>
}
export default App;
