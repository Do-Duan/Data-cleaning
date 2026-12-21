import { useRef, useState } from 'react'

type RuleStatus = 'Cần duyệt' | 'Đã duyệt' | 'Đã từ chối' | 'Đã áp dụng'
type Rule = {
  id: string
  title: string
  field: string
  issue: string
  count: string
  confidence: number
  status: RuleStatus
  icon: string
  color: string
  before: string
  after: string
  reason: string
}

const initialRules: Rule[] = [
  { id: 'R-01', title: 'Chuẩn hóa số điện thoại', field: 'Số điện thoại', issue: 'Không đồng nhất định dạng', count: '248 giá trị', confidence: 98, status: 'Cần duyệt', icon: '↗', color: 'blue', before: '090 123 4567', after: '0901234567', reason: 'Bỏ khoảng trắng và dấu phân cách; giữ nguyên chữ số.' },
  { id: 'R-02', title: 'Ánh xạ tỉnh / thành phố', field: 'Tỉnh / thành', issue: 'Giá trị gần với từ điển chuẩn', count: '73 giá trị', confidence: 94, status: 'Cần duyệt', icon: '⌖', color: 'violet', before: 'TP HCM', after: 'Thành phố Hồ Chí Minh', reason: 'Đối chiếu giá trị với từ điển địa danh Việt Nam phiên bản v1.' },
  { id: 'R-03', title: 'Xóa khoảng trắng thừa', field: 'Họ và tên', issue: 'Khoảng trắng đầu / cuối', count: '1.204 giá trị', confidence: 100, status: 'Đã duyệt', icon: '≋', color: 'orange', before: '  Nguyễn Minh Anh  ', after: 'Nguyễn Minh Anh', reason: 'Xóa khoảng trắng ở đầu và cuối chuỗi, không đổi nội dung.' },
]

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    database: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.3 1-1.4 2.4-1.6-.6a7.8 7.8 0 0 1-1.5.9l-.3 1.7h-2.8l-.3-1.7a7.8 7.8 0 0 1-1.5-.9l-1.6.6-1.4-2.4 1.3-1a7.4 7.4 0 0 1 0-1.8l-1.3-1 1.4-2.4 1.6.6a7.8 7.8 0 0 1 1.5-.9l.3-1.7h2.8l.3 1.7a7.8 7.8 0 0 1 1.5.9l1.6-.6 1.4 2.4-1.3 1a7.4 7.4 0 0 1 0 1.8Z" transform="translate(-1 -1) scale(.95)"/></>,
    upload: <><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
  }
  return <svg {...common}>{paths[name] ?? <circle cx="12" cy="12" r="8" />}</svg>
}

