import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Plus, RefreshCw, Search, Tags } from 'lucide-react'
import AdminLayout from '../components/AdminLayout.jsx'
import DanhMucModal from '../components/danh-muc/DanhMucModal.jsx'
import DanhMucTable from '../components/danh-muc/DanhMucTable.jsx'
import XacNhanXoa from '../components/danh-muc/XacNhanXoa.jsx'
import {
  capNhatDanhMuc,
  getDanhMucErrorMessage,
  layDanhSachDanhMuc,
  taoDanhMuc,
  xoaDanhMuc,
} from '../services/danhMucService.js'
import '../styles/admin-layout.css'
import '../styles/danh-muc.css'

const PAGE_SIZE = 8

function getCategoryId(category) {
  return category.maDanhMuc
}

function getParentId(category) {
  return category.danhMucCha?.maDanhMuc ?? category.maDanhMucCha ?? null
}

function getDescendantCount(category, categories) {
  const descendantIds = new Set([getCategoryId(category)])
  let changed = true
  while (changed) {
    changed = false
    categories.forEach((item) => {
      if (descendantIds.has(getParentId(item)) && !descendantIds.has(getCategoryId(item))) {
        descendantIds.add(getCategoryId(item))
        changed = true
      }
    })
  }
  return descendantIds.size - 1
}

