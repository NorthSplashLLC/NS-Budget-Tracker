import React, { useMemo, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  PieChart, Pie, Cell
} from 'recharts';
import {
  LayoutDashboard, WalletCards, Landmark, ArrowDownCircle, ArrowUpCircle,
  Target, PiggyBank, CalendarDays, CreditCard, BarChart3, Settings, Plus,
  Trash2, Pencil, Search, Download, Upload, Menu, X, MoonStar, Sparkles,
  ChevronRight, Receipt, Repeat2, ShieldCheck, CircleDollarSign, Banknote,
  Save, RotateCcw
} from 'lucide-react';
import { format } from 'date-fns';
import './styles.css';

const STORAGE_KEY = 'nocturne-finance-v1';
const uid = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const money = (value, currency='USD') => new Intl.NumberFormat('en-US', {style:'currency', currency, maximumFractionDigits:2}).format(Number(value||0));
const parseAmt = v => Number(String(v ?? '').replace(/[^0-9.-]/g,'')) || 0;

const blankState = {
  profile: { name:'', currency:'USD', monthlyStartDay:'1' },
  accounts: [],
  income: [],
  expenses: [],
  budgets: [],
  goals: [],
  debts: [],
  subscriptions: [],
  transactions: [],
  notes: ''
};

function usePersistentState(){
  const [data,setData] = useState(()=>{
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || blankState; }
    catch { return blankState; }
  });
  useEffect(()=>localStorage.setItem(STORAGE_KEY, JSON.stringify(data)),[data]);
  return [data,setData];
}

const nav = [
  ['Dashboard', LayoutDashboard], ['Transactions', Receipt], ['Accounts', Landmark],
  ['Income', ArrowDownCircle], ['Expenses', ArrowUpCircle], ['Budgets', WalletCards],
  ['Savings Goals', Target], ['Debt', CreditCard], ['Subscriptions', Repeat2],
  ['Calendar', CalendarDays], ['Reports', BarChart3], ['Settings', Settings]
];

