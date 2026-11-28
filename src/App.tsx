import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowRight, BadgeCheck, Bell, Bike, BookOpen, Boxes, BriefcaseBusiness,
  CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck,
  Clock3, CloudUpload, Copy, Download, FileBarChart2, Filter, GitBranch, GitCommitHorizontal, GitFork,
  HeartHandshake, History, Home, Leaf, MapPin, Menu, MoreHorizontal, PackageCheck, PackagePlus,
  Pencil, Plus, Search, Settings2, ShieldCheck, SlidersHorizontal, Sprout, Truck, Users, Utensils,
  UtensilsCrossed, X, type LucideIcon,
} from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  beneficiaryGroups, categoryData, initialDemoData, loadDemoData, ngos, restaurantTrend, volunteers,
  weeklyActivity, type DemoData, type DeliveryStatus, type Donation, type SafetyStatus,
} from './data/mockData'
import './App.css'

type Section =
  | 'Overview' | 'Food Donations' | 'NGO Partners' | 'Smart Food Matching' | 'Volunteers & Deliveries'
  | 'Beneficiaries' | 'Food Safety' | 'Organic Waste' | 'Restaurant Analytics' | 'Reports & Analytics' | 'GitHub Learning'
type MatchScore = { demand: number; urgency: number; capacity: number; distance: number; compatibility: number; total: number; reasons: string[] }

const navigation: { name: Section; icon: LucideIcon; group?: string }[] = [
  { name: 'Overview', icon: Home, group: 'WORKSPACE' },
  { name: 'Food Donations', icon: UtensilsCrossed },
  { name: 'NGO Partners', icon: HeartHandshake },
  { name: 'Smart Food Matching', icon: GitFork },
  { name: 'Volunteers & Deliveries', icon: Bike },
  { name: 'Beneficiaries', icon: Users },
  { name: 'Food Safety', icon: ShieldCheck, group: 'OPERATIONS' },
  { name: 'Organic Waste', icon: Sprout },
  { name: 'Restaurant Analytics', icon: BriefcaseBusiness, group: 'INSIGHTS' },
  { name: 'Reports & Analytics', icon: FileBarChart2 },
  { name: 'GitHub Learning', icon: GitFork, group: 'LEARN' },
]