export default function DanhMucPage() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [modalCategory, setModalCategory] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteCategory, setDeleteCategory] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimeout = useRef(null)

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimeout.current) window.clearTimeout(toastTimeout.current)
    setToast({ message, type })
    toastTimeout.current = window.setTimeout(() => setToast(null), 4200)
  }, [])

  useEffect(() => () => {
    if (toastTimeout.current) window.clearTimeout(toastTimeout.current)
  }, [])

  const loadCategories = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await layDanhSachDanhMuc()
      setCategories(data)
    } catch (error) {
      setLoadError(getDanhMucErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    async function fetchCategories() {
      try {
        const data = await layDanhSachDanhMuc()
        if (active) setCategories(data)
      } catch (error) {
        if (active) setLoadError(getDanhMucErrorMessage(error))
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchCategories()
    return () => {
      active = false
    }
  }, [])

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    return categories
      .filter((category) => !normalizedSearch || (category.tenDanhMuc || '').toLocaleLowerCase().includes(normalizedSearch))
      .filter((category) => !levelFilter || Number(category.capDanhMuc) === Number(levelFilter))
      .filter((category) => statusFilter === '' || (category.trangThai === false ? 'inactive' : 'active') === statusFilter)
      .sort((a, b) => Number(a.capDanhMuc) - Number(b.capDanhMuc) || String(a.tenDanhMuc).localeCompare(String(b.tenDanhMuc), 'vi'))
  }, [categories, search, levelFilter, statusFilter])

  const pageCount = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const visibleCategories = filteredCategories.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  function openCreateModal() {
    setModalCategory(null)
    setFormOpen(true)
  }

  function closeForm() {
    if (!submitting) setFormOpen(false)
  }

  async function handleSubmit(payload) {
    setSubmitting(true)
    try {
      if (modalCategory) {
        await capNhatDanhMuc(modalCategory.maDanhMuc, payload)
        showToast('Cập nhật danh mục thành công.')
      } else {
        await taoDanhMuc(payload)
        showToast('Thêm danh mục thành công.')
      }
      setFormOpen(false)
      await loadCategories()
    } catch (error) {
      showToast(getDanhMucErrorMessage(error), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteCategory?.maDanhMuc) {
      showToast('Không tìm thấy mã danh mục cần xóa.', 'error')
      return
    }

    setSubmitting(true)

    try {
      await xoaDanhMuc(deleteCategory.maDanhMuc)

      showToast('Xóa danh mục thành công.')

      setDeleteCategory(null)

      await loadCategories()
    } catch (error) {
      showToast(getDanhMucErrorMessage(error), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const activeCount = categories.filter((category) => category.trangThai !== false).length

  return (
    <AdminLayout>
      <div className="category-page" id="danh-muc">
        <div className="page-heading">
          <div>
            <div className="eyebrow">CATALOG MANAGEMENT</div>
            <h1>Quản lý danh mục</h1>
            <p>Tổ chức danh mục sản phẩm theo cấu trúc cửa hàng FITSO.</p>
          </div>
          <button className="button button-primary create-button" type="button" onClick={openCreateModal}>
            <Plus size={18} /> Thêm danh mục
          </button>
        </div>

        <section className="category-summary" aria-label="Tổng quan danh mục">
          <div className="summary-icon"><Tags size={20} /></div>
          <div><span>Tổng danh mục</span><strong>{loading ? '—' : categories.length}</strong></div>
          <div className="summary-divider" />
          <div className="summary-detail"><span>Đang hoạt động</span><strong>{loading ? '—' : activeCount}</strong></div>
          <div className="summary-hint">Được sắp xếp theo cấp danh mục</div>
        </section>

        <section className="category-list-section">
          <div className="list-heading">
            <div>
              <h2>Danh sách danh mục</h2>
              <p>Quản lý danh mục và các cấp phân loại sản phẩm.</p>
            </div>
            <span className="result-count">{filteredCategories.length} mục</span>
          </div>

          <div className="category-filters">
            <label className="search-field">
              <Search size={17} />
              <input
                type="search"
                placeholder="Tìm theo tên danh mục..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
              />
            </label>
            <select aria-label="Lọc theo cấp danh mục" value={levelFilter} onChange={(event) => {
              setLevelFilter(event.target.value)
              setPage(1)
            }}>
              <option value="">Tất cả cấp</option>
              <option value="1">Cấp 1</option>
              <option value="2">Cấp 2</option>
              <option value="3">Cấp 3</option>
            </select>
            <select aria-label="Lọc theo trạng thái" value={statusFilter} onChange={(event) => {
              setStatusFilter(event.target.value)
              setPage(1)
            }}>
              <option value="">Tất cả trạng thái</option>
              <option value="active">Hoạt động</option>
              <option value="inactive">Ngừng bán</option>
            </select>
          </div>

          {loading ? (
            <div className="state-card loading-state" role="status">
              <span className="loading-spinner" />
              <strong>Đang tải danh mục...</strong>
              <span>Đang kết nối với Backend FITSO</span>
            </div>
          ) : loadError ? (
            <div className="state-card error-state" role="alert">
              <span className="state-icon"><AlertCircle size={22} /></span>
              <strong>Không tải được danh mục</strong>
              <span>{loadError}</span>
              <button className="button button-secondary" type="button" onClick={loadCategories}>
                <RefreshCw size={16} /> Thử lại
              </button>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="state-card empty-state">
              <span className="empty-icon"><Tags size={22} /></span>
              <strong>{categories.length === 0 ? 'Chưa có danh mục nào' : 'Không tìm thấy danh mục phù hợp'}</strong>
              <span>{categories.length === 0 ? 'Tạo danh mục đầu tiên để bắt đầu sắp xếp sản phẩm.' : 'Thử thay đổi từ khóa hoặc bộ lọc.'}</span>
              {categories.length === 0 && (
                <button className="button button-primary" type="button" onClick={openCreateModal}>
                  <Plus size={17} /> Thêm danh mục
                </button>
              )}
            </div>
          ) : (
            <DanhMucTable
              categories={visibleCategories}
              allCategories={categories}
              page={currentPage}
              pageSize={PAGE_SIZE}
              total={filteredCategories.length}
              onPageChange={setPage}
              onEdit={(category) => {
                setModalCategory(category)
                setFormOpen(true)
              }}
              onDelete={setDeleteCategory}
            />
          )}
        </section>
      </div>

      {formOpen && (
        <DanhMucModal
          category={modalCategory}
          categories={categories}
          onClose={closeForm}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}
      {deleteCategory && (
        <XacNhanXoa
          category={deleteCategory}
          childCount={getDescendantCount(deleteCategory, categories)}
          productCount={Array.isArray(deleteCategory.sanPhams) ? deleteCategory.sanPhams.length : 0}
          onClose={() => {
            if (!submitting) setDeleteCategory(null)
          }}
          onConfirm={handleDelete}
          submitting={submitting}
        />
      )}
      {toast && (
        <div className={`toast-message toast-${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
          <span className="toast-indicator" />
          {toast.message}
          <button type="button" aria-label="Đóng thông báo" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </AdminLayout>
  )
}
