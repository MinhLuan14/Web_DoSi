import { ChevronLeft, ChevronRight, Edit2, FolderTree, Trash2 } from 'lucide-react'

export default function DanhMucTable({
  categories,
  allCategories,
  page,
  pageSize,
  total,
  onPageChange,
  onEdit,
  onDelete,
}) {
  const parentMap = new Map(allCategories.map((category) => [category.maDanhMuc, category]))
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, total)

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="category-table">
          <thead>
            <tr>
              <th className="column-index">STT</th>
              <th>Mã danh mục</th>
              <th>Tên danh mục</th>
              <th>Cấp</th>
              <th>Danh mục cha</th>
              <th>Mô tả</th>
              <th>Trạng thái</th>
              <th className="column-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category, index) => {
              const parentId = category.danhMucCha?.maDanhMuc ?? category.maDanhMucCha
              const parent = parentMap.get(parentId) || category.danhMucCha
              return (
                <tr key={category.maDanhMuc ?? `${category.tenDanhMuc}-${index}`}>
                  <td className="column-index muted-cell">{firstItem + index}</td>
                  <td><span className="category-code">DM-{category.maDanhMuc ?? '—'}</span></td>
                  <td>
                    <div className="category-name-cell" style={{ '--category-indent': `${Math.max(0, (Number(category.capDanhMuc) - 1) * 18)}px` }}>
                      <span className="category-tree-mark" aria-hidden="true">
                        {Number(category.capDanhMuc) > 1 ? '└' : <FolderTree size={15} />}
                      </span>
                      <strong>{category.tenDanhMuc || 'Chưa đặt tên'}</strong>
                    </div>
                  </td>
                  <td><span className={`level-badge level-${category.capDanhMuc}`}>Cấp {category.capDanhMuc}</span></td>
                  <td className="parent-cell">{parent?.tenDanhMuc || (Number(category.capDanhMuc) === 1 ? '—' : 'Không xác định')}</td>
                  <td className="description-cell" title={category.moTa || ''}>{category.moTa || '—'}</td>
                  <td>
                    <span className={`status-badge ${category.trangThai === false ? 'status-inactive' : 'status-active'}`}>
                      <span />
                      {category.trangThai === false ? 'Ngừng bán' : 'Hoạt động'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="icon-button" title="Chỉnh sửa" aria-label={`Chỉnh sửa ${category.tenDanhMuc}`} onClick={() => onEdit(category)}>
                        <Edit2 size={16} />
                      </button>
                      <button type="button" className="icon-button danger-action" title="Xóa" aria-label={`Xóa ${category.tenDanhMuc}`} onClick={() => onDelete(category)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="table-pagination">
        <span>Hiển thị <strong>{firstItem}–{lastItem}</strong> trong <strong>{total}</strong> danh mục</span>
        <div className="pagination-controls">
          <button type="button" className="page-button" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft size={17} />
          </button>
          <span className="page-indicator">Trang <strong>{page}</strong> / {pageCount}</span>
          <button type="button" className="page-button" aria-label="Trang sau" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}