const formatNumber = (n: number) => new Intl.NumberFormat('en-IN').format(n)
const prettyDate = (value: string) => new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const isExpired = (d: Donation) => new Date(d.expires).getTime() <= Date.now()
const donationName = (data: DemoData, id: string) => data.donations.find(d => d.id === id)?.food ?? 'Food donation'
const ngoName = (id: string) => ngos.find(n => n.id === id)?.name ?? 'Community partner'
function downloadCsv(filename: string, rows: string[][]) {
  const contents = rows.map(row => row.map(field => `"${field.replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function useDemoState() {
  const [data, setData] = useState<DemoData>(loadDemoData)
  const update = (next: DemoData | ((current: DemoData) => DemoData)) => {
    setData(current => {
      const value = typeof next === 'function' ? next(current) : next
      localStorage.setItem('food-rescue-demo-v1', JSON.stringify(value))
      return value
    })
  }

  const reset = () => {
    const fresh = structuredClone(initialDemoData)
    localStorage.removeItem('food-rescue-demo-v1')
    setData(fresh)
  }
  return { data, update, reset }
}

export default function App() {
  const { data, update, reset } = useDemoState()
  const [active, setActive] = useState<Section>('Overview')
  const [collapsed, setCollapsed] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [modal, setModal] = useState<{ title: string; content: ReactNode; wide?: boolean } | null>(null)
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [matchDonationId, setMatchDonationId] = useState('')
  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }

  const deltaDonations = data.donations.length - initialDemoData.donations.length
  const extraDistributed = data.distributions.reduce((sum, item) => sum + item.portions, 0)
    - initialDemoData.distributions.reduce((sum, item) => sum + item.portions, 0)
  const stats = {
    donations: 218 + deltaDonations,
    meals: 12486 + data.allocations.filter(a => a.status !== 'Redistributed').reduce((sum, a) => sum + a.portions, 0)
      - initialDemoData.allocations.reduce((sum, a) => sum + a.portions, 0),
    ngos: ngos.filter(n => n.verified).length,
    volunteers: volunteers.length,
    pending: data.donations.filter(d => d.status === 'Available').length,
    distributions: 174 + data.distributions.length - initialDemoData.distributions.length,
    people: 3842 + extraDistributed,
    divertedKg: 6284 + data.waste.reduce((sum, row) => sum + row.quantity, 0)
      - initialDemoData.waste.reduce((sum, row) => sum + row.quantity, 0),
  }

  function showDonationModal(existing?: Donation) {
    const close = () => setModal(null)
    const submit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const prepared = String(fields.get('prepared'))
      const expires = String(fields.get('expires'))
      if (new Date(expires).getTime() <= new Date(prepared).getTime()) {
        window.alert('The consumption deadline must be later than the preparation time.')
        return
      }
      const entry: Donation = {
        id: existing?.id ?? `FD-${1050 + data.donations.length}`,
        restaurant: String(fields.get('restaurant')).trim(),
        food: String(fields.get('food')).trim(),
        category: String(fields.get('category')),
        quantity: Number(fields.get('quantity')),
        portions: Number(fields.get('portions')),
        prepared,
        expires,
        location: String(fields.get('location')).trim(),
        status: existing?.status ?? 'Available',
        safety: existing?.safety ?? 'Manual Review',
        storage: String(fields.get('storage')).trim(),
        packaging: String(fields.get('packaging')).trim(),
        allergens: String(fields.get('allergens') || 'None'),
        diet: String(fields.get('diet')),
        safetyReason: existing?.safetyReason,
        safetyAssessedAt: existing?.safetyAssessedAt,
      }
      update(current => ({
        ...current,
        donations: existing ? current.donations.map(d => d.id === existing.id ? entry : d) : [entry, ...current.donations],
        activities: [{ id: `AC-${Date.now()}`, title: existing ? 'Donation updated' : 'New donation added', detail: `${entry.food} · ${entry.portions} portions`, time: 'Just now', icon: 'plus' }, ...current.activities],
      }))
      close()
      notify(existing ? 'Donation updated' : 'Donation added — safety review required')
    }
    setModal({
      title: existing ? `Edit ${existing.id}` : 'Add a food donation',
      wide: true,
      content: <form className="form-grid donation-form" onSubmit={submit}>
        <Field label="Restaurant / donor"><input required name="restaurant" defaultValue={existing?.restaurant ?? 'Green Bowl Kitchen'} /></Field>
        <Field label="Food name"><input required name="food" defaultValue={existing?.food} placeholder="e.g. Vegetable pulao" /></Field>
        <Field label="Category"><select name="category" defaultValue={existing?.category ?? 'Prepared meals'}>{['Prepared meals', 'Fresh produce', 'Bakery', 'Dairy', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Quantity (kg)"><input required min="0.1" step="0.1" type="number" name="quantity" defaultValue={existing?.quantity} /></Field>
        <Field label="Estimated portions"><input required min="1" step="1" type="number" name="portions" defaultValue={existing?.portions} /></Field>
        <Field label="Dietary type"><select name="diet" defaultValue={existing?.diet ?? 'Vegetarian'}>{['Vegetarian', 'Vegan', 'Non-vegetarian'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Prepared at"><input required type="datetime-local" name="prepared" defaultValue={existing?.prepared ?? '2026-11-28T15:00'} /></Field>
        <Field label="Consume before"><input required type="datetime-local" name="expires" defaultValue={existing?.expires ?? '2026-11-28T20:00'} /></Field>
        <Field label="Pickup location"><input required name="location" defaultValue={existing?.location} placeholder="Neighbourhood, city" /></Field>
        <Field label="Storage requirements"><input required name="storage" defaultValue={existing?.storage} placeholder="Keep refrigerated at 4°C" /></Field>
        <Field label="Packaging"><input required name="packaging" defaultValue={existing?.packaging} placeholder="Sealed, food-safe containers" /></Field>
        <Field label="Allergens"><input name="allergens" defaultValue={existing?.allergens ?? 'None'} /></Field>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary"><Check size={16} />{existing ? 'Save changes' : 'Add donation'}</button></div>
      </form>,
    })
  }

  function showDetails(donation: Donation) {
    setModal({
      title: 'Donation details',
      content: <div className="detail-list">
        <div className="detail-title"><span className="food-icon"><Utensils size={18}/></span><div><h3>{donation.food}</h3><span>{donation.id} · {donation.restaurant}</span></div></div>
        <div className="detail-grid"><Detail label="Category" value={donation.category}/><Detail label="Quantity" value={`${donation.quantity} kg · ${donation.portions} portions`}/><Detail label="Prepared" value={prettyDate(donation.prepared)}/><Detail label="Consume before" value={prettyDate(donation.expires)}/><Detail label="Pickup" value={donation.location}/><Detail label="Storage" value={donation.storage}/><Detail label="Packaging" value={donation.packaging}/><Detail label="Allergens" value={donation.allergens}/></div>
        <div className="detail-status"><StatusBadge value={donation.safety}/><StatusBadge value={donation.status}/></div>
        <button className="button primary full-button" onClick={() => { setModal(null); setMatchDonationId(donation.id); setActive('Smart Food Matching') }}>Open matching recommendations <ArrowRight size={15}/></button>
      </div>,
    })
  }

  function cancelDonation(donation: Donation) {
    if (!window.confirm(`Cancel ${donation.id} — ${donation.food}?`)) return
    update(current => ({ ...current, donations: current.donations.map(d => d.id === donation.id ? { ...d, status: 'Cancelled' } : d) }))
    notify('Donation cancelled')
  }

  function setSafety(donation: Donation, result: SafetyStatus, reason: string) {
    update(current => ({
      ...current,
      donations: current.donations.map(d => d.id === donation.id ? { ...d, safety: result, safetyReason: reason, safetyAssessedAt: new Date().toISOString() } : d),
      activities: [{ id: `AC-${Date.now()}`, title: `Safety review · ${result}`, detail: `${donation.food}: ${reason}`, time: 'Just now', icon: 'shield' }, ...current.activities],
    }))
    notify(`Assessment saved: ${result}`)
  }

  const renderActive = () => {
    switch (active) {
      case 'Overview': return <Overview data={data} stats={stats} setActive={setActive} onAdd={() => showDonationModal()} onSelect={showDetails} />
      case 'Food Donations': return <DonationsPage data={data} search={search} setSearch={setSearch} onAdd={() => showDonationModal()} onEdit={showDonationModal} onView={showDetails} onCancel={cancelDonation} />
      case 'NGO Partners': return <NGOPartners search={search} setSearch={setSearch} onDetails={ngo => setModal({ title: ngo.name, content: <NgoDetails ngo={ngo} /> })} />
      case 'Smart Food Matching': return <MatchingPage data={data} update={update} notify={notify} selectedDonationId={matchDonationId} setSelectedDonationId={setMatchDonationId} />
      case 'Volunteers & Deliveries': return <DeliveriesPage data={data} update={update} notify={notify} />
      case 'Beneficiaries': return <BeneficiariesPage data={data} update={update} notify={notify} />
      case 'Food Safety': return <SafetyPage data={data} onAssess={(d, result) => {
        const reason = window.prompt(`Add a short reason for marking ${d.food} as ${result}:`, result === 'Eligible' ? 'Temperature and packaging verified.' : '')
        if (reason?.trim()) setSafety(d, result, reason.trim())
      }} />
      case 'Organic Waste': return <OrganicWastePage data={data} update={update} notify={notify} />
      case 'Restaurant Analytics': return <RestaurantAnalytics />
      case 'Reports & Analytics': return <ReportsPage data={data} />
      case 'GitHub Learning': return <GitHubLearning notify={notify} />
      default: return null
    }
  }

  return <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
    <aside className="sidebar">
      <div className="brand-row"><span className="brand-mark"><Leaf size={19}/></span><span className="brand-name">Good<span>Gather</span><small>FOOD RESCUE NETWORK</small></span><button className="sidebar-toggle" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse navigation"><ChevronLeft size={16}/></button></div>
      <div className="workspace-label">YOUR WORKSPACE <span className="demo-pill">DEMO</span></div>
      <nav className="side-nav">{navigation.map((item, index) => {
        const Icon = item.icon
        return <div key={item.name}>{item.group && <div className={`nav-group ${index ? '' : 'first'}`}>{item.group}</div>}<button title={collapsed ? item.name : undefined} onClick={() => { setActive(item.name); setSearch('') }} className={`nav-item ${active === item.name ? 'active' : ''}`}><Icon size={17}/><span>{item.name}</span>{item.name === 'Food Safety' && data.donations.filter(d => d.safety === 'Manual Review').length > 0 && <em>{data.donations.filter(d => d.safety === 'Manual Review').length}</em>}</button></div>
      })}</nav>
      <div className="sidebar-bottom">
        <div className="impact-mini"><div className="impact-mini-icon"><Leaf size={15}/></div><div><b>{formatNumber(stats.divertedKg)} kg</b><span>food waste diverted</span></div></div>
        <button className="reset-button" onClick={() => { if (window.confirm('Reset all local demo changes to the original sample data?')) { reset(); notify('Demo data reset') } }}><Settings2 size={15}/><span>Reset demo data</span></button>
        <div className="sidebar-user"><div className="user-avatar">GG</div><div className="user-label"><b>GoodGather Demo</b><span>Workspace administrator</span></div><MoreHorizontal size={17}/></div>
      </div>
    </aside>
    <main className="main-panel">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle menu"><Menu size={19}/></button>
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><b>{active}</b></div>
        <div className="topbar-actions">
          <label className="global-search"><Search size={16}/><input aria-label="Search donations and NGO partners" placeholder="Search donations or NGOs..." value={search} onChange={e => setSearch(e.target.value)}/></label>
          <div className="notice-wrap"><button className={`top-icon ${noticeOpen ? 'selected' : ''}`} onClick={() => setNoticeOpen(!noticeOpen)} aria-label="Notifications"><Bell size={18}/><i/></button>{noticeOpen && <div className="notice-popover"><div className="popover-head"><b>Recent notifications</b><span>{Math.min(3, data.activities.length)} recent</span></div>{data.activities.slice(0, 3).map(a => <div className="notice-item" key={a.id}><span className="notice-dot"/><div><b>{a.title}</b><p>{a.detail}</p><small>{a.time}</small></div></div>)}<button className="popover-footer" onClick={() => { setNoticeOpen(false); setActive('Overview') }}>View activity feed</button></div>}</div>
          <div className="top-divider"/>
          <div className="demo-profile"><div className="profile-avatar">G</div><div><b>Demo Admin</b><span><i/>Live prototype</span></div><ChevronDown size={14}/></div>
        </div>
      </header>
      <div className="page-scroll"><div className="page-content">{renderActive()}</div><footer className="footer-note"><span>GoodGather <b>·</b> Food rescue operations</span><span>Prototype data is stored locally on this device</span></footer></div>
    </main>
    {modal && <Modal title={modal.title} wide={modal.wide} onClose={() => setModal(null)}>{modal.content}</Modal>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>
}

function PageTitle({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description: string; actions?: ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{actions && <div className="title-actions">{actions}</div>}</div>
}
function Button({ children, onClick, variant = 'primary', icon: Icon, className = '', type = 'button', disabled }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'quiet' | 'danger'; icon?: LucideIcon; className?: string; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} className={`button ${variant} ${className}`} onClick={onClick} disabled={disabled}>{Icon && <Icon size={16}/ >}{children}</button>
}
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Card({ children, className = '' }: { children: ReactNode; className?: string }) { return <section className={`card ${className}`}>{children}</section> }
function CardHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) { return <div className="card-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div> }
function StatusBadge({ value }: { value: string }) {
  const className = value.toLowerCase().startsWith('expired') ? 'expired' : value.toLowerCase().replaceAll(' ', '-')
  return <span className={`status-badge ${className}`}><i/>{value}</span>
}
function MetricCard({ title, value, change, icon: Icon, tint }: { title: string; value: string | number; change: string; icon: LucideIcon; tint: string }) {
  return <Card className="metric-card"><div className={`metric-icon ${tint}`}><Icon size={19}/></div><div className="metric-copy"><span>{title}</span><b>{value}</b><small><TrendingUpIcon/> {change}</small></div><span className="metric-more" title="Compared with last month"><MoreHorizontal size={17}/></span></Card>
}
function TrendingUpIcon() { return <span className="trend-arrow">↗</span> }
function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])
  return <div className="modal-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><header className="modal-header"><h2>{title}</h2><button className="close-button" onClick={onClose} aria-label="Close dialog"><X size={18}/></button></header>{children}</section></div>
}
function Detail({ label, value }: { label: string; value: string }) { return <div><span>{label}</span><b>{value}</b></div> }
function TableEmpty({ text }: { text: string }) { return <div className="table-empty"><PackageCheck size={22}/><span>{text}</span></div> }
function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><b>{label}</b>{payload.map(item => <span key={item.name}><i style={{ background: item.color }}/>{item.name}: <strong>{item.value}</strong></span>)}</div>
}

function Overview({ data, stats, setActive, onAdd, onSelect }: { data: DemoData; stats: Record<string, number>; setActive: (section: Section) => void; onAdd: () => void; onSelect: (d: Donation) => void }) {
  const statusCounts = [
    { label: 'Available', count: data.donations.filter(d => d.status === 'Available').length, color: '#78a987' },
    { label: 'Matched', count: data.donations.filter(d => d.status === 'Matched' || d.status === 'Partially allocated').length, color: '#d8a35d' },
    { label: 'Collected', count: data.donations.filter(d => d.status === 'Collected').length, color: '#547b9d' },
    { label: 'Cancelled', count: data.donations.filter(d => d.status === 'Cancelled').length, color: '#bd7770' },
  ]
  const totalStatuses = statusCounts.reduce((sum, row) => sum + row.count, 0) || 1
  const donationPortions = data.donations.reduce((sum, donation) => sum + donation.portions, 0)
  const initialPortions = initialDemoData.donations.reduce((sum, donation) => sum + donation.portions, 0)
  const addedPortions = donationPortions - initialPortions
  const addedDonations = data.donations.length - initialDemoData.donations.length
  const activity = weeklyActivity.map((item, index) => index === weeklyActivity.length - 1
    ? { ...item, meals: item.meals + addedPortions, donations: Math.max(0, item.donations + addedDonations) }
    : item)
  const categoryCounts = categoryData.map(item => {
    const seedCount = Math.round(12486 * item.value / 100)
    const currentCount = data.donations.filter(d => d.category === item.name).reduce((sum, d) => sum + d.portions, 0)
    const initialCount = initialDemoData.donations.filter(d => d.category === item.name).reduce((sum, d) => sum + d.portions, 0)
    return { ...item, count: Math.max(0, seedCount + currentCount - initialCount) }
  })
  const categoryTotal = categoryCounts.reduce((sum, item) => sum + item.count, 0) || 1
  const categoryBreakdown = categoryCounts.map(item => ({ ...item, value: Math.round(item.count / categoryTotal * 100) }))
  return <>
    <PageTitle eyebrow="SATURDAY, NOVEMBER 28, 2026" title="Good afternoon, Admin" description="Here’s what’s happening across your food rescue network today." actions={<><Button variant="secondary" icon={Download} onClick={() => setActive('Reports & Analytics')}>Export report</Button><Button icon={Plus} onClick={onAdd}>Add donation</Button></>}/>
    <div className="metric-grid">
      <MetricCard title="Total food donations" value={formatNumber(stats.donations)} change="+12.8% this month" icon={PackagePlus} tint="mint"/>
      <MetricCard title="Meals rescued" value={formatNumber(stats.meals)} change="+8.2% this month" icon={Utensils} tint="sage"/>
      <MetricCard title="Active NGO partners" value={stats.ngos} change="+2 new partners" icon={HeartHandshake} tint="blue"/>
      <MetricCard title="Active volunteers" value={stats.volunteers} change="All routes covered" icon={Bike} tint="amber"/>
      <MetricCard title="Pending donations" value={stats.pending} change="Needs a match" icon={Clock3} tint="rose"/>
      <MetricCard title="Successful distributions" value={stats.distributions} change="+16.4% this month" icon={PackageCheck} tint="mint"/>
      <MetricCard title="People supported" value={formatNumber(stats.people)} change="+9.6% this month" icon={Users} tint="blue"/>
      <MetricCard title="Food waste diverted" value={`${formatNumber(stats.divertedKg)} kg`} change="Verified collection" icon={Leaf} tint="sage"/>
    </div>
    <div className="overview-chart-grid">
      <Card className="activity-chart-card"><CardHeading title="Weekly donation activity" subtitle="Meals rescued and donations received this week" action={<span className="select-control">This week <CalendarDays size={13}/></span>}/><div className="chart-legend"><span><i className="legend-green"/>Meals rescued</span><span><i className="legend-orange"/>Donations received</span></div><div className="chart-canvas"><ResponsiveContainer width="100%" height="100%"><AreaChart data={activity} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}><defs><linearGradient id="mealsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#327759" stopOpacity=".17"/><stop offset="95%" stopColor="#327759" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#edf0ec" strokeDasharray="3 4" vertical={false}/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#929d94', fontSize: 11 }}/><YAxis tickLine={false} axisLine={false} tick={{ fill: '#929d94', fontSize: 11 }} width={34}/><Tooltip content={<TrendTooltip/>}/><Area type="monotone" dataKey="meals" name="Meals rescued" stroke="#347956" strokeWidth={2.5} fill="url(#mealsFill)" activeDot={{ r: 4 }}/><Area type="monotone" dataKey="donations" name="Donations" stroke="#d7a45e" strokeWidth={2} fill="transparent" activeDot={{ r: 4 }}/></AreaChart></ResponsiveContainer></div><div className="chart-footnote"><span><b>{formatNumber(1801 + addedPortions)}</b> meals rescued</span><span className="footnote-positive">↑ 14.6% vs last week</span></div></Card>
      <Card className="category-card"><CardHeading title="Food categories" subtitle="Rescued portions by type" action={<button className="round-quiet" onClick={() => setActive('Food Donations')} aria-label="View food category donations"><ArrowRight size={15}/></button>}/><div className="category-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryBreakdown} innerRadius={56} outerRadius={80} dataKey="value" stroke="white" strokeWidth={3} paddingAngle={2}>{categoryBreakdown.map(entry => <Cell key={entry.name} fill={entry.color}/>)}</Pie><Tooltip formatter={(value) => [`${value}%`, 'Share']}/></PieChart></ResponsiveContainer><div className="pie-center"><b>5</b><span>categories</span></div></div><div className="category-legend">{categoryBreakdown.map(item => <div key={item.name}><span><i style={{ background: item.color }}/>{item.name}</span><b>{item.value}%</b></div>)}</div></Card>
    </div>
    <div className="overview-bottom-grid">
      <Card className="recent-card"><CardHeading title="Recent donations" subtitle="Latest food added to the network" action={<button className="link-button" onClick={() => setActive('Food Donations')}>View all <ArrowRight size={14}/></button>}/><DonationTable rows={data.donations.slice(0, 4)} onSelect={onSelect} compact/></Card>
      <div className="right-stack">
        <Card className="status-card"><CardHeading title="Donation status" subtitle="Across current listings" action={<button className="round-quiet" onClick={() => setActive('Food Donations')} aria-label="View all donations"><ArrowRight size={15}/></button>}/><div className="status-progress-list">{statusCounts.map(row => <div key={row.label} className="status-progress"><div><span>{row.label}</span><b>{row.count}</b></div><div className="progress-track"><span style={{ width: `${row.count / totalStatuses * 100}%`, background: row.color }}/></div></div>)}</div></Card>
        <Card className="activity-feed-card"><CardHeading title="Recent activity" action={<button className="round-quiet" aria-label="More activity"><MoreHorizontal size={17}/></button>}/><div className="activity-feed">{data.activities.slice(0, 3).map((activity, index) => <ActivityItem key={activity.id} activity={activity} last={index === 2}/>)}</div></Card>
      </div>
    </div>
    <div className="quick-actions"><span>Quick actions</span><button onClick={onAdd}><Plus size={15}/>Add food donation</button><button onClick={() => setActive('Smart Food Matching')}><GitFork size={15}/>Find NGO matches</button><button onClick={() => setActive('Volunteers & Deliveries')}><Truck size={15}/>Assign a delivery</button><button onClick={() => setActive('Food Safety')}><ShieldCheck size={15}/>Review food safety</button></div>
  </>
}

function ActivityItem({ activity, last }: { activity: DemoData['activities'][number]; last?: boolean }) {
  const Icon = activity.icon === 'truck' ? Truck : activity.icon === 'shield' ? ShieldCheck : activity.icon === 'check' ? CheckCircle2 : Plus
  return <div className={`activity-item ${last ? 'last' : ''}`}><span className={`activity-symbol ${activity.icon}`}><Icon size={14}/></span><div><b>{activity.title}</b><p>{activity.detail}</p><small>{activity.time}</small></div></div>
}

function DonationTable({ rows, onSelect, compact = false, onEdit, onCancel }: { rows: Donation[]; onSelect: (d: Donation) => void; compact?: boolean; onEdit?: (d: Donation) => void; onCancel?: (d: Donation) => void }) {
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>FOOD ITEM</th><th>CATEGORY</th><th>{compact ? 'PORTIONS' : 'QUANTITY'}</th><th>{compact ? 'LOCATION' : 'PREPARED'}</th><th>STATUS</th>{!compact && <th>EXPIRES</th>}{!compact && <th className="action-cell">ACTIONS</th>}</tr></thead><tbody>
    {rows.map(d => <tr key={d.id} onClick={() => onSelect(d)} className="clickable-row"><td><div className="table-food"><span className="food-icon"><Utensils size={15}/></span><span><b>{d.food}</b><small>{d.id} · {d.restaurant}</small></span></div></td><td><span className="category-tag">{d.category}</span></td><td>{compact ? `${d.portions} portions` : `${d.quantity} kg · ${d.portions} portions`}</td><td>{compact ? <span className="location-cell"><MapPin size={12}/>{d.location}</span> : prettyDate(d.prepared)}</td><td><StatusBadge value={d.status}/></td>{!compact && <td className={isExpired(d) ? 'expired-text' : ''}>{prettyDate(d.expires)}</td>}{!compact && <td onClick={e => e.stopPropagation()}><div className="row-actions"><button title="View details" onClick={() => onSelect(d)}><CircleHelp size={15}/></button>{onEdit && <button title="Edit donation" onClick={() => onEdit(d)}><Pencil size={15}/></button>}{onCancel && d.status !== 'Cancelled' && <button title="Cancel donation" onClick={() => onCancel(d)}><X size={15}/></button>}</div></td>}</tr>)}
  </tbody></table>{rows.length === 0 && <TableEmpty text="No donations match those filters."/>}</div>
}

function DonationsPage({ data, search, setSearch, onAdd, onEdit, onView, onCancel }: { data: DemoData; search: string; setSearch: (v: string) => void; onAdd: () => void; onEdit: (d: Donation) => void; onView: (d: Donation) => void; onCancel: (d: Donation) => void }) {
  const [status, setStatus] = useState('All statuses')
  const [category, setCategory] = useState('All categories')
  const filtered = data.donations.filter(d => `${d.id} ${d.food} ${d.restaurant} ${d.location}`.toLowerCase().includes(search.toLowerCase())
    && (status === 'All statuses' || d.status === status) && (category === 'All categories' || d.category === category))
  return <>
    <PageTitle eyebrow="DONATION MANAGEMENT" title="Food donations" description="Manage surplus food listings and follow every rescue from pickup to delivery." actions={<Button icon={Plus} onClick={onAdd}>Add donation</Button>}/>
    <div className="mini-metric-row"><MiniMetric title="Active listings" value={data.donations.filter(d => d.status !== 'Cancelled' && d.status !== 'Collected').length} icon={Boxes}/><MiniMetric title="Available portions" value={formatNumber(data.donations.filter(d => d.safety === 'Eligible' && d.status === 'Available').reduce((sum, d) => sum + d.portions, 0))} icon={Utensils}/><MiniMetric title="Need review" value={data.donations.filter(d => d.safety === 'Manual Review').length} icon={ShieldCheck}/></div>
    <Card className="table-card"><div className="table-controls"><label className="search-control"><Search size={15}/><input placeholder="Search food, restaurant, ID..." value={search} onChange={e => setSearch(e.target.value)}/></label><label className="select-control"><Filter size={14}/><select value={status} onChange={e => setStatus(e.target.value)}>{['All statuses', 'Available', 'Matched', 'Partially allocated', 'Collected', 'Cancelled'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={13}/></label><label className="select-control"><select value={category} onChange={e => setCategory(e.target.value)}>{['All categories', 'Prepared meals', 'Fresh produce', 'Bakery', 'Dairy', 'Other'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={13}/></label><span className="results-count">{filtered.length} donations</span></div><DonationTable rows={filtered} onSelect={onView} onEdit={onEdit} onCancel={onCancel}/><div className="table-pagination"><span>Showing <b>{filtered.length ? 1 : 0}–{filtered.length}</b> of {filtered.length} results</span><div><button disabled><ChevronLeft size={15}/></button><button className="current-page">1</button><button disabled><ChevronRight size={15}/></button></div></div></Card>
  </>
}

function MiniMetric({ title, value, icon: Icon }: { title: string; value: string | number; icon: LucideIcon }) { return <Card className="mini-metric"><span className="mini-metric-icon"><Icon size={16}/></span><div><span>{title}</span><b>{value}</b></div></Card> }

function NgoDetails({ ngo }: { ngo: typeof ngos[number] }) {
  return <div className="ngo-detail"><div className="ngo-detail-top"><div className="ngo-large-icon"><HeartHandshake size={22}/></div><div><h3>{ngo.name}</h3><p><MapPin size={14}/>{ngo.location}, Bengaluru</p></div><StatusBadge value={ngo.verified ? 'Verified' : 'Review pending'}/></div><div className="detail-grid"><Detail label="Service area" value={ngo.serviceArea}/><Detail label="Storage capacity" value={`${ngo.used} / ${ngo.capacity} portions`}/><Detail label="Food requirements" value={ngo.need}/><Detail label="Categories accepted" value={ngo.categories.join(', ')}/><Detail label="Partner contact" value={ngo.contact}/></div><div className="capacity-line"><div><span>Current storage utilization</span><b>{Math.round(ngo.used / ngo.capacity * 100)}%</b></div><div className="progress-track"><span style={{ width: `${ngo.used / ngo.capacity * 100}%` }}/></div></div></div>
}

function NGOPartners({ search, setSearch, onDetails }: { search: string; setSearch: (value: string) => void; onDetails: (ngo: typeof ngos[number]) => void }) {
  const [filter, setFilter] = useState('All partners')
  const filtered = ngos.filter(n => (filter === 'All partners' || (filter === 'Verified' ? n.verified : !n.verified)) && `${n.name} ${n.location} ${n.need}`.toLowerCase().includes(search.toLowerCase()))
  return <><PageTitle eyebrow="COMMUNITY NETWORK" title="NGO partners" description="Connect surplus food with trusted local organizations serving their communities." actions={<Button variant="secondary" icon={Download} onClick={() => onDetails(ngos[0])}>View partner requirements</Button>}/><div className="partner-summary"><MiniMetric title="Verified partners" value={ngos.filter(n => n.verified).length} icon={BadgeCheck}/><MiniMetric title="Combined capacity" value={`${ngos.reduce((sum, n) => sum + n.capacity, 0)} portions`} icon={Boxes}/><MiniMetric title="Service neighborhoods" value="12 areas" icon={MapPin}/></div><div className="partner-controls"><label className="search-control"><Search size={15}/><input placeholder="Search NGO or area..." value={search} onChange={e => setSearch(e.target.value)}/></label><label className="select-control"><select value={filter} onChange={e => setFilter(e.target.value)}>{['All partners', 'Verified', 'Verification pending'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={13}/></label><span>{filtered.length} partners</span></div><div className="ngo-grid">{filtered.map(ngo => <Card className="ngo-card" key={ngo.id}><div className="ngo-card-head"><span className="ngo-icon"><HeartHandshake size={19}/></span><StatusBadge value={ngo.verified ? 'Verified' : 'Review pending'}/><button className="round-quiet" onClick={() => onDetails(ngo)} aria-label={`Details for ${ngo.name}`}><MoreHorizontal size={18}/></button></div><h2>{ngo.name}</h2><p className="ngo-location"><MapPin size={14}/>{ngo.location} <span>·</span> {ngo.serviceArea}</p><div className="ngo-capacity"><div><span>Storage capacity</span><b>{ngo.used} <small>/ {ngo.capacity} portions</small></b></div><div className="progress-track"><span style={{ width: `${ngo.used / ngo.capacity * 100}%` }}/></div></div><div className="ngo-needs"><span>ACCEPTED CATEGORIES</span><div>{ngo.categories.map(category => <span className="category-tag" key={category}>{category}</span>)}</div></div><div className="ngo-footer"><span><span className="online-dot"/>Active partner</span><button className="link-button" onClick={() => onDetails(ngo)}>View requirements <ArrowRight size={14}/></button></div></Card>)}</div></>
}

function scoreMatch(donation: Donation, ngo: typeof ngos[number]): MatchScore {
  const expired = isExpired(donation)
  const demand = ngo.need.toLowerCase().includes(donation.category.split(' ')[0].toLowerCase()) || ngo.categories.includes(donation.category) ? 92 : 56
  const distance = ngo.location.toLowerCase() === donation.location.toLowerCase() ? 98 : ngo.serviceArea.toLowerCase().includes(donation.location.toLowerCase()) ? 86 : 64
  const compatibility = !ngo.categories.includes(donation.category) ? 48 : donation.diet === 'Vegan' ? 96 : 88
  const capacityPct = Math.max(0, (ngo.capacity - ngo.used) / ngo.capacity)
  const capacity = Math.round(capacityPct * 100)
  const hours = (new Date(donation.expires).getTime() - Date.now()) / 3600000
  const urgency = expired ? 0 : Math.max(25, Math.min(98, Math.round(100 - Math.max(0, hours) * 5)))
  const total = Math.round(demand * .25 + urgency * .25 + capacity * .2 + distance * .2 + compatibility * .1)
  const reasons = [
    distance >= 85 ? 'Inside service area' : 'Nearby delivery route',
    demand >= 85 ? `Strong ${donation.category.toLowerCase()} demand` : 'Can accept a partial match',
    capacity >= 20 ? `${ngo.capacity - ngo.used} portions of capacity` : 'Limited storage available',
    compatibility >= 80 ? `${donation.diet} compatible` : 'Check dietary compatibility',
  ]
  return { demand, urgency, capacity, distance, compatibility, total, reasons }
}

function MatchingPage({ data, update, notify, selectedDonationId, setSelectedDonationId }: { data: DemoData; update: (next: DemoData | ((current: DemoData) => DemoData)) => void; notify: (message: string) => void; selectedDonationId: string; setSelectedDonationId: (id: string) => void }) {
  const candidates = data.donations.filter(d => d.safety === 'Eligible' && d.status !== 'Cancelled' && d.status !== 'Collected' && !isExpired(d))
  const selectedId = selectedDonationId || candidates[0]?.id || ''
  const donation = candidates.find(d => d.id === selectedId) ?? candidates[0]
  const [amounts, setAmounts] = useState<Record<string, number>>({})
  const [showAllocations, setShowAllocations] = useState(false)
  const related = data.allocations.filter(a => a.donationId === donation?.id)
  const committed = related.filter(a => a.status !== 'Redistributed').reduce((sum, a) => sum + a.portions, 0)
  const available = Math.max(0, (donation?.portions ?? 0) - committed)
  const matches = donation ? ngos.filter(n => n.verified && n.categories.includes(donation.category)).map(ngo => ({ ngo, score: scoreMatch(donation, ngo) })).sort((a, b) => b.score.total - a.score.total) : []
  const selectedTotal = Object.values(amounts).reduce((sum, x) => sum + x, 0)

  function allocate() {
    if (!donation || selectedTotal < 1 || selectedTotal > available) return
    update(current => {
      const newAllocations = Object.entries(amounts).filter(([, portions]) => portions > 0).map(([ngoId, portions], index) => ({ id: `AL-${Date.now()}-${index}`, donationId: donation.id, ngoId, portions, status: 'Offered' as const }))
      const remaining = donation.portions - committed - selectedTotal
      return {
        ...current,
        allocations: [...current.allocations, ...newAllocations],
        donations: current.donations.map(d => d.id === donation.id ? { ...d, status: remaining <= 0 ? 'Matched' : 'Partially allocated' } : d),
        activities: [{ id: `AC-${Date.now()}`, title: 'Smart match offered', detail: `${selectedTotal} portions offered to ${newAllocations.length} NGO partner${newAllocations.length > 1 ? 's' : ''}`, time: 'Just now', icon: 'check' }, ...current.activities],
      }
    })
    setAmounts({})
    notify(`Allocation offers sent for ${selectedTotal} portions`)
  }

  function resolveOffer(allocationId: string, accepted: boolean) {
    const offer = related.find(a => a.id === allocationId)
    if (!offer || !donation) return
    update(current => {
      let allocations = current.allocations.map(a => a.id === allocationId ? { ...a, status: accepted ? 'Accepted' as const : 'Redistributed' as const } : a)
      let message = `${offer.portions} portions ${accepted ? 'accepted' : 'declined'} by ${ngoName(offer.ngoId)}`
      if (!accepted) {
        const next = matches.find(m => m.ngo.id !== offer.ngoId && !allocations.some(a => a.donationId === donation.id && a.ngoId === m.ngo.id && a.status !== 'Redistributed'))
        if (next) {
          allocations = [...allocations, { id: `AL-${Date.now()}`, donationId: donation.id, ngoId: next.ngo.id, portions: offer.portions, status: 'Offered' }]
          message += ` · automatically re-offered to ${next.ngo.name}`
        } else message += ' · no other suitable NGO is currently available'
      }
      return { ...current, allocations, activities: [{ id: `AC-${Date.now()}`, title: accepted ? 'Allocation accepted' : 'Offer redistributed', detail: message, time: 'Just now', icon: accepted ? 'check' : 'truck' }, ...current.activities] }
    })
    notify(accepted ? 'Offer accepted by NGO' : 'Offer declined; quantity redistributed')
  }

  return <><PageTitle eyebrow="RESCUE ENGINE" title="Smart food matching" description="Find the right community partner for every eligible donation, with transparent match reasoning." actions={<Button variant="secondary" icon={History} onClick={() => setShowAllocations(!showAllocations)}>{showAllocations ? 'Hide allocations' : 'Allocation history'}</Button>}/>
    <Card className="match-selector-card"><div className="match-selector-intro"><div className="section-icon"><GitFork size={18}/></div><div><h2>Select a donation to match</h2><p>Scores use demand (25%), urgency (25%), capacity (20%), distance (20%) and food compatibility (10%).</p></div></div><label className="select-control donation-select"><select value={donation?.id ?? ''} onChange={e => { setSelectedDonationId(e.target.value); setAmounts({}) }} disabled={!candidates.length}>{candidates.length ? candidates.map(d => <option key={d.id} value={d.id}>{d.id} · {d.food} · {d.portions} portions</option>) : <option>No eligible donations right now</option>}</select><ChevronDown size={14}/></label>
      {donation && <div className="selected-donation-strip"><div className="selected-food-icon"><Utensils size={16}/></div><div><b>{donation.food}</b><span>{donation.restaurant} · {donation.location} · <StatusBadge value={donation.safety}/></span></div><div className="available-portions"><b>{available}</b><span>portions available</span></div><div className="deadline"><Clock3 size={15}/><span>Use by <b>{prettyDate(donation.expires)}</b></span></div></div>}
    </Card>
    {showAllocations && <Card className="allocation-history-card"><CardHeading title="Allocation offers" subtitle="Accept or decline offers; declined portions are automatically re-matched."/><div className="table-scroll"><table className="data-table"><thead><tr><th>DONATION</th><th>NGO PARTNER</th><th>PORTIONS</th><th>OFFER STATUS</th><th>ACTION</th></tr></thead><tbody>{data.allocations.map(a => <tr key={a.id}><td>{donationName(data, a.donationId)}</td><td>{ngoName(a.ngoId)}</td><td>{a.portions}</td><td><StatusBadge value={a.status}/></td><td>{a.status === 'Offered' ? <div className="inline-actions"><button className="link-button" onClick={() => resolveOffer(a.id, true)}>Accept</button><button className="danger-link" onClick={() => resolveOffer(a.id, false)}>Decline &amp; rematch</button></div> : <span className="muted-text">—</span>}</td></tr>)}</tbody></table>{!data.allocations.length && <TableEmpty text="No allocation offers yet."/>}</div></Card>}
    <div className="matching-heading"><div><h2>Recommended NGO partners</h2><p>Eligible organizations ranked by rescue fit</p></div><span className="recommendation-count"><BadgeCheck size={15}/>{matches.length} suitable matches</span></div>
    {matches.length ? <div className="match-list">{matches.map(({ ngo, score }, index) => {
      const chosen = amounts[ngo.id] ?? 0
      const partnerCapacity = Math.max(0, ngo.capacity - ngo.used)
      const maxForPartner = Math.min(available, partnerCapacity)
      const blocked = !donation || maxForPartner <= 0 || score.urgency === 0
      return <Card className={`match-card ${index === 0 ? 'top-match' : ''}`} key={ngo.id}><div className="match-card-top"><div className="match-ngo-avatar">{ngo.name.split(' ').map(word => word[0]).slice(0, 2).join('')}</div><div className="match-ngo-title"><div><h3>{ngo.name}</h3><StatusBadge value="Verified"/></div><span><MapPin size={13}/>{ngo.location} · {score.distance >= 85 ? 'Nearby service area' : 'Local route'}</span></div><div className="match-score"><b>{score.total}<small>/100</small></b><span>match score</span></div></div><div className="score-bars">{([['Demand fit', score.demand], ['Urgency', score.urgency], ['Capacity', score.capacity], ['Travel fit', score.distance], ['Food fit', score.compatibility]] as [string, number][]).map(([label, value]) => <div key={label}><span>{label}</span><div className="score-track"><i style={{ width: `${value}%` }}/></div><b>{value}</b></div>)}</div><div className="match-reasons">{score.reasons.map(reason => <span key={reason}><CheckCircle2 size={13}/>{reason}</span>)}</div>      <div className="match-card-bottom"><div className="portion-control"><span>Offer portions</span><div><button onClick={() => setAmounts(v => ({ ...v, [ngo.id]: Math.max(0, chosen - 5) }))} disabled={chosen <= 0}>−</button><input aria-label={`Portions for ${ngo.name}`} type="number" min="0" max={maxForPartner} value={chosen} onChange={e => setAmounts(v => ({ ...v, [ngo.id]: Math.max(0, Math.min(maxForPartner, Number(e.target.value))) }))}/><button onClick={() => setAmounts(v => ({ ...v, [ngo.id]: Math.min(maxForPartner, chosen + 5) }))} disabled={chosen >= maxForPartner}>+</button></div></div><span className="capacity-note">{partnerCapacity} portions capacity · need: {ngo.need}</span><Button icon={ArrowRight} onClick={() => setAmounts(v => ({ ...v, [ngo.id]: Math.min(maxForPartner, chosen || Math.min(20, maxForPartner)) }))} variant="secondary" className="quick-offer" >{chosen ? 'Selected' : 'Quick select'}</Button></div>{blocked && <div className="expired-banner"><AlertTriangle size={14}/>{score.urgency === 0 ? 'Expired food cannot be matched.' : 'No portions available to allocate.'}</div>}</Card>
    })}</div> : <Card className="empty-card"><ShieldCheck size={25}/><h3>No donations ready to match</h3><p>New donations need an eligible food safety assessment and a valid consumption window.</p></Card>}
    <div className="allocation-submit"><div><b>{selectedTotal} portions selected</b><span>{available} available · allocations are capped to remaining portions</span></div><Button icon={GitFork} onClick={allocate} disabled={!selectedTotal || selectedTotal > available}>Send {Object.values(amounts).filter(x => x > 0).length} allocation offer{Object.values(amounts).filter(x => x > 0).length === 1 ? '' : 's'}</Button></div>
  </>
}

function DeliveriesPage({ data, update, notify }: { data: DemoData; update: (next: DemoData | ((current: DemoData) => DemoData)) => void; notify: (message: string) => void }) {
  const [filter, setFilter] = useState('All deliveries')
  const [assignVolunteer, setAssignVolunteer] = useState('')
  const [assignDonation, setAssignDonation] = useState(data.donations.find(d => d.safety === 'Eligible' && d.status !== 'Collected' && !isExpired(d))?.id ?? '')
  const filtered = data.deliveries.filter(d => filter === 'All deliveries' || d.status === filter)
  function assign() {
    if (!assignVolunteer || !assignDonation) { notify('Choose both a volunteer and a donation first'); return }
    const donation = data.donations.find(d => d.id === assignDonation)
    if (!donation || donation.safety !== 'Eligible' || isExpired(donation) || donation.status === 'Collected' || donation.status === 'Cancelled') {
      notify('Choose an eligible donation that is still within its safe pickup window')
      return
    }
    if (activeVolunteerIds.has(assignVolunteer)) { notify('That volunteer already has an active delivery'); return }
    const volunteer = volunteers.find(v => v.id === assignVolunteer)
    if (!volunteer || volunteer.capacity < donation.quantity) { notify('Choose a volunteer with enough carrying capacity'); return }
    const ngo = ngos.find(n => n.verified && n.location === donation?.location) ?? ngos.find(n => n.verified)!
    update(current => ({ ...current, deliveries: [{ id: `DL-${84 + current.deliveries.length}`, volunteerId: volunteer.id, donationId: assignDonation, ngoId: ngo.id, status: 'Assigned', pickup: `${donation?.restaurant} · ${donation?.location}`, destination: `${ngo.name} · ${ngo.location}` }, ...current.deliveries] }))
    notify(`Delivery assigned to ${volunteer.name}`)
  }
  function advance(id: string) {
    const sequence: DeliveryStatus[] = ['Assigned', 'Accepted', 'Picked Up', 'Delivered']
    update(current => {
      const delivery = current.deliveries.find(d => d.id === id)
      if (!delivery) return current
      const next = sequence[Math.min(sequence.indexOf(delivery.status) + 1, sequence.length - 1)]
      const donations = next === 'Picked Up' ? current.donations.map(d => d.id === delivery.donationId ? { ...d, status: 'Collected' as const } : d) : current.donations
      return { ...current, donations, deliveries: current.deliveries.map(d => d.id === id ? { ...d, status: next } : d) }
    })
    notify('Delivery status updated')
  }
  const activeVolunteerIds = new Set(data.deliveries.filter(delivery => delivery.status !== 'Delivered').map(delivery => delivery.volunteerId))
  const selectedDonation = data.donations.find(d => d.id === assignDonation)
  const availableVolunteers = volunteers.filter(v => !activeVolunteerIds.has(v.id) && v.capacity >= (selectedDonation?.quantity ?? 0))
    .sort((a, b) => Number(b.area === selectedDonation?.location) - Number(a.area === selectedDonation?.location))
  return <><PageTitle eyebrow="LAST-MILE LOGISTICS" title="Volunteers & deliveries" description="Coordinate safe pickups and reliable deliveries with your volunteer network." actions={<Button variant="secondary" icon={CalendarDays} onClick={() => setFilter('All deliveries')}>Today’s routes</Button>}/>
    <div className="mini-metric-row"><MiniMetric title="Active volunteers" value={availableVolunteers.length} icon={Bike}/><MiniMetric title="In transit" value={data.deliveries.filter(d => d.status === 'Accepted' || d.status === 'Picked Up').length} icon={Truck}/><MiniMetric title="Delivered today" value={data.deliveries.filter(d => d.status === 'Delivered').length} icon={PackageCheck}/></div>
    <Card className="assign-panel"><div className="assign-panel-copy"><div className="section-icon"><Truck size={18}/></div><div><h2>Assign a delivery</h2><p>Available volunteers are matched by carrying capacity and nearby pickup area.</p></div></div><div className="assign-controls"><label className="select-control"><select value={assignDonation} onChange={e => { setAssignDonation(e.target.value); setAssignVolunteer('') }}><option value="">Select donation</option>{data.donations.filter(d => d.safety === 'Eligible' && d.status !== 'Collected' && d.status !== 'Cancelled' && !isExpired(d)).map(d => <option key={d.id} value={d.id}>{d.food} · {d.quantity} kg · {d.location}</option>)}</select><ChevronDown size={14}/></label><label className="select-control"><select value={assignVolunteer} onChange={e => setAssignVolunteer(e.target.value)}><option value="">Select available volunteer</option>{availableVolunteers.map(v => <option key={v.id} value={v.id}>{v.name} · {v.vehicle} ({v.capacity} kg) · {v.area === selectedDonation?.location ? 'nearby' : v.area}</option>)}</select><ChevronDown size={14}/></label><Button icon={Plus} onClick={assign}>Assign volunteer</Button></div></Card>
    <Card className="delivery-card"><div className="table-controls"><div><h2>Delivery assignments</h2><p>Track each donation from restaurant pickup to community handover.</p></div><label className="select-control"><select value={filter} onChange={e => setFilter(e.target.value)}>{['All deliveries', 'Assigned', 'Accepted', 'Picked Up', 'Delivered'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={13}/></label></div><div className="delivery-list">{filtered.map(delivery => { const volunteer = volunteers.find(v => v.id === delivery.volunteerId); return <div className="delivery-row" key={delivery.id}><div className={`delivery-icon ${delivery.status.toLowerCase().replaceAll(' ', '-')}`}><Truck size={17}/></div><div className="delivery-main"><div className="delivery-heading"><b>{donationName(data, delivery.donationId)}</b><span>{delivery.id}</span><StatusBadge value={delivery.status}/></div><div className="route-line"><div><MapPin size={13}/><span><small>PICKUP</small>{delivery.pickup}</span></div><ArrowRight size={14}/><div><MapPin size={13}/><span><small>DESTINATION</small>{delivery.destination}</span></div></div><div className="volunteer-strip"><span className="tiny-avatar">{volunteer?.name.split(' ').map(x => x[0]).join('')}</span><b>{volunteer?.name ?? 'Volunteer needed'}</b><span>{volunteer?.vehicle} · {volunteer?.capacity} kg capacity</span><span className="eta"><Clock3 size={12}/>Pickup window 30 min</span></div></div><div className="delivery-action">{delivery.status === 'Delivered' ? <span className="delivered-label"><CheckCircle2 size={15}/>Completed</span> : <Button variant={delivery.status === 'Assigned' ? 'secondary' : 'primary'} onClick={() => advance(delivery.id)}>{delivery.status === 'Assigned' ? 'Accept task' : delivery.status === 'Accepted' ? 'Mark picked up' : 'Mark delivered'} <ArrowRight size={14}/></Button>}</div></div> })}{!filtered.length && <TableEmpty text="No deliveries in this status."/>}</div></Card>
    <div className="volunteer-grid">{volunteers.map(v => <Card className="volunteer-card" key={v.id}><div className="volunteer-top"><span className="volunteer-avatar">{v.name.split(' ').map(x => x[0]).join('')}</span><StatusBadge value={activeVolunteerIds.has(v.id) ? 'On delivery' : 'Available'}/><button className="round-quiet" onClick={() => notify(`${v.name} · ${v.area} · ${v.vehicle} · ${v.capacity} kg capacity`)}><MoreHorizontal size={17}/></button></div><h3>{v.name}</h3><p><MapPin size={13}/>{v.area}</p><div className="volunteer-meta"><span><Bike size={14}/>{v.vehicle}</span><span><Boxes size={14}/>{v.capacity} kg capacity</span></div></Card>)}</div>
  </>
}

function BeneficiariesPage({ data, update, notify }: { data: DemoData; update: (next: DemoData | ((current: DemoData) => DemoData)) => void; notify: (message: string) => void }) {
  function exportDistributions() {
    const rows = [['Group', 'Food', 'Portions', 'Date']]
    data.distributions.forEach(row => rows.push([
      beneficiaryGroups.find(group => group.id === row.groupId)?.name ?? row.groupId,
      donationName(data, row.donationId),
      String(row.portions),
      row.date,
    ]))
    downloadCsv('goodgather-beneficiary-distributions.csv', rows)
    notify('Distribution history exported')
  }
  function distribute(groupId: string) {
    const eligible = data.donations.filter(d => d.safety === 'Eligible' && !isExpired(d) && d.status !== 'Cancelled')
    const donation = eligible.find(d => {
      const alreadyDistributed = data.distributions.filter(x => x.donationId === d.id).reduce((sum, x) => sum + x.portions, 0)
      const acceptedPortions = data.allocations.filter(a => a.donationId === d.id && a.status === 'Accepted').reduce((sum, a) => sum + a.portions, 0)
      return acceptedPortions - alreadyDistributed > 0
    })
    if (!donation) { notify('No eligible portions are available to distribute'); return }
    const already = data.distributions.filter(x => x.donationId === donation.id).reduce((sum, x) => sum + x.portions, 0)
    const acceptedPortions = data.allocations.filter(a => a.donationId === donation.id && a.status === 'Accepted').reduce((sum, a) => sum + a.portions, 0)
    const group = beneficiaryGroups.find(g => g.id === groupId)!
    const portions = Math.min(10, group.size, acceptedPortions - already)
    update(current => ({ ...current, distributions: [{ id: `DS-${Date.now()}`, groupId, donationId: donation.id, portions, date: new Date().toISOString().slice(0, 10) }, ...current.distributions] }))
    notify(`${portions} portions recorded for ${group.name}`)
  }
  return <><PageTitle eyebrow="COMMUNITY IMPACT" title="Beneficiary groups" description="Coordinate dignified food distribution with community groups and local partners." actions={<Button variant="secondary" icon={Download} onClick={exportDistributions}>Export history</Button>}/><div className="mini-metric-row"><MiniMetric title="Community groups" value={beneficiaryGroups.length} icon={Users}/><MiniMetric title="People in network" value={beneficiaryGroups.reduce((sum, g) => sum + g.size, 0)} icon={HeartHandshake}/><MiniMetric title="Portions logged" value={formatNumber(data.distributions.reduce((sum, d) => sum + d.portions, 0))} icon={Utensils}/></div><div className="beneficiary-grid">{beneficiaryGroups.map((group, index) => <Card className="beneficiary-card" key={group.id}><div className={`beneficiary-art art-${index}`}><span><Users size={20}/></span><StatusBadge value="Partner group"/></div><div className="beneficiary-body"><div className="group-meta">{group.id}<span>·</span>{group.size} people</div><h2>{group.name}</h2><p><MapPin size={14}/>{group.location}</p><div className="diet-needs"><span>DIETARY NEEDS</span><b>{group.diet}</b></div><div className="beneficiary-footer"><div><small>RECENTLY RECEIVED</small><b>{data.distributions.filter(d => d.groupId === group.id).reduce((sum, d) => sum + d.portions, 0)} portions</b></div><Button variant="secondary" icon={Plus} onClick={() => distribute(group.id)}>Record distribution</Button></div></div></Card>)}</div><Card className="distribution-history"><CardHeading title="Recent food distributions" subtitle="A transparent record of food delivered to community groups."/><div className="table-scroll"><table className="data-table"><thead><tr><th>GROUP</th><th>FOOD ITEM</th><th>PORTIONS</th><th>DISTRIBUTED ON</th><th>RECORD</th></tr></thead><tbody>{data.distributions.slice(0, 8).map(row => <tr key={row.id}><td><b>{beneficiaryGroups.find(g => g.id === row.groupId)?.name}</b></td><td>{donationName(data, row.donationId)}</td><td>{row.portions}</td><td>{new Date(row.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td><StatusBadge value="Distributed"/></td></tr>)}</tbody></table></div></Card></>
}

function SafetyPage({ data, onAssess }: { data: DemoData; onAssess: (d: Donation, result: SafetyStatus) => void }) {
  const [filter, setFilter] = useState('Needs review')
  const rows = data.donations.filter(d => filter === 'All donations' || (filter === 'Needs review' ? d.safety === 'Manual Review' : d.safety === filter))
  const counts = { eligible: data.donations.filter(d => d.safety === 'Eligible').length, review: data.donations.filter(d => d.safety === 'Manual Review').length, rejected: data.donations.filter(d => d.safety === 'Rejected').length }
  return <><PageTitle eyebrow="FOOD SAFETY & ELIGIBILITY" title="Food safety" description="Review storage, handling and consumption windows before food can be matched." actions={<Button variant="secondary" icon={ShieldCheck} onClick={() => window.alert('Safety checklist: confirm preparation time, valid consumption deadline, temperature control, sealed food-safe packaging, and allergen information.')}>View safety checklist</Button>}/><div className="safety-banner"><ShieldCheck size={18}/><div><b>Safety before surplus</b><span>Expired and rejected food is never eligible for human consumption or matching.</span></div><span className="rule-version">DEMO RULESET · v1.4</span></div><div className="mini-metric-row"><MiniMetric title="Eligible donations" value={counts.eligible} icon={CheckCircle2}/><MiniMetric title="Manual review" value={counts.review} icon={ClipboardCheck}/><MiniMetric title="Rejected" value={counts.rejected} icon={AlertTriangle}/></div><Card className="safety-table-card"><div className="table-controls"><div><h2>Assessment queue</h2><p>Open a listing to review the food safety details.</p></div><label className="select-control"><select value={filter} onChange={e => setFilter(e.target.value)}>{['Needs review', 'All donations', 'Eligible', 'Rejected'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></label></div><div className="safety-list">{rows.map(d => { const expired = isExpired(d); return <div className="safety-row" key={d.id}><span className={`safety-icon ${expired || d.safety === 'Rejected' ? 'unsafe' : d.safety === 'Manual Review' ? 'review' : 'safe'}`}>{expired || d.safety === 'Rejected' ? <AlertTriangle size={18}/> : d.safety === 'Manual Review' ? <Clock3 size={18}/> : <ShieldCheck size={18}/>}</span><div className="safety-donation"><div><b>{d.food}</b><span>{d.id} · {d.restaurant}</span></div><div className="safety-details"><span><Clock3 size={13}/><b>Prepared</b> {prettyDate(d.prepared)}</span><span className={expired ? 'expired-text' : ''}><Clock3 size={13}/><b>Deadline</b> {prettyDate(d.expires)} {expired && '· Expired'}</span>  <span><Boxes size={13}/><b>Storage</b> {d.storage}</span><span><PackageCheck size={13}/><b>Pack</b> {d.packaging}</span></div>{d.safetyReason && <div className="safety-reason"><b>Assessment note</b> {d.safetyReason}</div>}</div><div className="safety-result"><StatusBadge value={expired ? 'Expired · Ineligible' : d.safety}/><div className="safety-actions">{(['Eligible', 'Manual Review', 'Rejected'] as SafetyStatus[]).map(result => <button key={result} className={d.safety === result ? 'current' : ''} disabled={expired} onClick={() => onAssess(d, result)}>{result}</button>)}</div></div></div> })}{!rows.length && <TableEmpty text="No donations in this assessment queue."/ >}</div></Card></>
}

function OrganicWastePage({ data, update, notify }: { data: DemoData; update: (next: DemoData | ((current: DemoData) => DemoData)) => void; notify: (message: string) => void }) {
  const [filter, setFilter] = useState('All status')
  const rows = data.waste.filter(row => filter === 'All status' || row.status === filter)
  function advance(id: string) {
    const steps = ['Scheduled', 'Collected', 'Processing', 'Processed']
    update(current => ({ ...current, waste: current.waste.map(row => {
      if (row.id !== id) return row
      return { ...row, status: steps[Math.min(steps.indexOf(row.status) + 1, steps.length - 1)] }
    }) }))
    notify('Organic waste status updated')
  }
  return <><PageTitle eyebrow="CIRCULAR FOOD SYSTEM" title="Organic waste" description="Keep non-edible food separate and track its journey to composting and recycling." actions={<Button icon={Plus} onClick={() => {
    const category = window.prompt('Waste category (e.g. vegetable trimmings):')
    if (!category?.trim()) return
    const quantity = Number(window.prompt('Quantity in kilograms:', '5'))
    if (!Number.isFinite(quantity) || quantity <= 0) { notify('Enter a quantity greater than zero'); return }
    const location = window.prompt('Collection location:')
    if (!location?.trim()) return
    update(current => ({ ...current, waste: [{ id: `OW-${32 + current.waste.length}`, category: category.trim(), quantity, location: location.trim(), partner: 'SoilCycle Bengaluru', status: 'Scheduled' }, ...current.waste] }))
    notify('Organic waste listing added')
  }}>Register organic waste</Button>}/><div className="waste-separation"><span><Sprout size={19}/></span><div><b>A separate path for inedible food</b><p>Organic waste listings never enter the edible food donation or beneficiary matching flows.</p></div><span className="separation-label">COMPOST · RECYCLE · RETURN TO SOIL</span></div><div className="mini-metric-row"><MiniMetric title="Organic waste this week" value={`${data.waste.reduce((sum, row) => sum + row.quantity, 0)} kg`} icon={Sprout}/><MiniMetric title="Collections completed" value={data.waste.filter(row => row.status === 'Collected' || row.status === 'Processing' || row.status === 'Processed').length} icon={Truck}/><MiniMetric title="Processing partners" value={new Set(data.waste.map(row => row.partner)).size} icon={HeartHandshake}/></div><Card className="table-card"><div className="table-controls"><div><h2>Waste collection listings</h2><p>Organic material tracked to a local processing partner.</p></div><label className="select-control"><select value={filter} onChange={e => setFilter(e.target.value)}>{['All status', 'Scheduled', 'Collected', 'Processing', 'Processed'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></label></div><div className="table-scroll"><table className="data-table"><thead><tr><th>WASTE CATEGORY</th><th>QUANTITY</th><th>COLLECTION LOCATION</th><th>PROCESSING PARTNER</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><div className="table-food"><span className="waste-leaf"><Leaf size={15}/></span><span><b>{row.category}</b><small>{row.id}</small></span></div></td><td><b>{row.quantity} kg</b></td><td><span className="location-cell"><MapPin size={13}/>{row.location}</span></td><td>{row.partner}</td><td><StatusBadge value={row.status}/></td><td>{row.status === 'Processed' ? <span className="muted-text">Complete</span> : <Button variant="quiet" onClick={() => advance(row.id)}>{row.status === 'Scheduled' ? 'Mark collected' : row.status === 'Collected' ? 'Start processing' : 'Mark processed'} <ArrowRight size={13}/></Button>}</td></tr>)}</tbody></table>{!rows.length && <TableEmpty text="No organic waste listings match."/ >}</div></Card></>
}

function RestaurantAnalytics() {
  const total = restaurantTrend.reduce((sum, d) => sum + d.prepared, 0)
  const sold = restaurantTrend.reduce((sum, d) => sum + d.sold, 0)
  const donated = restaurantTrend.reduce((sum, d) => sum + d.donated, 0)
  const discarded = restaurantTrend.reduce((sum, d) => sum + d.discarded, 0)
  const wastePercent = Math.round(discarded / total * 100)
  return <><PageTitle eyebrow="DONOR PERFORMANCE" title="Restaurant analytics" description="Turn daily kitchen activity into smarter prep decisions and less avoidable food waste." actions={<span className="select-control"><CalendarDays size={14}/>Last 7 days</span>}/><div className="analytics-kpi-grid"><MetricCard title="Food prepared" value={`${formatNumber(total)} kg`} change="+4.2% vs prior week" icon={Utensils} tint="mint"/><MetricCard title="Food sold" value={`${formatNumber(sold)} kg`} change="72% sell-through" icon={CheckCircle2} tint="blue"/><MetricCard title="Food donated" value={`${formatNumber(donated)} kg`} change="+11.6% vs prior week" icon={HeartHandshake} tint="sage"/><MetricCard title="Food discarded" value={`${formatNumber(discarded)} kg`} change={`${wastePercent}% of prepared`} icon={AlertTriangle} tint="amber"/></div><Card className="restaurant-chart-card"><CardHeading title="Prepared vs. sold vs. rescued" subtitle="Daily restaurant food quantities (kg)" action={<span className="chart-note"><i/>Demo network sample · 7 days</span>}/><div className="chart-legend"><span><i className="legend-green"/>Prepared</span><span><i className="legend-blue"/>Sold</span><span><i className="legend-orange"/>Donated</span><span><i className="legend-gray"/>Discarded</span></div><div className="wide-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={restaurantTrend} margin={{ left: 0, right: 15, top: 10, bottom: 4 }} barGap={5}><CartesianGrid stroke="#edf0ec" strokeDasharray="3 4" vertical={false}/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#929d94', fontSize: 11 }}/><YAxis tickLine={false} axisLine={false} tick={{ fill: '#929d94', fontSize: 11 }}/><Tooltip content={<TrendTooltip/>}/><Bar dataKey="prepared" name="Prepared" fill="#347956" radius={[4,4,0,0]}/><Bar dataKey="sold" name="Sold" fill="#83a6b0" radius={[4,4,0,0]}/><Bar dataKey="donated" name="Donated" fill="#dfa85f" radius={[4,4,0,0]}/><Bar dataKey="discarded" name="Discarded" fill="#c6cec8" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div><div className="restaurant-summary"><div><span>Average daily discard</span><b>{(discarded / 7).toFixed(1)} kg</b></div><div><span>Food rescued instead of wasted</span><b>{Math.round(donated / (donated + discarded) * 100)}% <small>of surplus</small></b></div><div><span>Best performing day</span><b>Saturday <small>· highest donation volume</small></b></div></div></Card><div className="recommendation-grid"><Card className="recommendation-card"><div className="rec-icon mint"><TrendingUpIcon/></div><div><span className="rec-label">PREP FORECAST</span><h3>Adjust Saturday batch sizes</h3><p>Saturday prep was 426 kg and sales were 335 kg. Reducing the second prep batch by 8% could prevent around 12 kg of surplus.</p><span className="rec-confidence">Based on 4 weeks of sample activity</span></div></Card><Card className="recommendation-card"><div className="rec-icon amber"><Clock3 size={17}/></div><div><span className="rec-label">DONATION WINDOW</span><h3>List bakery surplus before 3 pm</h3><p>Earlier listings give nearby partners more time to coordinate safe same-day collection.</p><span className="rec-confidence">Actionable kitchen recommendation</span></div></Card></div></>
}

function ReportsPage({ data }: { data: DemoData }) {
  const [category, setCategory] = useState('All categories')
  const [range, setRange] = useState('Last 30 days')
  const reportStart = new Date('2026-11-28T23:59:59')
  if (range === 'Last 7 days') reportStart.setDate(reportStart.getDate() - 7)
  else if (range === 'Last 30 days') reportStart.setDate(reportStart.getDate() - 30)
  else if (range === 'This quarter') reportStart.setMonth(9, 1)
  else reportStart.setFullYear(2000)
  const filtered = data.donations.filter(d => (category === 'All categories' || d.category === category) && new Date(d.prepared) >= reportStart)
  const totalDonated = filtered.reduce((sum, d) => sum + d.portions, 0) + 12486 - initialDemoData.donations.reduce((sum, d) => sum + d.portions, 0)
  const totalDistributed = data.distributions.reduce((sum, d) => sum + d.portions, 0) + 11024
  const reportRows = [
    { label: 'Portions donated', value: totalDonated, suffix: 'portions' },
    { label: 'Portions distributed', value: totalDistributed, suffix: 'portions' },
    { label: 'NGO participation', value: ngos.filter(n => n.verified).length, suffix: 'verified partners' },
    { label: 'Beneficiary reach', value: beneficiaryGroups.reduce((sum, g) => sum + g.size, 0) + 3842, suffix: 'people supported' },
  ]
  const exportCsv = () => {
    const csvRows = [['Donation ID', 'Restaurant', 'Food', 'Category', 'Quantity kg', 'Portions', 'Location', 'Status', 'Safety']]
    filtered.forEach(d => csvRows.push([d.id, d.restaurant, d.food, d.category, String(d.quantity), String(d.portions), d.location, d.status, d.safety]))
    downloadCsv('goodgather-food-rescue-report.csv', csvRows)
  }
  return <><PageTitle eyebrow="NETWORK PERFORMANCE" title="Reports & analytics" description="Explore rescue outcomes, partner participation and food waste reduction across your network." actions={<Button icon={Download} onClick={exportCsv}>Export CSV</Button>}/><div className="report-filters"><span><SlidersHorizontal size={15}/> Report filters</span><label className="select-control"><CalendarDays size={14}/><select value={range} onChange={e => setRange(e.target.value)}>{['Last 7 days', 'Last 30 days', 'This quarter', 'All time'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={13}/></label><label className="select-control"><select value={category} onChange={e => setCategory(e.target.value)}>{['All categories', 'Prepared meals', 'Fresh produce', 'Bakery', 'Dairy', 'Other'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={13}/></label><span className="report-range">Showing {range.toLowerCase()}</span></div><div className="report-kpis">{reportRows.map((row, i) => <Card className="report-kpi" key={row.label}><span className={`report-kpi-icon kpi-${i}`}>{i === 0 ? <Utensils size={17}/> : i === 1 ? <PackageCheck size={17}/> : i === 2 ? <HeartHandshake size={17}/> : <Users size={17}/>}</span><span>{row.label}</span><b>{formatNumber(row.value)}</b><small>{row.suffix}</small></Card>)}</div><div className="reports-grid"><Card className="report-trend-card"><CardHeading title="Food waste reduction trend" subtitle="Portions rescued each day over the past week" action={<span className="chart-note"><i/>Community total</span>}/><div className="report-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={weeklyActivity} margin={{ left: 0, right: 12, top: 16, bottom: 0 }}><defs><linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#327759" stopOpacity=".2"/><stop offset="1" stopColor="#327759" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#edf0ec" strokeDasharray="3 4" vertical={false}/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#929d94', fontSize: 11 }}/><YAxis tickLine={false} axisLine={false} tick={{ fill: '#929d94', fontSize: 11 }}/><Tooltip content={<TrendTooltip/>}/><Area type="monotone" dataKey="meals" name="Portions rescued" stroke="#347956" strokeWidth={2.5} fill="url(#reportFill)"/></AreaChart></ResponsiveContainer></div></Card><Card className="participation-card"><CardHeading title="NGO participation" subtitle="Partner capacity by organization"/><div className="participation-list">{ngos.filter(n => n.verified).map(ngo => <div key={ngo.id}><div><span><i className="online-dot"/>{ngo.name}</span><b>{Math.round(ngo.used / ngo.capacity * 100)}%</b></div><div className="progress-track"><span style={{ width: `${ngo.used / ngo.capacity * 100}%` }}/></div></div>)}</div><div className="participation-foot"><BadgeCheck size={15}/> {ngos.filter(n => n.verified).length} verified NGO partners participating</div></Card></div><Card className="report-table"><CardHeading title="Donation report" subtitle={`${filtered.length} sample donation records · exportable CSV`}/><div className="table-scroll"><table className="data-table"><thead><tr><th>DONATION</th><th>CATEGORY</th><th>QUANTITY</th><th>PORTIONS</th><th>SAFETY</th><th>STATUS</th></tr></thead><tbody>{filtered.map(d => <tr key={d.id}><td><b>{d.food}</b><small>{d.restaurant}</small></td><td>{d.category}</td><td>{d.quantity} kg</td><td>{d.portions}</td><td><StatusBadge value={d.safety}/></td><td><StatusBadge value={d.status}/></td></tr>)}</tbody></table>{!filtered.length && <TableEmpty text="No records in this category."/ >}</div></Card></>
}

const gitCommands = [
  { command: 'git clone https://github.com/team/food-rescue.git', title: 'Clone a repository', detail: 'Download a project from GitHub to your computer. You only clone once when you first join a project.', icon: Download, group: 'START HERE' },
  { command: 'git status', title: 'Check your changes', detail: 'See which files changed, which are staged, and which branch you are on. Run this often.', icon: Activity, group: 'DAILY WORK' },
  { command: 'git add .', title: 'Stage your changes', detail: 'Choose the changed files you want included in your next snapshot (commit). The dot means all changed files in this folder.', icon: Plus, group: 'DAILY WORK' },
  { command: 'git commit -m "Add food donation form"', title: 'Commit your work', detail: 'Save a named snapshot of your staged changes in your local repository. A commit is not uploaded to GitHub yet.', icon: GitCommitHorizontal, group: 'DAILY WORK' },
  { command: 'git push origin feature/donation-form', title: 'Push to GitHub', detail: 'Upload your local branch and commits to GitHub so your teammates can see them and review your pull request.', icon: CloudUpload, group: 'SHARE & SYNC' },
  { command: 'git pull origin main', title: 'Pull latest changes', detail: 'Download and integrate the latest changes from a shared branch. Pull before you start work to stay in sync.', icon: ArrowDownToLine, group: 'SHARE & SYNC' },
  { command: 'git branch feature/donation-form', title: 'Create a branch', detail: 'Create a separate line of work so your feature does not change the main branch while you are building it.', icon: GitBranch, group: 'BRANCHING' },
  { command: 'git switch feature/donation-form', title: 'Switch branches', detail: 'Move your working folder to another branch. Use this to start working on your feature branch.', icon: GitBranch, group: 'BRANCHING' },
  { command: 'git merge feature/donation-form', title: 'Merge a branch', detail: 'Combine the changes from one branch into your current branch. Teams usually merge after reviewing a pull request.', icon: GitFork, group: 'BRANCHING' },
  { command: 'git log --oneline --graph', title: 'View project history', detail: 'See recent commits as a readable list (and branch graph). Useful to understand who changed what and when.', icon: History, group: 'REFERENCE' },
]

function GitHubLearning({ notify }: { notify: (message: string) => void }) {
  const [selected, setSelected] = useState(0)
  const [copied, setCopied] = useState('')
  const [scenarioStep, setScenarioStep] = useState(0)
  const selectedCommand = gitCommands[selected]
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(text); notify('Command copied to clipboard'); window.setTimeout(() => setCopied(''), 1800) }
    catch { notify('Clipboard permission unavailable — select and copy the command instead') }
  }
  const scenario = [
    { name: 'Maya starts', text: 'Maya clones the project, creates a feature branch, builds the donation form, then commits her work.', command: 'git clone …  →  git switch -c feature/donation-form  →  git add .  →  git commit -m "Add donation form"' },
    { name: 'Maya shares', text: 'Maya pushes her feature branch to GitHub. Her teammates can now see it and review a pull request.', command: 'git push origin feature/donation-form' },
    { name: 'Leo syncs', text: 'Leo has already cloned the project. He pulls the latest main branch to get approved changes from Maya and the team.', command: 'git switch main  →  git pull origin main' },
    { name: 'Team combines', text: 'After review, Maya’s feature is merged into main on GitHub. Both developers pull main to get the finished feature.', command: 'Pull request approved  →  merge into main  →  git pull origin main' },
  ]
  return <><PageTitle eyebrow="LEARN THE TEAM WORKFLOW" title="GitHub, made approachable" description="A friendly field guide to sharing code, collaborating on features and keeping your project in sync." actions={<span className="learning-badge"><GitFork size={15}/> BEGINNER GUIDE</span>}/><div className="learning-welcome"><div className="learning-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><span><GitFork size={31}/></span><i><GitBranch size={16}/></i><i><GitCommitHorizontal size={15}/></i></div><div><span className="rec-label">YOUR COLLABORATION TOOLKIT</span><h2>Good code gets better together.</h2><p>Git keeps a history of your work. GitHub gives your team a place to share it. Learn ten everyday commands and follow two developers as they build together.</p><div className="learn-facts"><span><b>10</b> useful commands</span><span><b>2</b> teammates</span><span><b>1</b> shared project</span></div></div></div><div className="git-learning-layout"><aside className="command-index"><div className="command-index-head"><span>COMMAND LIBRARY</span><span>10</span></div>{['START HERE', 'DAILY WORK', 'SHARE & SYNC', 'BRANCHING', 'REFERENCE'].map(group => <div key={group}><span className="command-group">{group}</span>{gitCommands.map((command, i) => command.group === group && <button key={command.command} className={selected === i ? 'selected' : ''} onClick={() => setSelected(i)}><command.icon size={15}/><span>{command.title}</span><ChevronRight size={13}/></button>)}</div>)}</aside><Card className="command-detail"><div className="command-detail-top"><span className="command-step">COMMAND {String(selected + 1).padStart(2, '0')} <span>/ 10</span></span><span className="command-type"><selectedCommand.icon size={14}/>{selectedCommand.group}</span></div><div className="command-title-line"><div><h2>{selectedCommand.title}</h2><p>{selectedCommand.detail}</p></div><span className="terminal-prompt">$_</span></div><div className="code-block"><span className="code-dots"><i/><i/><i/></span><code><span className="prompt-dollar">$</span> {selectedCommand.command}</code><button onClick={() => copy(selectedCommand.command)} title="Copy command">{copied === selectedCommand.command ? <Check size={15}/> : <Copy size={15}/>}<span>{copied === selectedCommand.command ? 'Copied' : 'Copy'}</span></button></div><div className="command-navigation"><button onClick={() => setSelected(Math.max(0, selected - 1))} disabled={selected === 0}><ChevronLeft size={15}/> Previous</button><span>{selected + 1} of {gitCommands.length}</span><button onClick={() => setSelected(Math.min(gitCommands.length - 1, selected + 1))} disabled={selected === gitCommands.length - 1}>Next command <ChevronRight size={15}/></button></div></Card></div><Card className="team-scenario"><div className="scenario-header"><div><span className="rec-label">A TWO-DEVELOPER STORY</span><h2>From Maya’s laptop to Leo’s laptop</h2><p>Follow how a feature moves safely from one teammate to the other.</p></div><div className="scenario-avatars"><span className="maya-avatar">M</span><span className="leo-avatar">L</span><small>Maya + Leo</small></div></div><div className="scenario-flow">{scenario.map((step, index) => <button key={step.name} className={`scenario-step ${scenarioStep === index ? 'active' : ''} ${index < scenarioStep ? 'done' : ''}`} onClick={() => setScenarioStep(index)}><span className="scenario-number">{index < scenarioStep ? <Check size={14}/> : index + 1}</span><b>{step.name}</b><small>{index === 0 ? 'LOCAL SETUP' : index === 1 ? 'PUBLISH' : index === 2 ? 'GET UPDATES' : 'INTEGRATE'}</small></button>)}</div><div className="scenario-explanation"><div className="scenario-step-art">{scenarioStep === 0 ? <GitBranch size={19}/> : scenarioStep === 1 ? <CloudUpload size={19}/> : scenarioStep === 2 ? <ArrowDownToLine size={19}/> : <GitFork size={19}/>}</div><div><b>{scenario[scenarioStep].name === 'Maya shares' ? 'Push = publish your commits' : scenario[scenarioStep].name === 'Leo syncs' ? 'Pull = get your teammate’s changes' : scenario[scenarioStep].name === 'Team combines' ? 'Merge = bring reviewed work together' : 'Branch = work safely side-by-side'}</b><p>{scenario[scenarioStep].text}</p></div><button className="copy-story" onClick={() => copy(scenario[scenarioStep].command)}>{copied === scenario[scenarioStep].command ? <Check size={14}/> : <Copy size={14}/>}Copy example</button></div><div className="scenario-terminal"><span><i/>maya@team-project ~</span><code>{scenario[scenarioStep].command}</code></div></Card><Card className="git-workflow"><CardHeading title="The everyday Git rhythm" subtitle="A visual map of where your changes go."/><div className="workflow-row">{[{ icon: GitBranch, title: 'Branch', caption: 'Start a safe workspace' }, { icon: Pencil, title: 'Edit', caption: 'Make your changes' }, { icon: GitCommitHorizontal, title: 'Commit', caption: 'Save a snapshot' }, { icon: CloudUpload, title: 'Push', caption: 'Share on GitHub' }, { icon: GitFork, title: 'Review & merge', caption: 'Join the team’s main branch' }].map((step, index) => <div className="workflow-item-wrap" key={step.title}><div className="workflow-item"><span><step.icon size={18}/></span><b>{step.title}</b><small>{step.caption}</small></div>{index < 4 && <ArrowRight className="workflow-arrow" size={16}/>}</div>)}</div><div className="git-glossary"><div><b>Commit</b><span>A named snapshot saved on your computer.</span></div><div><b>Push</b><span>Upload your commits so teammates can see them.</span></div><div><b>Pull</b><span>Download and integrate your team’s latest changes.</span></div><div><b>Branch</b><span>An independent line of work for a feature or fix.</span></div><div><b>Merge</b><span>Combine work from one branch into another.</span></div></div></Card><div className="git-tip"><span><BookOpen size={16}/></span><p><b>New to Git?</b> Start with <code>git status</code> to see what’s happening. You can’t break the shared project just by checking status—it only reads information.</p><button onClick={() => { setSelected(1); window.scrollTo({ top: 500, behavior: 'smooth' }) }}>Start learning <ArrowRight size={14}/></button></div></>
}
