const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const CHU_KY_BI_MAT = "DauDauSieuLapTrinhVien123";

// 1. CẤU HÌNH TRUNG GIAN (MIDDLEWARE)
app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// 2. KẾT NỐI MONGODB
mongoose.connect('mongodb://localhost:27017/quan_ly_banh_keo')
  .then(() => console.log('✅ Két sắt MongoDB đã mở thành công!'))
  .catch(err => console.error('❌ Lỗi kết nối MongoDB:', err));

// 3. ĐỊNH NGHĨA CÁC KHUÔN MẪU DỮ LIỆU (SCHEMAS & MODELS)
const BanhKeo = mongoose.model('BanhKeo', new mongoose.Schema({
  ten: String, loai: String, gia: Number, soLuong: Number
}));

const DonHang = mongoose.model('DonHang', new mongoose.Schema({
  danhSachMua: Array, tongTien: Number, nguoiMua: String, ngayDat: { type: Date, default: Date.now }
}));

const User = mongoose.model('User', new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  matKhau: { type: String, required: true },
  vaiTro: { type: String, default: 'khach' }
}));

// KHUÔN MẪU LƯU TIN NHẮN CHAT (MỚI TOANH)
const ChatSchema = new mongoose.Schema({
  phongChat: String,  // Sẽ bằng chính Email của khách hàng để gom nhóm cuộc trò chuyện
  nguoiGui: String,   // Email của người nhắn (khách hoặc admin@dau.com)
  noiDung: String,    // Nội dung tin nhắn kí tự
  ngayGui: { type: Date, default: Date.now }
});
const Chat = mongoose.model('Chat', ChatSchema);


// 4. HỆ THỐNG ĐƯỜNG DẪN XỬ LÝ (APIS)

// --- APIS BÁNH KẸO ---
app.get('/api/banhkeo', async (req, res) => {
  try { res.json(await BanhKeo.find()); } catch (err) { res.status(500).json({ message: err.message }); }
});

app.post('/api/banhkeo', async (req, res) => {
  try {
    const { ten, loai, gia, soLuong } = req.body;
    const banhMoi = new BanhKeo({ ten, loai, gia, soLuong });
    await banhMoi.save();
    res.status(201).json({ message: "Đã nhập bánh kẹo vào kho thành công!" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

app.delete('/api/banhkeo/:id', async (req, res) => {
  try { await BanhKeo.findByIdAndDelete(req.params.id); res.json({ message: "Đã xóa bánh kẹo!" }); } catch (err) { res.status(500).json({ message: err.message }); }
});

// --- APIS ĐƠN HÀNG ---
app.post('/api/donhang', async (req, res) => {
  try {
    const { gioHang, tongTien, emailNguoiMua } = req.body;
    for (let item of gioHang) {
      const banhTrongKho = await BanhKeo.findById(item._id);
      if (banhTrongKho) {
        banhTrongKho.soLuong = Number(banhTrongKho.soLuong) - Number(item.soLuongMua);
        if (banhTrongKho.soLuong < 0) banhTrongKho.soLuong = 0;
        await banhTrongKho.save();
      }
    }
    const donHangMoi = new DonHang({ danhSachMua: gioHang, tongTien, nguoiMua: emailNguoiMua || "Khách vãng lai" });
    await donHangMoi.save();
    res.status(201).json({ message: "Đặt hàng thành công!", donHang: donHangMoi });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/donhang/tatca', async (req, res) => {
  try { res.json(await DonHang.find().sort({ ngayDat: -1 })); } catch (err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/donhang/lichsu/:email', async (req, res) => {
  try { res.json(await DonHang.find({ nguoiMua: req.params.email }).sort({ ngayDat: -1 })); } catch (err) { res.status(500).json({ message: err.message }); }
});

app.delete('/api/donhang/:id', async (req, res) => {
  try { await DonHang.findByIdAndDelete(req.params.id); res.json({ message: "Đã xóa đơn!" }); } catch (err) { res.status(500).json({ message: err.message }); }
});


// --- 🔥 THỨC GIẤC HỆ THỐNG APIS CHAT TRÒ CHUYỆN (MỚI TOANH) ---

// API 8: Khách hoặc Admin gửi tin nhắn lên hệ thống
app.post('/api/chat', async (req, res) => {
  try {
    const { phongChat, nguoiGui, noiDung } = req.body;
    if(!noiDung || !phongChat || !nguoiGui) return res.status(400).json({message: "Thiếu dữ liệu"});
    
    const tinMoi = new Chat({ phongChat, nguoiGui, noiDung });
    await tinMoi.save();
    res.status(201).json(tinMoi);
  } catch (error) {
    res.status(500).json({ message: "Lỗi gửi tin: " + error.message });
  }
});

// API 9: Lấy toàn bộ tin nhắn của một phòng chat cụ thể (Theo Email khách)
app.get('/api/chat/:phongChat', async (req, res) => {
  try {
    const tinNhans = await Chat.find({ phongChat: req.params.phongChat }).sort({ ngayGui: 1 });
    res.json(tinNhans);
  } catch (error) {
    res.status(500).json({ message: "Lỗi tải tin nhắn: " + error.message });
  }
});

// API 10: Admin lấy danh sách tất cả các khách hàng từng nhắn tin để hiển thị danh sách chat
app.get('/api/chat-danhsach/khach', async (req, res) => {
  try {
    const cacPhong = await Chat.distinct('phongChat');
    res.json(cacPhong);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// --- APIS BẢO MẬT TÀI KHOẢN ---
app.post('/api/auth/dangky', async (req, res) => {
  try {
    const { email, matKhau } = req.body;
    const taiKhoanCu = await User.findOne({ email });
    if (taiKhoanCu) return res.status(400).json({ message: "Email đã tồn tại!" });
    const matKhauMaHoa = await bcrypt.hash(matKhau, 10);
    const taiKhoanMoi = new User({ email, matKhau: matKhauMaHoa, vaiTro: 'khach' });
    await taiKhoanMoi.save();
    res.status(201).json({ message: "Đăng ký thành công! 🎉" });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

app.post('/api/auth/dangnhap', async (req, res) => {
  try {
    const { email, matKhau } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Tài khoản hoặc mật khẩu sai!" });
    const matKhauDung = await bcrypt.compare(matKhau, user.matKhau);
    if (!matKhauDung) return res.status(400).json({ message: "Tài khoản hoặc mật khẩu sai!" });
    const veThongHanh = jwt.sign({ id: user._id, vaiTro: user.vaiTro, email: user.email }, CHU_KY_BI_MAT, { expiresIn: '1d' });
    res.json({ message: "Đăng nhập thành công!", token: veThongHanh, user: { email: user.email, vaiTro: user.vaiTro } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// KHỞI CHẠY SERVER
app.listen(5000, async () => {
  console.log('🚀 Bộ não Backend Bánh Kẹo đang chạy ở: http://localhost:5000');
  try {
    const adminExist = await User.findOne({ email: 'admin@dau.com' });
    if (!adminExist) {
      const matKhauAdminMaHoa = await bcrypt.hash('admin123', 10);
      await new User({ email: 'admin@dau.com', matKhau: matKhauAdminMaHoa, vaiTro: 'admin' }).save();
      console.log('=== 🔑 Đã tự động tạo tài khoản Admin mặc định: admin@dau.com / admin123 ===');
    }
  } catch (err) { console.error(err); }
});