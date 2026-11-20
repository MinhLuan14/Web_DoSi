import { AlertTriangle, X } from 'lucide-react'

export default function XacNhanXoa({ category, childCount, productCount, onClose, onConfirm, submitting }) {
  const isInUse = childCount > 0 || productCount > 0

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !submitting) onClose()
    }}>
      <section className="dialog-card delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title">
        <div className="dialog-header">
          <div className="delete-heading">
            <span className="warning-icon"><AlertTriangle size={21} /></span>
            <div>
              <h2 id="delete-dialog-title">Xóa danh mục?</h2>
              <p>Thao tác này cần được xác nhận.</p>
            </div>
          </div>
          <button className="icon-button dialog-close" type="button" aria-label="Đóng" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <div className="delete-description">
          Bạn đang chọn danh mục <strong>“{category.tenDanhMuc}”</strong>.
          {isInUse && (
            <div className="delete-warning">
              Danh mục có {childCount > 0 ? `${childCount} danh mục con` : ''}
              {childCount > 0 && productCount > 0 ? ' và ' : ''}
              {productCount > 0 ? `${productCount} sản phẩm liên kết` : ''}. Backend cần kiểm tra quan hệ trước khi xóa.
            </div>
          )}
          <div className="api-notice">
            {isInUse
              ? 'Không thể xóa danh mục đang có danh mục con hoặc sản phẩm liên kết.'
              : 'Danh mục sẽ bị xóa khỏi hệ thống sau khi bạn xác nhận.'}
          </div>        </div>
        <div className="modal-actions">
          <button className="button button-secondary" type="button" onClick={onClose}>Đóng</button>
          <button
            className="button button-danger"
            type="button"
            disabled={submitting || isInUse}
            onClick={onConfirm}
          >
            {submitting ? 'Đang xử lý...' : 'Xác nhận xóa'}
          </button>
        </div>
      </section>
    </div>
  )
}
