import { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Store, Trash2, Clock, MessageSquare, Send, X } from 'lucide-react';

function TrangChu() {
  const [danhSachBanh, setDanhSachBanh] = useState([]);
  const [gioHang, setGioHang] = useState([]);
  const [lichSuDonHang, setLichSuDonHang] = useState([]);
  
  // STATE PHỤC VỤ CHAT KHÁCH HÀNG
  const [hienHopChat, setHienHopChat] = useState(false);
  const [tinNhans, setTinNhans] = useState([]);
  const [tinMoi, setTinMoi] = useState('');
  const cuonChatRef = useRef(null);

  const emailLogined = localStorage.getItem('userEmail');
  const API_URL = 'http://localhost:5000/api/banhkeo';

  // 1. Tải danh sách bánh kẹo lên kệ hàng
  const taiDanhSach = async () => {
    try {
      const res = await fetch(API_URL);
      setDanhSachBanh(await res.json());
    } catch (err) { console.error("Lỗi tải kệ hàng:", err); }
  };

  // 2. Tải lịch sử mua hàng của khách
  const taiLichSuMuaHang = async () => {
    if (!emailLogined) return;
    try {
      const res = await fetch(`http://localhost:5000/api/donhang/lichsu/${emailLogined}`);
      setLichSuDonHang(await res.json());
    } catch (err) { console.error("Lỗi tải lịch sử đơn:", err); }
  };

  // 3. Tải tin nhắn từ server về (Hàm đồng bộ chính)
  const taiTinNhans = async () => {
    if (!emailLogined || !hienHopChat) return;
    try {
      const res = await fetch(`http://localhost:5000/api/chat/${emailLogined}`);
      if (res.ok) {
        const data = await res.json();
        setTinNhans(data);
      }
    } catch (err) { console.error("Lỗi tải tin nhắn khách:", err); }
  };

  useEffect(() => {
    taiDanhSach();
    taiLichSuMuaHang();
  }, []);

  // KÍCH HOẠT CHẠY NGẦM LIÊN TỤC KHI MỞ HỘP CHAT (SỬA LỖI MẤT TIN / KHÔNG HIỂN THỊ)
  useEffect(() => {
    if (!hienHopChat || !emailLogined) return;
    
    taiTinNhans(); // Tải ngay lập tức khi vừa mở hộp thoại
    
    const idInterval = setInterval(() => {
      taiTinNhans();
    }, 2000); // 2 giây hỏi server một lần để cập nhật tin nhắn của Admin trả lời

    return () => clearInterval(idInterval);
  }, [hienHopChat, emailLogined]);

  // Tự động cuộn mượt xuống dưới cùng khi có tin nhắn mới xuất hiện
  useEffect(() => {
    if (cuonChatRef.current) {
      cuonChatRef.current.scrollTop = cuonChatRef.current.scrollHeight;
    }
  }, [tinNhans]);

  // HÀM XỬ LÝ GỬI TIN NHẮN PHÍA KHÁCH HÀNG (SỬA LỖI BỊ XOÁ TEXT KHI CHƯA LƯU)
  const handleGuiTin = async (e) => {
    e.preventDefault();
    if (!tinMoi.trim() || !emailLogined) return;

    const noiDungCanGui = tinMoi;
    setTinMoi(''); // Làm sạch ô nhập liệu ngay lập tức để khách gõ tin tiếp theo

    try {
      const res = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phongChat: emailLogined,
          nguoiGui: emailLogined,
          noiDung: noiDungCanGui
        })
      });
      if (res.ok) {
        taiTinNhans(); // Ép hệ thống gọi API đồng bộ tin nhắn từ database về lập tức
      }
    } catch (err) { console.error("Lỗi gửi tin nhắn khách gửi lên:", err); }
  };

  // Các chức năng phụ trợ giỏ hàng
  const themVaoGio = (banh) => {
    const trungNhau = gioHang.find(item => item._id === banh._id);
    if (trungNhau) {
      setGioHang(gioHang.map(item => item._id === banh._id ? { ...item, soLuongMua: item.soLuongMua + 1 } : item));
    } else {
      setGioHang([...gioHang, { ...banh, soLuongMua: 1 }]);
    }
  };

  const xoaKhoiGio = (id) => { setGioHang(gioHang.filter(item => item._id !== id)); };
  const tongTien = gioHang.reduce((sum, item) => sum + (item.gia * item.soLuongMua), 0);

  const handleDatHang = async () => {
    if (gioHang.length === 0) return;
    try {
      const res = await fetch('http://localhost:5000/api/donhang', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gioHang, tongTien, emailNguoiMua: emailLogined })
      });
      if (res.ok) {
        alert("🎉 Đặt kẹo thành công rồi nha!");
        setGioHang([]); taiDanhSach(); taiLichSuMuaHang();
      }
    } catch (err) { console.error("Lỗi đặt hàng:", err); }
  };

  return (
    <div style={{ fontFamily: 'sans-serif', backgroundColor: '#fcf3cf', minHeight: '100vh', padding: '20px', position: 'relative' }}>
      
      {/* THANH MENU TIÊU ĐỀ */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: '15px 30px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginBottom: '30px' }}>
        <h1 style={{ margin: 0, color: '#e67e22', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '24px' }}>
          <Store /> TIỆM BÁNH KẸO HOÀNG GIA ĐẬU ĐẬU 🍬
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontWeight: 'bold' }}>
          {localStorage.getItem('token') ? (
            <>
              <span style={{ color: '#27ae60' }}>👋 Xin chào: {emailLogined}</span>
              {localStorage.getItem('userVaiTro') === 'admin' && <a href="/admin" style={{ textDecoration: 'none', color: '#e67e22' }}>⚙️ Quản Lý Kho</a>}
              <button onClick={() => { localStorage.clear(); window.location.reload(); }} style={{ background: 'none', border: 'none', color: '#e74c3c', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}>Đăng Xuất</button>
            </>
          ) : (
            <a href="/dangnhap" style={{ textDecoration: 'none', color: '#2980b9' }}>🔑 Đăng Nhập / Đăng Ký</a>
          )}
        </div>
      </header>

      {/* KỆ HÀNG BÁNH KẸO */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '25px', maxWidth: '1200px', margin: '0 auto' }}>
        <div>
          <h2 style={{ color: '#2c3e50', marginBottom: '20px' }}>🧁 Kệ hàng hôm nay:</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px' }}>
            {danhSachBanh.map((banh) => (
              <div key={banh._id} style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', textAlign: 'center', border: '2px solid #f9e79f', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: '12px', backgroundColor: '#e8f8f5', color: '#16a085', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold' }}>{banh.loai}</span>
                  <h3 style={{ color: '#d35400', margin: '10px 0 5px 0', fontSize: '20px' }}>{banh.ten}</h3>
                  <p style={{ color: '#27ae60', fontWeight: 'bold', fontSize: '16px', margin: '5px 0' }}>{banh.gia?.toLocaleString()} VNĐ</p>
                  <p style={{ color: '#7f8c8d', fontSize: '13px' }}>Còn lại: {banh.soLuong} viên</p>
                </div>
                <button onClick={() => themVaoGio(banh)} style={{ marginTop: '15px', width: '100%', padding: '10px', backgroundColor: '#e67e22', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                  <ShoppingCart size={16} /> Mua Ngay
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* GIỎ HÀNG VÀ LỊCH SỬ BÊN PHẢI */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
            <h2 style={{ color: '#2c3e50', marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '2px solid #f4f6f7', paddingBottom: '15px' }}>
              <ShoppingCart color='#e67e22' /> Giỏ Hàng Nhỏ ({gioHang.reduce((a, b) => a + b.soLuongMua, 0)})
            </h2>
            {gioHang.length === 0 ? <p style={{ color: '#95a5a6', textAlign: 'center' }}>Giỏ hàng đang trống rỗng 🛒</p> : (
              <>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: '200px', overflowY: 'auto' }}>
                  {gioHang.map((item) => (
                    <li key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px dashed #f2f4f4' }}>
                      <div><strong>{item.ten}</strong><div style={{ fontSize: '13px', color: '#7f8c8d' }}>{item.gia?.toLocaleString()} x {item.soLuongMua}</div></div>
                      <button onClick={() => xoaKhoiGio(item._id)} style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer' }}><Trash2 size={16} /></button>
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: '20px', borderTop: '2px solid #f4f6f7', paddingTop: '15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 'bold', color: '#2c3e50', marginBottom: '20px' }}><span>Tổng:</span><span style={{ color: '#27ae60' }}>{tongTien.toLocaleString()} VNĐ</span></div>
                  <button onClick={handleDatHang} style={{ width: '100%', padding: '12px', backgroundColor: '#2ecc71', color: 'white', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>Tiến Hành Đặt Hàng</button>
                </div>
              </>
            )}
          </div>

          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
            <h2 style={{ color: '#2c3e50', marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '2px solid #f4f6f7', paddingBottom: '15px' }}><Clock color='#2980b9' /> Lịch Sử Mua Hàng 📜</h2>
            {!emailLogined ? <p style={{ color: '#7f8c8d', textAlign: 'center', fontSize: '14px' }}>👉 Hãy đăng nhập để xem lịch sử đơn!</p> : lichSuDonHang.length === 0 ? <p style={{ color: '#95a5a6', textAlign: 'center', fontSize: '14px' }}>Bạn chưa có đơn hàng nào. Hãy mua kẹo ủng hộ Đậu nhé! 🍬</p> : (
              <div style={{ maxHeight: '250px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {lichSuDonHang.map((don, index) => (
                  <div key={don._id} style={{ border: '1px solid #d5dbdb', padding: '12px', borderRadius: '8px', backgroundColor: '#fcfcfc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#7f8c8d', marginBottom: '5px' }}><strong>Đơn #{lichSuDonHang.length - index}</strong><span>{new Date(don.ngayDat).toLocaleDateString('vi-VN')}</span></div>
                    {don.danhSachMua.map((item, idx) => <div key={idx} style={{fontSize:'14px'}}>• {item.ten} (x{item.soLuongMua})</div>)}
                    <div style={{ textAlign: 'right', fontWeight: 'bold', color: '#27ae60', borderTop: '1px dashed #eaeded', paddingTop: '5px', marginTop:'5px' }}>Tổng: {don.tongTien?.toLocaleString()} VNĐ</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- 💬 KHUNG CHAT BONG BÓNG MINI (KHÁCH HÀNG) --- */}
      {emailLogined && (
        <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 1000 }}>
          {!hienHopChat ? (
            <button onClick={() => setHienHopChat(true)} style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#e67e22', color: 'white', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MessageSquare size={28} />
            </button>
          ) : (
            <div style={{ width: '320px', height: '400px', backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column', border: '1px solid #e67e22' }}>
              <div style={{ backgroundColor: '#e67e22', color: 'white', padding: '12px 15px', borderRadius: '11px 11px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold' }}>
                <span>💬 Trò chuyện cùng Tiệm</span>
                <X size={18} style={{ cursor: 'pointer' }} onClick={() => setHienHopChat(false)} />
              </div>
              
              <div ref={cuonChatRef} style={{ flex: 1, padding: '15px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#fdfefe' }}>
                {tinNhans.length === 0 && <p style={{ color: '#95a5a6', fontSize: '13px', textAlign: 'center', marginTop: '50px' }}>Chào Đậu! Nhắn tin ở đây để hỏi Admin về kẹo nhé! 👇</p>}
                {tinNhans.map((tin) => {
                  const laToiGui = tin.nguoiGui === emailLogined;
                  return (
                    <div key={tin._id} style={{ display: 'flex', justifyContent: laToiGui ? 'flex-end' : 'flex-start' }}>
                      <div style={{ maxWidth: '75%', padding: '8px 12px', borderRadius: laToiGui ? '12px 12px 0 12px' : '12px 12px 12px 0', backgroundColor: laToiGui ? '#e67e22' : '#eaeded', color: laToiGui ? 'white' : '#2c3e50', fontSize: '14px', wordBreak: 'break-word' }}>
                        {tin.noiDung}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleGuiTin} style={{ padding: '10px', borderTop: '1px solid #eaeded', display: 'flex', gap: '5px' }}>
                <input type="text" placeholder="Nhập tin nhắn..." value={tinMoi} onChange={(e) => setTinMoi(e.target.value)} style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', borderRadius: '20px', outline: 'none', fontSize: '14px' }} />
                <button type="submit" style={{ border: 'none', background: 'none', color: '#e67e22', cursor: 'pointer', padding: '0 5px' }}><Send size={18} /></button>
              </form>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

export default TrangChu;