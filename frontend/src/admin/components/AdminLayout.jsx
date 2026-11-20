import { useState } from 'react'
import { Menu, Shirt, Tags, X } from 'lucide-react'

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <button
          className="admin-overlay"
          type="button"
          aria-label="Đóng menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`admin-sidebar${sidebarOpen ? ' is-open' : ''}`}>
        <a className="admin-brand" href="/" aria-label="FITSO Admin">
          <span className="admin-brand-mark"><Shirt size={19} strokeWidth={2.2} /></span>
          <span>FITSO<span className="admin-brand-caption">ADMIN</span></span>
          <button
            className="sidebar-close"
            type="button"
            aria-label="Đóng menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={19} />
          </button>
        </a>
        <div className="sidebar-section-label">QUẢN LÝ CỬA HÀNG</div>
        <nav className="admin-navigation" aria-label="Menu quản trị">
          <a className="admin-nav-item is-active" href="#danh-muc" onClick={() => setSidebarOpen(false)}>
            <Tags size={18} />
            <span>Danh mục</span>
          </a>
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-status-dot" />
          Bảng điều khiển FITSO
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            className="mobile-menu-button"
            type="button"
            aria-label="Mở menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="topbar-context">
            <span>Quản trị</span>
            <span className="topbar-divider">/</span>
            <strong>Danh mục</strong>
          </div>
          <div className="topbar-profile">
            <span className="profile-avatar">F</span>
            <span className="profile-label">Quản trị viên</span>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}
