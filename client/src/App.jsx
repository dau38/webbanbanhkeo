import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TrangChu from './TrangChu';
import QuanLy from './QuanLy';
import DangNhap from './DangNhap';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1. Đường link mặc định dẫn thẳng vào Tiệm Bánh Kẹo dành cho khách mua hàng */}
        <Route path="/" element={<TrangChu />} />
        
        {/* 2. Đường link /admin dành cho Đậu vào quản lý kho nhập/xóa bánh kẹo (Có hệ thống bảo mật check quyền) */}
        <Route path="/admin" element={<QuanLy />} />
        
        {/* 3. Đường link /dangnhap hiển thị Form đăng nhập/đăng ký tích hợp icon thông minh */}
        <Route path="/dangnhap" element={<DangNhap />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;