function App(){
  const [data,setData] = usePersistentState();
  const [view,setView] = useState('Dashboard');
  const [mobile,setMobile] = useState(false);
  const [query,setQuery] = useState('');
  const currency = data.profile.currency || 'USD';

  const totals = useMemo(()=>{
    const account = data.accounts.reduce((s,a)=>s+parseAmt(a.balance),0);
    const income = data.income.reduce((s,a)=>s+parseAmt(a.amount),0);
    const expenses = data.expenses.reduce((s,a)=>s+parseAmt(a.amount),0);
    const debt = data.debts.reduce((s,a)=>s+parseAmt(a.balance),0);
    const goalsSaved = data.goals.reduce((s,a)=>s+parseAmt(a.saved),0);
    return {account,income,expenses,debt,goalsSaved,netWorth:account-debt,surplus:income-expenses};
  },[data]);

  const chartData = useMemo(()=>{
    const map = {};
    data.transactions.forEach(t=>{
      if(!t.date) return;
      const key=t.date.slice(0,7);
      map[key] ||= {month:key,income:0,expense:0};
      if(t.type==='income') map[key].income += parseAmt(t.amount);
      else map[key].expense += parseAmt(t.amount);
    });
    return Object.values(map).sort((a,b)=>a.month.localeCompare(b.month)).slice(-8);
  },[data.transactions]);

  const updateCollection = (key, next) => setData(d=>({...d,[key]:next}));
  const addRow = (key, row) => updateCollection(key,[...data[key],{id:uid(),...row}]);
  const updateRow = (key,id,patch) => updateCollection(key,data[key].map(x=>x.id===id?{...x,...patch}:x));
  const deleteRow = (key,id) => updateCollection(key,data[key].filter(x=>x.id!==id));

  const render = () => {
    const common={data,currency,addRow,updateRow,deleteRow,setData};
    switch(view){
      case 'Dashboard': return <Dashboard {...common} totals={totals} chartData={chartData}/>;
      case 'Transactions': return <Transactions {...common} query={query} setQuery={setQuery}/>;
      case 'Accounts': return <Accounts {...common}/>;
      case 'Income': return <Income {...common}/>;
      case 'Expenses': return <Expenses {...common}/>;
      case 'Budgets': return <Budgets {...common}/>;
      case 'Savings Goals': return <Goals {...common}/>;
      case 'Debt': return <Debts {...common}/>;
      case 'Subscriptions': return <Subscriptions {...common}/>;
      case 'Calendar': return <CalendarView {...common}/>;
      case 'Reports': return <Reports {...common} totals={totals} chartData={chartData}/>;
      case 'Settings': return <SettingsView {...common}/>;
      default: return null;
    }
  };

  return <div className="app-shell">
    <aside className={`sidebar ${mobile?'open':''}`}>
      <div className="brand"><div className="brand-mark"><MoonStar size={20}/></div><div><strong>NOCTURNE</strong><span>personal finance</span></div></div>
      <button className="close-mobile" onClick={()=>setMobile(false)}><X/></button>
      <nav>{nav.map(([label,Icon])=><button key={label} className={view===label?'active':''} onClick={()=>{setView(label);setMobile(false)}}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="side-note"><ShieldCheck size={18}/><p>Your data stays in this browser unless you export it.</p></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <button className="menu-btn" onClick={()=>setMobile(true)}><Menu/></button>
        <div><p className="eyebrow">YOUR MONEY, IN FOCUS</p><h1>{view}</h1></div>
        <div className="top-actions"><div className="date-pill">{format(new Date(),'MMM d, yyyy')}</div></div>
      </header>
      {render()}
    </main>
  </div>
}

function Dashboard({data,currency,totals,chartData}){
  const cards=[
    ['Cash & accounts',totals.account,Landmark],['Income',totals.income,ArrowDownCircle],
    ['Expenses',totals.expenses,ArrowUpCircle],['Net worth',totals.netWorth,Sparkles]
  ];
  const budgetUsed=data.budgets.map(b=>({...b,used:data.expenses.filter(e=>e.category===b.category).reduce((s,e)=>s+parseAmt(e.amount),0)}));
  return <div className="page dashboard-page">
    <section className="hero aesthetic-card">
      <div className="hero-copy"><p className="eyebrow">BUILD QUIETLY. GROW DELIBERATELY.</p><h2>{data.profile.name?`${data.profile.name}'s financial command center`:'Your financial command center'}</h2><p>Track every dollar, shape your goals, and keep the full picture in one place.</p></div>
      <div className="hero-stat"><span>Available surplus</span><strong>{money(totals.surplus,currency)}</strong><small>Based on entered income and expenses</small></div>
    </section>
    <section className="stat-grid">{cards.map(([label,val,Icon])=><article className="stat-card" key={label}><div className="icon-box"><Icon size={18}/></div><span>{label}</span><strong>{money(val,currency)}</strong></article>)}</section>
    <section className="grid-2">
      <article className="panel"><div className="panel-head"><div><p className="eyebrow">CASH FLOW</p><h3>Income vs spending</h3></div></div><div className="chart-wrap">{chartData.length?<ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" opacity={0.15}/><XAxis dataKey="month"/><YAxis/><Tooltip formatter={v=>money(v,currency)}/><Area type="monotone" dataKey="income" fillOpacity={0.15}/><Area type="monotone" dataKey="expense" fillOpacity={0.12}/></AreaChart></ResponsiveContainer>:<Empty text="Add transactions to reveal your cash-flow trend."/>}</div></article>
      <article className="panel background-city"><div className="overlay"></div><div className="panel-content"><p className="eyebrow">SAVINGS</p><h3>Goals in motion</h3>{data.goals.length?data.goals.slice(0,4).map(g=><Progress key={g.id} label={g.name||'Unnamed goal'} value={parseAmt(g.saved)} max={parseAmt(g.target)} currency={currency}/>):<Empty text="Create a savings goal and watch it grow here."/>}</div></article>
    </section>
    <section className="grid-2">
      <article className="panel"><div className="panel-head"><div><p className="eyebrow">BUDGETS</p><h3>Category limits</h3></div></div>{budgetUsed.length?budgetUsed.slice(0,5).map(b=><Progress key={b.id} label={b.category||'Unnamed budget'} value={b.used} max={parseAmt(b.limit)} currency={currency}/>):<Empty text="Add a budget to compare spending against your limits."/>}</article>
      <article className="panel moon-panel"><div className="moon-copy"><p className="eyebrow">NET WORTH</p><h3>{money(totals.netWorth,currency)}</h3><p>Accounts minus debt. Update account balances and debt balances whenever they change.</p></div></article>
    </section>
  </div>
}

function Transactions({data,currency,addRow,updateRow,deleteRow,query,setQuery}){
  const filtered=data.transactions.filter(t=>Object.values(t).join(' ').toLowerCase().includes(query.toLowerCase()));
  return <CrudPage title="Transactions" subtitle="Log income, spending, transfers, and adjustments." addLabel="Add transaction" onAdd={()=>addRow('transactions',{date:'',description:'',category:'',type:'expense',amount:'',account:''})}>
    <div className="toolbar"><div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions..."/></div></div>
    <EditableTable rows={filtered} currency={currency} fields={[
      ['date','Date','date'],['description','Description','text'],['category','Category','text'],['type','Type','select',['expense','income','transfer']],['amount','Amount','number'],['account','Account','text']
    ]} onUpdate={(id,p)=>updateRow('transactions',id,p)} onDelete={id=>deleteRow('transactions',id)}/>
  </CrudPage>
}

function Accounts({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Accounts" subtitle="Checking, savings, cash, investments, or anything else you want to track." addLabel="Add account" onAdd={()=>addRow('accounts',{name:'',type:'Checking',balance:'',institution:''})}><EditableTable rows={data.accounts} currency={currency} fields={[["name","Account","text"],["type","Type","select",['Checking','Savings','Cash','Investment','Other']],["balance","Balance","number"],["institution","Institution","text"]]} onUpdate={(id,p)=>updateRow('accounts',id,p)} onDelete={id=>deleteRow('accounts',id)}/></CrudPage>}
function Income({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Income" subtitle="Track every recurring or one-time source of income." addLabel="Add income" onAdd={()=>addRow('income',{name:'',amount:'',frequency:'Monthly',nextDate:''})}><EditableTable rows={data.income} currency={currency} fields={[["name","Source","text"],["amount","Amount","number"],["frequency","Frequency","select",['Weekly','Biweekly','Semimonthly','Monthly','Yearly','One-time']],["nextDate","Next pay date","date"]]} onUpdate={(id,p)=>updateRow('income',id,p)} onDelete={id=>deleteRow('income',id)}/></CrudPage>}
function Expenses({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Expenses" subtitle="Keep recurring bills and planned essentials separate from transactions." addLabel="Add expense" onAdd={()=>addRow('expenses',{name:'',category:'',amount:'',frequency:'Monthly',dueDate:''})}><EditableTable rows={data.expenses} currency={currency} fields={[["name","Expense","text"],["category","Category","text"],["amount","Amount","number"],["frequency","Frequency","select",['Weekly','Biweekly','Monthly','Quarterly','Yearly','One-time']],["dueDate","Due date","date"]]} onUpdate={(id,p)=>updateRow('expenses',id,p)} onDelete={id=>deleteRow('expenses',id)}/></CrudPage>}
function Budgets({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Budgets" subtitle="Set category limits and compare them with your entered expenses." addLabel="Add budget" onAdd={()=>addRow('budgets',{category:'',limit:'',period:'Monthly'})}><EditableTable rows={data.budgets} currency={currency} fields={[["category","Category","text"],["limit","Limit","number"],["period","Period","select",['Weekly','Monthly','Yearly']]]} onUpdate={(id,p)=>updateRow('budgets',id,p)} onDelete={id=>deleteRow('budgets',id)}/></CrudPage>}
function Goals({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Savings Goals" subtitle="Create sinking funds, emergency funds, purchases, trips, or long-term goals." addLabel="Add goal" onAdd={()=>addRow('goals',{name:'',target:'',saved:'',deadline:''})}><div className="goal-grid">{data.goals.length?data.goals.map(g=><GoalCard key={g.id} g={g} currency={currency} onUpdate={p=>updateRow('goals',g.id,p)} onDelete={()=>deleteRow('goals',g.id)}/>):<Empty text="No goals yet. Create one when you're ready."/>}</div></CrudPage>}
function Debts({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Debt" subtitle="Track balances, rates, and minimum payments." addLabel="Add debt" onAdd={()=>addRow('debts',{name:'',balance:'',apr:'',minimum:'',dueDate:''})}><EditableTable rows={data.debts} currency={currency} fields={[["name","Debt","text"],["balance","Balance","number"],["apr","APR %","number"],["minimum","Minimum payment","number"],["dueDate","Due date","date"]]} onUpdate={(id,p)=>updateRow('debts',id,p)} onDelete={id=>deleteRow('debts',id)}/></CrudPage>}
function Subscriptions({data,currency,addRow,updateRow,deleteRow}){return <CrudPage title="Subscriptions" subtitle="Keep recurring memberships and services visible." addLabel="Add subscription" onAdd={()=>addRow('subscriptions',{name:'',amount:'',cycle:'Monthly',nextDate:''})}><EditableTable rows={data.subscriptions} currency={currency} fields={[["name","Subscription","text"],["amount","Amount","number"],["cycle","Cycle","select",['Weekly','Monthly','Quarterly','Yearly']],["nextDate","Next charge","date"]]} onUpdate={(id,p)=>updateRow('subscriptions',id,p)} onDelete={id=>deleteRow('subscriptions',id)}/></CrudPage>}

function CalendarView({data,currency}){
  const items=[...data.income.map(x=>({...x,date:x.nextDate,label:x.name,type:'Income'})),...data.expenses.map(x=>({...x,date:x.dueDate,label:x.name,type:'Expense'})),...data.subscriptions.map(x=>({...x,date:x.nextDate,label:x.name,type:'Subscription'}))].filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date));
  return <div className="page"><section className="aesthetic-card courtyard"><div className="overlay"></div><div className="panel-content"><p className="eyebrow">UPCOMING</p><h2>Financial calendar</h2><p>See paydays, bills, and subscriptions in one clean timeline.</p></div></section><section className="timeline">{items.length?items.map((x,i)=><article className="timeline-item" key={`${x.type}-${x.id}-${i}`}><div className="timeline-date">{format(new Date(`${x.date}T12:00:00`),'MMM d')}</div><div><strong>{x.label||x.type}</strong><span>{x.type}</span></div><b>{money(x.amount,currency)}</b></article>):<Empty text="Add dates to income, expenses, or subscriptions to build your calendar."/>}</section></div>
}

function Reports({data,currency,totals,chartData}){
  const categoryMap={}; data.expenses.forEach(e=>{categoryMap[e.category||'Uncategorized']=(categoryMap[e.category||'Uncategorized']||0)+parseAmt(e.amount)});
  const pie=Object.entries(categoryMap).map(([name,value])=>({name,value}));
  return <div className="page"><section className="stat-grid"><Mini title="Net worth" value={money(totals.netWorth,currency)}/><Mini title="Total income" value={money(totals.income,currency)}/><Mini title="Total expenses" value={money(totals.expenses,currency)}/><Mini title="Debt" value={money(totals.debt,currency)}/></section><section className="grid-2"><article className="panel"><h3>Cash flow history</h3><div className="chart-wrap">{chartData.length?<ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" opacity={0.15}/><XAxis dataKey="month"/><YAxis/><Tooltip formatter={v=>money(v,currency)}/><Area type="monotone" dataKey="income" fillOpacity={0.14}/><Area type="monotone" dataKey="expense" fillOpacity={0.1}/></AreaChart></ResponsiveContainer>:<Empty text="Transactions will populate this report."/>}</div></article><article className="panel"><h3>Expense mix</h3><div className="chart-wrap">{pie.length?<ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>{pie.map((_,i)=><Cell key={i}/>)}</Pie><Tooltip formatter={v=>money(v,currency)}/></PieChart></ResponsiveContainer>:<Empty text="Expense categories will populate this chart."/>}</div></article></section></div>
}

function SettingsView({data,setData}){
  const [status,setStatus]=useState('');
  const exportJson=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nocturne-finance-backup.json';a.click();URL.revokeObjectURL(a.href)};
  const exportCsv=()=>{const rows=[['date','description','category','type','amount','account'],...data.transactions.map(t=>[t.date,t.description,t.category,t.type,t.amount,t.account])]; const csv=rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n'); const blob=new Blob([csv],{type:'text/csv'}); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='transactions.csv';a.click();URL.revokeObjectURL(a.href)};
  const importJson=e=>{const f=e.target.files?.[0]; if(!f)return; const r=new FileReader();r.onload=()=>{try{setData(JSON.parse(r.result));setStatus('Backup imported.')}catch{setStatus('That file could not be imported.')}};r.readAsText(f)};
  const reset=()=>{if(confirm('Erase all saved finance data from this browser?'))setData(blankState)};
  return <div className="page"><section className="panel settings-panel"><div><p className="eyebrow">PROFILE</p><h3>Personalize the workspace</h3></div><div className="form-grid"><label>Name<input value={data.profile.name} onChange={e=>setData(d=>({...d,profile:{...d.profile,name:e.target.value}}))} placeholder="Your name"/></label><label>Currency<select value={data.profile.currency} onChange={e=>setData(d=>({...d,profile:{...d.profile,currency:e.target.value}}))}><option>USD</option><option>CAD</option><option>GBP</option><option>EUR</option></select></label></div></section><section className="panel"><p className="eyebrow">DATA</p><h3>Backup, export, or reset</h3><div className="action-row"><button className="primary" onClick={exportJson}><Download size={16}/> Export backup</button><button onClick={exportCsv}><Download size={16}/> Export transactions CSV</button><label className="file-btn"><Upload size={16}/> Import backup<input type="file" accept="application/json" onChange={importJson}/></label><button className="danger" onClick={reset}><RotateCcw size={16}/> Reset all data</button></div>{status&&<p className="status">{status}</p>}</section><section className="panel"><p className="eyebrow">NOTES</p><h3>Private money notes</h3><textarea value={data.notes} onChange={e=>setData(d=>({...d,notes:e.target.value}))} placeholder="Write goals, reminders, rules, or plans here..."/></section></div>
}

function CrudPage({title,subtitle,addLabel,onAdd,children}){return <div className="page"><section className="section-head"><div><p className="eyebrow">MANAGE</p><h2>{title}</h2><p>{subtitle}</p></div><button className="primary" onClick={onAdd}><Plus size={16}/>{addLabel}</button></section>{children}</div>}
function EditableTable({rows,fields,onUpdate,onDelete}){return <div className="table-card"><div className="table-scroll"><table><thead><tr>{fields.map(f=><th key={f[0]}>{f[1]}</th>)}<th></th></tr></thead><tbody>{rows.length?rows.map(r=><tr key={r.id}>{fields.map(([key,label,type,options])=><td key={key}>{type==='select'?<select value={r[key]||''} onChange={e=>onUpdate(r.id,{[key]:e.target.value})}>{options.map(o=><option key={o}>{o}</option>)}</select>:<input type={type} value={r[key]??''} placeholder={label} onChange={e=>onUpdate(r.id,{[key]:e.target.value})}/>}</td>)}<td><button className="icon-button danger-text" onClick={()=>onDelete(r.id)}><Trash2 size={16}/></button></td></tr>):<tr><td colSpan={fields.length+1}><Empty text="Nothing here yet. Add your first item."/></td></tr>}</tbody></table></div></div>}
function GoalCard({g,currency,onUpdate,onDelete}){const pct=parseAmt(g.target)?Math.min(100,(parseAmt(g.saved)/parseAmt(g.target))*100):0;return <article className="goal-card"><div className="goal-top"><Target/><button className="icon-button danger-text" onClick={onDelete}><Trash2 size={16}/></button></div><input className="goal-name" value={g.name} onChange={e=>onUpdate({name:e.target.value})} placeholder="Goal name"/><div className="goal-amounts"><label>Saved<input type="number" value={g.saved} onChange={e=>onUpdate({saved:e.target.value})} placeholder="0"/></label><label>Target<input type="number" value={g.target} onChange={e=>onUpdate({target:e.target.value})} placeholder="0"/></label></div><div className="progress"><i style={{width:`${pct}%`}}></i></div><div className="goal-footer"><span>{pct.toFixed(0)}%</span><input type="date" value={g.deadline} onChange={e=>onUpdate({deadline:e.target.value})}/></div></article>}
function Progress({label,value,max,currency}){const pct=max?Math.min(100,(value/max)*100):0;return <div className="progress-row"><div><span>{label}</span><b>{money(value,currency)} / {money(max,currency)}</b></div><div className="progress"><i style={{width:`${pct}%`}}></i></div></div>}
function Mini({title,value}){return <article className="stat-card"><span>{title}</span><strong>{value}</strong></article>}
function Empty({text}){return <div className="empty"><PiggyBank size={28}/><p>{text}</p></div>}

createRoot(document.getElementById('root')).render(<App/>);