function App() {
  const [rules, setRules] = useState(initialRules)
  const [activeTab, setActiveTab] = useState('Tất cả đề xuất')
  const [selected, setSelected] = useState<Rule | null>(null)
  const [datasetName, setDatasetName] = useState('customer_master_q2.xlsx')
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingCount = rules.filter((rule) => rule.status === 'Cần duyệt').length
  const approvedCount = rules.filter((rule) => rule.status === 'Đã duyệt').length
  const filteredRules = activeTab === 'Tất cả đề xuất' ? rules : rules.filter((rule) => rule.status === activeTab)

  function notify(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  function acceptFile(file?: File) {
    if (!file) return
    const extension = file.name.split('.').pop()?.toLowerCase()
    if (!['csv', 'xlsx'].includes(extension ?? '')) {
      notify('MVP chỉ hỗ trợ file CSV và XLSX.')
      return
    }
    setDatasetName(file.name)
    setShowUpload(false)
    setRules(initialRules.map((rule) => ({ ...rule, status: 'Cần duyệt' })))
    notify(`Đã tải ${file.name}. Đang phân tích dữ liệu…`)
    window.setTimeout(() => notify('Phân tích hoàn tất · 3 đề xuất cần xem xét'), 1400)
  }

  function updateRule(id: string, status: RuleStatus) {
    setRules((current) => current.map((rule) => rule.id === id ? { ...rule, status } : rule))
    setSelected(null)
    notify(status === 'Đã áp dụng' ? 'Đã áp dụng luật làm sạch.' : status === 'Đã duyệt' ? 'Đã duyệt luật. Sẵn sàng áp dụng.' : 'Đã từ chối đề xuất.')
  }

  function applyApproved() {
    setRules((current) => current.map((rule) => rule.status === 'Đã duyệt' ? { ...rule, status: 'Đã áp dụng' } : rule))
    notify('Đã làm sạch dữ liệu. File gốc được giữ nguyên.')
  }

  return (
    <div className="app-shell" onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); acceptFile(event.dataTransfer.files[0]) }}>
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><span /></span><span>clearbase<span className="brand-dot">.</span></span></div>
        <div className="workspace-switch"><div className="workspace-avatar">V</div><div><strong>Vinuni workspace</strong><small>Không gian cá nhân</small></div><span className="switch-caret">⌄</span></div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">
          <button className="nav-item"><Icon name="grid" size={17} />Tổng quan</button>
          <button className="nav-item active"><Icon name="spark" size={17} />Làm sạch dữ liệu<span className="nav-count">{pendingCount}</span></button>
          <button className="nav-item"><Icon name="database" size={17} />Bộ dữ liệu</button>
          <button className="nav-item"><Icon name="clock" size={17} />Lịch sử hoạt động</button>
        </nav>
        <div className="sidebar-bottom"><button className="nav-item"><Icon name="settings" size={17} />Cài đặt</button><div className="plan-card"><div className="plan-icon"><Icon name="spark" size={16} /></div><strong>AI đang hỗ trợ bạn</strong><p>Luật làm sạch luôn được bạn duyệt trước khi áp dụng.</p><button onClick={() => notify('Bạn đang dùng bản MVP demo.')}>Tìm hiểu thêm <Icon name="arrow" size={13} /></button></div><div className="profile-row"><div className="profile-avatar">DD</div><div><strong>Do Duan</strong><small>Thành viên</small></div><span className="more">···</span></div></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={13} /><strong>Làm sạch dữ liệu</strong></div><div className="top-actions"><span className="demo-pill"><span />Môi trường demo</span><button className="help-button" onClick={() => notify('Luồng: upload → xem preview → duyệt → áp dụng.')}>? <span>Trợ giúp</span></button></div></header>
        <div className="page-wrap">
          <div className="page-heading"><div><div className="eyebrow">DATA QUALITY STUDIO <span>•</span> PHIÊN LÀM VIỆC MỚI</div><h1>Làm sạch dữ liệu</h1><p>Phát hiện điểm chưa nhất quán và chuẩn hóa dữ liệu với sự kiểm soát của bạn.</p></div><button className="button button-primary" onClick={() => fileRef.current?.click()}><Icon name="upload" size={16} /> Tải dữ liệu lên</button><input ref={fileRef} className="hidden-input" type="file" accept=".csv,.xlsx" onChange={(event) => acceptFile(event.target.files?.[0])} /></div>

          <section className="dataset-banner"><div className="dataset-file-icon"><Icon name="file" size={20} /></div><div className="dataset-info"><div className="dataset-name">{datasetName}<span className="file-tag">XLSX</span><span className="dataset-ready"><i /> Đã phân tích</span></div><div className="dataset-meta">Khách hàng Việt Nam <span>·</span> 12.486 dòng <span>·</span> 7 cột <span>·</span> Cập nhật vừa xong</div></div><button className="text-button" onClick={() => setShowUpload(true)}>Đổi dữ liệu</button><button className="icon-button" aria-label="Tùy chọn" onClick={() => notify('File gốc được giữ nguyên trong phiên này.')}>···</button></section>

          <section className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>Chất lượng tổng quan</span><span className="stat-symbol green">↗</span></div><div className="stat-value">86<span className="stat-unit">/ 100</span></div><div className="stat-foot"><span className="tiny-progress"><i style={{ width: '86%' }} /></span><span className="positive">+8.4%</span><span>so với lần trước</span></div></div>
            <div className="stat-card"><div className="stat-top"><span>Vấn đề phát hiện</span><span className="stat-symbol amber">!</span></div><div className="stat-value">1.525</div><div className="stat-foot"><span className="issue-dot" />Trên <b>3 loại trường</b> dữ liệu</div></div>
            <div className="stat-card"><div className="stat-top"><span>Đề xuất cần duyệt</span><span className="stat-symbol blue">✦</span></div><div className="stat-value">{pendingCount.toString().padStart(2, '0')}</div><div className="stat-foot"><span className="small-avatars"><i>AI</i><i>✓</i></span>AI đã phân tích <b>7 cột</b></div></div>
          </section>

          <section className="content-panel">
            <div className="panel-heading"><div><div className="section-title-row"><h2>Đề xuất làm sạch</h2><span className="ai-badge"><Icon name="spark" size={12} /> AI AGENT</span></div><p>Xem tác động trên dữ liệu mẫu trước khi duyệt luật.</p></div><button className="button button-secondary" onClick={() => notify('Đã chạy lại profile cho dữ liệu hiện tại.')}><span className="refresh-icon">↻</span> Phân tích lại</button></div>
            <div className="tabs">{['Tất cả đề xuất', 'Cần duyệt', 'Đã duyệt', 'Đã áp dụng'].map((tab) => <button key={tab} className={activeTab === tab ? 'tab active' : 'tab'} onClick={() => setActiveTab(tab)}>{tab}{tab === 'Cần duyệt' && pendingCount > 0 && <span className="tab-count">{pendingCount}</span>}</button>)}</div>
            <div className="rule-list">{filteredRules.length ? filteredRules.map((rule) => <article className="rule-row" key={rule.id}><div className={`rule-icon ${rule.color}`}>{rule.icon}</div><div className="rule-main"><div className="rule-title-line"><strong>{rule.title}</strong><span className={`status status-${rule.status === 'Cần duyệt' ? 'pending' : rule.status === 'Đã duyệt' ? 'approved' : rule.status === 'Đã áp dụng' ? 'applied' : 'rejected'}`}><i />{rule.status}</span></div><div className="rule-subline"><span className="field-chip">{rule.field}</span><span>{rule.issue}</span><span className="sub-sep">·</span><b>{rule.count}</b></div></div><div className="confidence"><span>ĐỘ TIN CẬY</span><strong>{rule.confidence}%</strong></div><button className="row-action" onClick={() => setSelected(rule)}>{rule.status === 'Cần duyệt' ? 'Xem preview' : 'Chi tiết'} <Icon name="chevron" size={14} /></button></article>) : <div className="empty-tab">Chưa có đề xuất ở trạng thái này.</div>}</div>
            <div className="panel-footer"><span><span className="footer-info">i</span> AI chỉ đề xuất. Dữ liệu chỉ thay đổi sau khi bạn duyệt và áp dụng.</span><button className="button button-primary apply-button" disabled={approvedCount === 0} onClick={applyApproved}><Icon name="check" size={15} /> Áp dụng {approvedCount > 0 ? `${approvedCount} luật đã duyệt` : 'luật đã duyệt'}</button></div>
          </section>

          <div className="bottom-grid"><section className="mini-panel"><div className="mini-heading"><div><h3>Cấu trúc dữ liệu</h3><p>7 cột được nhận diện tự động</p></div><button className="plain-arrow" onClick={() => notify('Đang hiển thị toàn bộ cấu trúc dữ liệu.')}>Xem tất cả <Icon name="arrow" size={13} /></button></div><div className="field-grid"><span><i className="field-type id">#</i> customer_id</span><span><i className="field-type text">Aa</i> full_name</span><span><i className="field-type phone">☎</i> phone</span><span><i className="field-type text">Aa</i> email</span><span><i className="field-type place">⌖</i> province</span><span className="muted-field">+ 2 cột khác</span></div></section><section className="mini-panel activity-panel"><div className="mini-heading"><div><h3>Hoạt động gần đây</h3><p>Trong phiên làm việc này</p></div><span className="activity-live"><i /> LIVE</span></div><div className="activity-line"><span className="activity-icon"><Icon name="spark" size={14} /></span><div><strong>AI hoàn tất phân tích dữ liệu</strong><small>3 đề xuất được tạo <span>·</span> Vừa xong</small></div></div></section></div>
          <footer className="page-footer"><span>Clearbase <span>©</span> 2025</span><span>Dữ liệu gốc luôn được giữ nguyên <b>·</b> <a href="#privacy" onClick={(e) => { e.preventDefault(); notify('Dữ liệu trong demo chỉ nằm trong phiên trình duyệt.') }}>Quyền riêng tư</a></span></footer>
        </div>
      </main>

      {dragging && <div className="drop-overlay"><div><Icon name="upload" size={30} /><strong>Thả file để bắt đầu</strong><span>CSV hoặc Excel (.xlsx)</span></div></div>}
      {showUpload && <div className="modal-backdrop" onClick={() => setShowUpload(false)}><div className="upload-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowUpload(false)}><Icon name="close" size={18} /></button><span className="modal-kicker">DATASET</span><h2>Chọn dữ liệu để phân tích</h2><p>Tải lên file bảng khách hàng. File gốc sẽ được giữ nguyên.</p><button className="upload-dropzone" onClick={() => fileRef.current?.click()}><span className="upload-round"><Icon name="upload" size={20} /></span><strong>Kéo thả file vào đây</strong><span>hoặc <b>chọn từ thiết bị</b></span><small>CSV hoặc XLSX · Tối đa 25 MB</small></button><div className="modal-safe"><span>⌑</span> Dữ liệu được xử lý riêng trong workspace của bạn.</div></div></div>}
      {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="preview-modal" onClick={(event) => event.stopPropagation()}><div className="preview-head"><div><span className="modal-kicker">PREVIEW LUẬT · {selected.id}</span><h2>{selected.title}</h2><p>{selected.reason}</p></div><button className="modal-close static" onClick={() => setSelected(null)}><Icon name="close" size={18} /></button></div><div className="preview-meta"><span className={`rule-icon ${selected.color}`}>{selected.icon}</span><div><strong>{selected.field}</strong><small>{selected.issue} · {selected.count}</small></div><div className="preview-confidence"><small>ĐỘ TIN CẬY</small><strong>{selected.confidence}%</strong></div></div><div className="diff-label">MẪU THAY ĐỔI <span>1 trong {selected.count}</span></div><div className="diff-box"><div><span>GIÁ TRỊ HIỆN TẠI</span><code className="before-value">{selected.before}</code></div><Icon name="arrow" size={17} /><div><span>SAU KHI CHUẨN HÓA</span><code className="after-value">{selected.after}</code></div></div><div className="preview-note"><span>i</span><div><strong>Dữ liệu gốc không bị ghi đè</strong><p>Preview minh họa tác động. Luật chỉ chạy trên toàn bộ dữ liệu sau khi bạn duyệt và chọn áp dụng.</p></div></div><div className="preview-actions"><button className="button button-quiet" onClick={() => updateRule(selected.id, 'Đã từ chối')}>Từ chối</button><button className="button button-primary" onClick={() => updateRule(selected.id, 'Đã duyệt')}><Icon name="check" size={15} /> Duyệt luật</button></div></div></div>}
      {toast && <div className="toast"><span className="toast-check">✓</span>{toast}</div>}
    </div>
  )
}

export default App
