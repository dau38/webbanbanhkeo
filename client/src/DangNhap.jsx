import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function DangNhap() {
  const [isDangKy, setIsDangKy] = useState(false); // Chuyển đổi giữa Đăng nhập và Đăng ký
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // ĐỊA CHỈ CHUẨN ĐÉT ĐỂ GỌI ĐẾN SERVER.JS
    const duongDan = isDangKy ? 'http://localhost:5000/api/auth/dangky' : 'http://localhost:5000/api/auth/dangnhap';
    
    try {
      console.log("Đang gửi dữ liệu đến:", duongDan);
      const res = await fetch(duongDan, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, matKhau })
      });
      
      const data = await res.json();

      if (res.ok) {
        alert(data.message);
        if (!isDangKy) {
          // ĐĂNG NHẬP THÀNH CÔNG: Lưu "Vé thông hành" vào trình duyệt
          localStorage.setItem('token', data.token);
          localStorage.setItem('userEmail', data.user.email);
          localStorage.setItem('userVaiTro', data.user.vaiTro);

          // Nếu là admin thì dẫn vào thẳng trang quản lý, ngược lại về trang chủ
          if (data.user.vaiTro === 'admin') {
            navigate('/admin');
          } else {
            navigate('/');
          }
        } else {
          setIsDangKy(false); // Đăng ký xong thì chuyển sang màn hình đăng nhập
        }
      } else {
        alert("Thất bại: " + data.message);
      }
    } catch (err) {
      console.error("Lỗi kết nối nghiêm trọng:", err);
      alert("Không thể kết nối đến server cổng 5000! Đậu kiểm tra lại file DangNhap.jsx hoặc server.js nhé!");
    }
  };

  return (
    <div style={{ fontFamily: 'sans-serif', backgroundColor: '#fcf3cf', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ backgroundColor: '#fff', padding: '40px', borderRadius: '16px', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
        <h2 style={{ color: '#e67e22', marginBottom: '30px' }}>
          {isDangKy ? "📝 ĐĂNG KÝ THÀNH VIÊN" : "🔑 ĐĂNG NHẬP TIỆM KẸO"}
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ border: '2px solid #f9e79f', borderRadius: '8px', padding: '10px 15px' }}>
            <input type="email" placeholder="Nhập Email của Đậu..." value={email} onChange={(e) => setEmail(e.target.value)} required style={{ border: 'none', outline: 'none', width: '100%', fontSize: '15px' }} />
          </div>

          <div style={{ border: '2px solid #f9e79f', borderRadius: '8px', padding: '10px 15px' }}>
            <input type="password" placeholder="Nhập Mật khẩu..." value={matKhau} onChange={(e) => setMatKhau(e.target.value)} required style={{ border: 'none', outline: 'none', width: '100%', fontSize: '15px' }} />
          </div>

          <button type="submit" style={{ padding: '12px', backgroundColor: '#e67e22', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
            {isDangKy ? "Đăng Ký Ngay" : "Đăng Nhập Sếp Tổng"}
          </button>
        </form>

        <p style={{ marginTop: '20px', fontSize: '14px', color: '#7f8c8d' }}>
          {isDangKy ? "Đã có tài khoản rồi? " : "Chưa có tài khoản? "}
          <span onClick={() => setIsDangKy(!isDangKy)} style={{ color: '#2980b9', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}>
            {isDangKy ? "Đăng nhập tại đây" : "Đăng ký thành viên mới"}
          </span>
        </p>
      </div>
    </div>
  );
}

export default DangNhap;