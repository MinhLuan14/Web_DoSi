import { useMemo, useState } from 'react'

const emptyForm = {
  tenDanhMuc: '',
  capDanhMuc: '1',
  maDanhMucCha: '',
  moTa: '',
  trangThai: true,
}

function normalizeName(value) {
  return value.trim().replace(/\s+/g, ' ')
}

export default function DanhMucForm({ category, categories, onCancel, onSubmit, submitting }) {
  const [form, setForm] = useState(() => category ? {
    tenDanhMuc: category.tenDanhMuc || '',
    capDanhMuc: String(category.capDanhMuc || 1),
    maDanhMucCha: String(category.danhMucCha?.maDanhMuc ?? category.maDanhMucCha ?? ''),
    moTa: category.moTa || '',
    trangThai: category.trangThai !== false,
  } : emptyForm)
  const [validationError, setValidationError] = useState('')

  const level = Number(form.capDanhMuc)
  const parentOptions = useMemo(() => {
    if (level === 1) return []

    const excludedIds = new Set()

    // Nếu đang sửa thì loại chính danh mục đó
    if (category?.maDanhMuc != null) {
      excludedIds.add(Number(category.maDanhMuc))
    }

    // Loại tất cả danh mục con và cháu của danh mục đang sửa
    let changed = true

    while (changed) {
      changed = false

      categories.forEach((item) => {
        const parentId = Number(
          item.danhMucCha?.maDanhMuc ?? item.maDanhMucCha
        )

        if (
          excludedIds.has(parentId) &&
          !excludedIds.has(Number(item.maDanhMuc))
        ) {
          excludedIds.add(Number(item.maDanhMuc))
          changed = true
        }
      })
    }

    return categories.filter((item) => (
      Number(item.capDanhMuc) === level - 1 &&
      !excludedIds.has(Number(item.maDanhMuc))
    ))
  }, [categories, category, level])
  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setValidationError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const tenDanhMuc = normalizeName(form.tenDanhMuc)
    if (!tenDanhMuc) {
      setValidationError('Vui lòng nhập tên danh mục.')
      return
    }
    if (level < 1 || level > 3) {
      setValidationError('Cấp danh mục không hợp lệ.')
      return
    }
    if (level > 1 && !form.maDanhMucCha) {
      setValidationError(`Vui lòng chọn danh mục cha cấp ${level - 1}.`)
      return
    }
    if (category && categories.some((item) => (
      (item.danhMucCha?.maDanhMuc ?? item.maDanhMucCha) === category.maDanhMuc &&
      Number(item.capDanhMuc) !== level + 1
    ))) {
      setValidationError('Không thể đổi cấp danh mục khi cấp này không còn phù hợp với danh mục con.')
      return
    }
    if (category && categories.some((item) => (
      item.maDanhMuc !== category.maDanhMuc &&
      Number(item.capDanhMuc) === level &&
      (item.danhMucCha?.maDanhMuc ?? item.maDanhMucCha ?? null) === (level === 1 ? null : Number(form.maDanhMucCha)) &&
      normalizeName(item.tenDanhMuc || '').toLocaleLowerCase() === tenDanhMuc.toLocaleLowerCase()
    ))) {
      setValidationError('Tên danh mục đã tồn tại trong cùng cấp và danh mục cha.')
      return
    }

    const payload = {
      tenDanhMuc,
      capDanhMuc: level,
      danhMucCha: level === 1 ? null : { maDanhMuc: Number(form.maDanhMucCha) },
      moTa: normalizeName(form.moTa),
      trangThai: Boolean(form.trangThai),
    }
    await onSubmit(payload)
  }

  return (
    <form className="category-form" onSubmit={handleSubmit} noValidate>
      <label className="form-field">
        <span>Tên danh mục <i>*</i></span>
        <input
          autoFocus
          type="text"
          maxLength={100}
          value={form.tenDanhMuc}
          placeholder="Ví dụ: Áo sơ mi"
          onChange={(event) => updateField('tenDanhMuc', event.target.value)}
        />
      </label>

      <div className="form-row">
        <label className="form-field">
          <span>Cấp danh mục <i>*</i></span>
          <select
            value={form.capDanhMuc}
            onChange={(event) => {
              const capDanhMuc = event.target.value
              setForm((current) => ({ ...current, capDanhMuc, maDanhMucCha: '' }))
              setValidationError('')
            }}
          >
            <option value="1">Cấp 1</option>
            <option value="2">Cấp 2</option>
            <option value="3">Cấp 3</option>
          </select>
        </label>
        <label className="form-field">
          <span>Danh mục cha {level > 1 && <i>*</i>}</span>
          <select
            value={form.maDanhMucCha}
            onChange={(e) => updateField('maDanhMucCha', e.target.value)}
          >
            <option value="">-- Chọn danh mục cha --</option>

            {parentOptions.map((item) => (
              <option key={item.maDanhMuc} value={item.maDanhMuc}>
                {item.tenDanhMuc}
              </option>
            ))}
          </select>
          {level > 1 && parentOptions.length === 0 && (
            <small className="field-hint">Chưa có danh mục cấp {level - 1} phù hợp.</small>
          )}
        </label>
      </div>

      <label className="form-field">
        <span>Mô tả</span>
        <textarea
          rows={3}
          maxLength={255}
          value={form.moTa}
          placeholder="Nhập mô tả ngắn cho danh mục"
          onChange={(event) => updateField('moTa', event.target.value)}
        />
        <small className="field-hint form-character-count">{form.moTa.length}/255 ký tự</small>
      </label>

      <label className="status-switch">
        <input
          type="checkbox"
          checked={form.trangThai}
          onChange={(event) => updateField('trangThai', event.target.checked)}
        />
        <span className="switch-track" />
        <span className="switch-copy"><strong>Đang hoạt động</strong><small>Danh mục có thể hiển thị trong cửa hàng</small></span>
      </label>

      {validationError && <p className="form-error" role="alert">{validationError}</p>}

      <div className="modal-actions">
        <button className="button button-secondary" type="button" onClick={onCancel}>Hủy</button>
        <button className="button button-primary" type="submit" disabled={submitting}>
          {submitting ? 'Đang lưu...' : category ? 'Lưu thay đổi' : 'Tạo danh mục'}
        </button>
      </div>
    </form>
  )
}
