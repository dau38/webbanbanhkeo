import { useState, useEffect, useRef } from 'react';

function QuanLy() {
  const vaiTro = localStorage.getItem('userVaiTro');
  if (vaiTro !== 'admin') {
    return (
      <div style={{ textAlign: 'center', marginTop: '100px', fontFamily: 'sans-serif' }}>
        <h1 style={{ color: '#e74c3c' }}>🛑 Khu vực cấm truy cập!</h1>
        <p>Chỉ sếp tổng Admin mới có quyền truy cập trang quản trị này.</p>
        <a href="/dangnhap">➡️ Quay lại Đăng Nhập</a>
      </div>
    );
  }

  const [danhSach, setDanhSach] = useState([]);
  const [tatCaDonHang, setTatCaDonHang] = useState([]);
  const [ten, setTen] = useState(''); const [loai, setLoai] = useState(''); const [gia, setGia] = useState(''); const [soLuong, setSoLuong] = useState('');

  // STATE ĐIỀU PHỐI CHAT ADMIN
  const [danhSachKhachChat, setDanhSachKhachChat] = useState([]); 
  const [phongDangChon, setPhongDangChon] = useState('');        
  const [tinNhansAdmin, setTinNhansAdmin] = useState([]);       
  const [tinMoiAdmin, setTinMoiAdmin] = useState('');
  const cuonChatAdminRef = useRef(null);

  // Dùng useRef để ghi nhớ số lượng tin nhắn cũ, phục vụ việc so sánh phát âm thanh
  const soLuongTinCuRef = useRef(0);

  const API_URL = 'http://localhost:5000/api/banhkeo';

  const taiDuLieuKho = async () => { try { const res = await fetch(API_URL); setDanhSach(await res.json()); } catch (err) { console.error(err); } };
  const taiTatCaDonHang = async () => { try { const res = await fetch('http://localhost:5000/api/donhang/tatca'); setTatCaDonHang(await res.json()); } catch (err) { console.error(err); } };

  const taiDanhSachKhachChat = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/chat-danhsach/khach');
      if (res.ok) setDanhSachKhachChat(await res.json());
    } catch (err) { console.error(err); }
  };

  const taiTinNhansAdmin = async () => {
    if (!phongDangChon) return;
    try {
      const res = await fetch(`http://localhost:5000/api/chat/${phongDangChon}`);
      if (res.ok) {
        const duLieuTinNhans = await res.json();
        
        // 🔔 THUẬT TOÁN PHÁT ÂM THANH KHI CÓ TIN NHẮN MỚI TỪ KHÁCH HÀNG
        if (duLieuTinNhans.length > soLuongTinCuRef.current) {
          const tinNhanCuoi = duLieuTinNhans[duLieuTinNhans.length - 1];
          // Nếu có tin nhắn mới VÀ tin nhắn đó KHÔNG PHẢI của admin gửi
          if (soLuongTinCuRef.current > 0 && tinNhanCuoi && tinNhanCuoi.nguoiGui !== 'admin@dau.com') {
            // Phát tiếng chuông báo hiệu trực tuyến
            const chuongBao = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-500.wav');
            chuongBao.volume = 0.6; // Đặt âm lượng vừa phải (60%)
            chuongBao.play().catch(e => console.log("Trình duyệt chặn phát âm thanh tự động:", e));
          }
        }
        
        // Cập nhật lại số lượng tin nhắn hiện tại vào Ref
        soLuongTinCuRef.current = duLieuTinNhans.length;
        setTinNhansAdmin(duLieuTinNhans);
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    taiDuLieuKho();
    taiTatCaDonHang();
    taiDanhSachKhachChat();
    
    const idIntervalDanhSach = setInterval(taiDanhSachKhachChat, 4000); 
    return () => clearInterval(idIntervalDanhSach);
  }, []);

  useEffect(() => {
    if (!phongDangChon) {
      soLuongTinCuRef.current = 0; // Reset số lượng tin khi đổi phòng hoặc chưa chọn phòng
      return;
    }
    
    taiTinNhansAdmin(); 
    const idIntervalTin = setInterval(() => { taiTinNhansAdmin(); }, 1500); 

    return () => {
      clearInterval(idIntervalTin);
    };
  }, [phongDangChon]);

  // Khi đổi sang tài khoản khách khác, reset lại biến đếm để không bị kêu lặp tin cũ
  useEffect(() => {
    soLuongTinCuRef.current = 0;
  }, [phongDangChon]);

  useEffect(() => {
    if (cuonChatAdminRef.current) {
      cuonChatAdminRef.current.scrollTop = cuonChatAdminRef.current.scrollHeight;
    }
  }, [tinNhansAdmin]);

  const handleAdminGuiTin = async (e) => {
    e.preventDefault();
    if (!tinMoiAdmin.trim() || !phongDangChon) return;

    const nộiDungAdminMuốnGửi = tinMoiAdmin;
    setTinMoiAdmin(''); 

    try {
      const res = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phongChat: phongDangChon, 
          nguoiGui: 'admin@dau.com',
          noiDung: nộiDungAdminMuốnGửi
        })
      });
      if (res.ok) { taiTinNhansAdmin(); }
    } catch (err) { console.error("Lỗi gửi tin admin:", err); }
  };

  const handleThemBanh = async (e) => {
    e.preventDefault();
    try {
      await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ten, loai, gia: Number(gia), soLuong: Number(soLuong) }) });
      setTen(''); setLoai(''); setGia(''); setSoLuong(''); taiDuLieuKho();
    } catch (err) { console.error(err); }
  };

  const handleXoaBanh = async (id) => { if (window.confirm("Xóa kẹo khỏi kho?")) { await fetch(`${API_URL}/${id}`, { method: 'DELETE' }); taiDuLieuKho(); } };
  const handleXoaDonHang = async (id) => { if (window.confirm("Hủy đơn hàng?")) { await fetch(`http://localhost:5000/api/donhang/${id}`, { method: 'DELETE' }); taiTatCaDonHang(); } };

  return (
    <div style={{ maxWidth: '1100px', margin: '30px auto', padding: '20px', fontFamily: 'sans-serif' }}>
      
      {/* KHUNG TIÊU ĐỀ HEADER CAO CẤP PHÍA TRÊN */}
      <header style={{ 
        backgroundColor: '#fff', 
        padding: '20px 30px', 
        borderRadius: '12px', 
        boxShadow: '0 4px 15px rgba(0,0,0,0.06)', 
        borderLeft: '6px solid #e67e22',
        marginBottom: '35px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, color: '#2c3e50', fontSize: '22px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            ⚙️ HỆ THỐNG QUẢN TRỊ VIÊN - TIỆM KẸO ĐẬU ĐẬU
          </h2>
          <a href="/" style={{ textDecoration: 'none', color: '#e67e22', fontWeight: 'bold', fontSize: '15px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #e67e22', backgroundColor: '#fdf6f0' }}>
            🏠 Quay lại Trang Chủ
          </a>
        </div>
        <div style={{ fontSize: '14px', color: '#7f8c8d', borderTop: '1px dashed #eaeded', paddingTop: '8px', marginTop: '4px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ color: '#e67e22' }}>●</span> TRUNG TÂM ĐIỀU PHỐI TƯ VẤN VÀ CẬP NHẬT KHO HÀNG THỜI GIAN THỰC (ĐÃ BẬT CHUÔNG BÁO 🔔)
        </div>
      </header>

      {/* --- 💬 KHU VỰC ĐIỀU PHỐI CHAT ADMIN --- */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 2fr', 
        gap: '20px', 
        height: '450px', 
        backgroundColor: '#fff', 
        borderRadius: '8px', 
        border: '2px solid #e67e22', 
        padding: '15px', 
        marginBottom: '40px', 
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        boxSizing: 'border-box'
      }}>
        
        {/* CỘT TRÁI - DANH SÁCH TÊN KHÁCH ĐANG CHAT */}
        <div style={{ borderRight: '1px solid #eaeded', paddingRight: '10px', overflowY: 'auto' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#7f8c8d' }}>📩 Khách hàng nhắn gần đây</h4>
          {danhSachKhachChat.length === 0 ? <p style={{ fontSize: '13px', color: '#95a5a6' }}>Chưa có tin nhắn nào từ khách hàng.</p> : (
            danhSachKhachChat.map((emailKhach) => (
              <div key={emailKhach} onClick={() => setPhongDangChon(emailKhach)} style={{ padding: '10px', borderRadius: '6px', backgroundColor: phongDangChon === emailKhach ? '#e67e22' : '#f4f6f7', color: phongDangChon === emailKhach ? 'white' : '#2c3e50', fontWeight: 'bold', fontSize: '14px', marginBottom: '8px', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                👤 {emailKhach}
              </div>
            ))
          )}
        </div>

        {/* CỘT PHẢI - NỘI DUNG CUỘC TRÒ CHUYỆN */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
          {phongDangChon ? (
            <>
              {/* TẦNG 1 */}
              <div style={{ paddingBottom: '8px', borderBottom: '1px solid #eaeded', fontWeight: 'bold', color: '#2980b9', flexShrink: 0 }}>
                👉 Đang trả lời khách: {phongDangChon}
              </div>
              
              {/* TẦNG 2 */}
              <div ref={cuonChatAdminRef} style={{ 
                flex: 1, 
                overflowY: 'auto', 
                padding: '10px 0', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '8px' 
              }}>
                {tinNhansAdmin.map((tin) => {
                  const laAdmin = tin.nguoiGui === 'admin@dau.com';
                  return (
                    <div key={tin._id} style={{ display: 'flex', justifyContent: laAdmin ? 'flex-end' : 'flex-start' }}>
                      <div style={{ 
                        maxWidth: '80%', 
                        padding: '8px 12px', 
                        borderRadius: laAdmin ? '12px 12px 0 12px' : '12px 12px 12px 0', 
                        backgroundColor: laAdmin ? '#2980b9' : '#eaeded', 
                        color: laAdmin ? 'white' : '#2c3e50', 
                        fontSize: '14px',
                        wordBreak: 'break-word'
                      }}>
                        {tin.noiDung}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* TẦNG 3 */}
              <form onSubmit={handleAdminGuiTin} style={{ display: 'flex', gap: '10px', paddingTop: '8px', borderTop: '1px solid #eaeded', flexShrink: 0, backgroundColor: '#fff' }}>
                <input type="text" placeholder={`Trả lời ${phongDangChon}...`} value={tinMoiAdmin} onChange={(e) => setTinMoiAdmin(e.target.value)} style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px', outline: 'none' }} />
                <button type="submit" style={{ padding: '8px 15px', backgroundColor: '#2980b9', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Gửi</button>
              </form>
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#95a5a6', fontStyle: 'italic' }}>⬅️ Chọn một tài khoản khách hàng ở bên trái để nhắn tin tư vấn trực tiếp Đậu nhé!</div>
          )}
        </div>
      </div>

      {/* FORM NHẬP KHO */}
      <form onSubmit={handleThemBanh} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', backgroundColor: '#f9f9f9', padding: '20px', borderRadius: '8px', marginBottom: '30px' }}>
        <h3 style={{ gridColumn: 'span 2', margin: '0 0 10px 0', color: '#d35400' }}>➕ Nhập Thêm Hàng Mới Về Kho</h3>
        <div><label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Tên bánh kẹo:</label><input type="text" value={ten} onChange={(e) => setTen(e.target.value)} required style={{ width: '95%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} /></div>
        <div><label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Loại (Hộp/Gói/Viên):</label><input type="text" value={loai} onChange={(e) => setLoai(e.target.value)} required style={{ width: '95%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} /></div>
        <div><label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Giá bán (VNĐ):</label><input type="number" value={gia} onChange={(e) => setGia(e.target.value)} required style={{ width: '95%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} /></div>
        <div><label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Số lượng nhập kho:</label><input type="number" value={soLuong} onChange={(e) => setSoLuong(e.target.value)} required style={{ width: '95%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} /></div>
        <button type="submit" style={{ gridColumn: 'span 2', padding: '12px', backgroundColor: '#2ecc71', color: 'white', border: 'none', borderRadius: '5px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', marginTop: '10px' }}>Thêm Vào Kho Hệ Thống</button>
      </form>

      {/* BẢNG TỒN KHO BÁNH KẸO */}
      <h3 style={{ color: '#34495e', marginBottom: '15px' }}>📦 1. Tình trạng tồn kho bánh kẹo hiện tại:</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '40px' }}>
        <thead><tr style={{ backgroundColor: '#34495e', color: 'white', textAlign: 'left' }}><th style={{ padding: '12px', border: '1px solid #ddd' }}>Tên sản phẩm</th><th style={{ padding: '12px', border: '1px solid #ddd' }}>Phân loại</th><th style={{ padding: '12px', border: '1px solid #ddd' }}>Giá bán</th><th style={{ padding: '12px', border: '1px solid #ddd' }}>Số lượng tồn</th><th style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'center' }}>Hành động</th></tr></thead>
        <tbody>
          {danhSach.map((item) => (
            <tr key={item._id} style={{ borderBottom: '1px solid #ddd' }}><td style={{ padding: '12px', fontWeight: 'bold', color: '#2c3e50' }}>{item.ten}</td><td style={{ padding: '12px' }}><span style={{ backgroundColor: '#e8f8f5', color: '#16a085', padding: '3px 8px', borderRadius: '10px', fontSize: '13px', fontWeight: 'bold' }}>{item.loai}</span></td><td style={{ padding: '12px', color: '#27ae60', fontWeight: 'bold' }}>{item.gia?.toLocaleString()} VNĐ</td><td style={{ padding: '12px', fontWeight: 'bold' }}>{item.soLuong} viên</td><td style={{ padding: '12px', textAlign: 'center' }}><button onClick={() => handleXoaBanh(item._id)} style={{ padding: '6px 12px', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Xóa</button></td></tr>
          ))}
        </tbody>
      </table>

      {/* BẢNG THEO DÕI ĐƠN HÀNG TOÀN HỆ THỐNG */}
      <h3 style={{ color: '#2980b9', marginBottom: '15px' }}>📋 2. Nhật ký đơn hàng toàn hệ thống:</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr style={{ backgroundColor: '#2980b9', color: 'white', textAlign: 'left' }}><th style={{ padding: '12px', border: '1px solid #ddd' }}>Ngày đặt</th><th style={{ padding: '12px', border: '1px solid #ddd' }}>Tài khoản khách mua</th><th style={{ padding: '12px', border: '1px solid #ddd' }}>Chi tiết món kẹo</th><th style={{ padding: '12px', border: '1px solid #ddd' }}>Tổng doanh thu</th><th style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'center' }}>Quản lý đơn</th></tr></thead>
        <tbody>
          {tatCaDonHang.length === 0 ? <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#7f8c8d' }}>Tiệm chưa ghi nhận đơn hàng nào!</td></tr> : (
            tatCaDonHang.map((don) => (
              <tr key={don._id} style={{ borderBottom: '1px solid #ddd', backgroundColor: '#fff' }}>
                <td style={{ padding: '12px', fontSize: '14px', color: '#7f8c8d' }}>{new Date(don.ngayDat).toLocaleString('vi-VN')}</td>
                <td style={{ padding: '12px', fontWeight: 'bold' }}><span style={{ backgroundColor: '#f4f6f7', padding: '4px 8px', borderRadius: '6px' }}>📧 {don.nguoiMua}</span></td>
                <td style={{ padding: '12px', fontSize: '14px' }}>{don.danhSachMua?.map((item, idx) => <div key={idx}>• <strong>{item.ten}</strong> (x{item.soLuongMua})</div>)}</td>
                <td style={{ padding: '12px', color: '#27ae60', fontWeight: 'bold' }}>{don.tongTien?.toLocaleString()} VNĐ</td>
                <td style={{ padding: '12px', textAlign: 'center' }}><button onClick={() => handleXoaDonHang(don._id)} style={{ padding: '5px 10px', backgroundColor: '#95a5a6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Xóa Hóa Đơn</button></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default QuanLy;