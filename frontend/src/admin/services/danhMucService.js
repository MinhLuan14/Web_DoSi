
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Lấy danh sách danh mục
export async function layDanhSachDanhMuc() {
  const { data } = await api.get('/danh-muc')

  if (!Array.isArray(data)) {
    throw new Error('Dữ liệu danh mục từ Backend không đúng định dạng.')
  }

  return data
}

// Thêm danh mục
export async function taoDanhMuc(payload) {
  const { data } = await api.post('/danh-muc', payload)
  return data
}

// Cập nhật danh mục
export async function capNhatDanhMuc(maDanhMuc, payload) {
  if (!maDanhMuc) {
    throw new Error('Mã danh mục không hợp lệ.')
  }

  const { data } = await api.put(`/danh-muc/${maDanhMuc}`, payload)

  return data
}

// Xóa danh mục
export async function xoaDanhMuc(maDanhMuc) {
  if (!maDanhMuc) {
    throw new Error('Mã danh mục không hợp lệ')
  }
  await api.delete(`/danh-muc/${maDanhMuc}`)
}

// Xử lý thông báo lỗi
export function getDanhMucErrorMessage(error) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error
      ? error.message
      : 'Dữ liệu không hợp lệ.'
  }

  if (!error.response) {
    return 'Không thể kết nối Backend. Vui lòng kiểm tra dịch vụ và thử lại.'
  }

  const responseData = error.response.data
  const message = responseData?.message || responseData?.error

  if (typeof message === 'string') {
    if (/tên danh mục đã tồn tại/i.test(message)) {
      return 'Tên danh mục đã tồn tại.'
    }

    return message
  }

  if (error.response.status === 409) {
    return 'Không thể xóa danh mục đang được sử dụng.'
  }

  return 'Backend từ chối yêu cầu. Vui lòng kiểm tra dữ liệu và thử lại.'
}
