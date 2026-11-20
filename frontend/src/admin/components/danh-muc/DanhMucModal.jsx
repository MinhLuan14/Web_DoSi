import { X } from 'lucide-react'
import DanhMucForm from './DanhMucForm.jsx'

export default function DanhMucModal({ category, categories, onClose, onSubmit, submitting }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !submitting) onClose()
    }}>
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
        <div className="dialog-header">
          <div>
            <h2 id="category-dialog-title">{category ? 'Chỉnh sửa danh mục' : 'Thêm danh mục'}</h2>
            <p>{category ? 'Cập nhật thông tin danh mục trong cửa hàng.' : 'Tạo danh mục mới cho hệ thống FITSO.'}</p>
          </div>
          <button className="icon-button dialog-close" type="button" aria-label="Đóng" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <DanhMucForm
          key={category?.maDanhMuc ?? 'new-category'}
          category={category}
          categories={categories}
          onCancel={onClose}
          onSubmit={onSubmit}
          submitting={submitting}
        />
      </section>
    </div>
  )
}
