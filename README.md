# Steps 369

Ứng dụng ghi chép 369 với ba phiên mỗi ngày: 3 lượt sáng, 6 lượt chiều và 9 lượt tối. Mục Writing history hiển thị các lượt đã lưu theo ngày. Ngày thực hành tính theo múi giờ của thiết bị.

## Cấu hình Supabase

1. Chọn dự án Supabase sẽ lưu dữ liệu của Steps 369. Có thể chọn dự án dùng chung với WordDay.
2. Trong SQL Editor của dự án đó, chạy lần lượt hai file trong `supabase/migrations` theo thứ tự tên. Nếu dùng file `bootstrap_369.sql` đính kèm thì chạy file đó một lần.
3. Sao chép `.env.example` thành `.env.local`, điền Project URL và Publishable key từ hộp thoại Connect của chính dự án vừa chạy SQL. Cài hai biến này trên hosting nếu triển khai.
4. Nếu dự án chưa có tài khoản đăng nhập, tạo người dùng có email và mật khẩu trong mục Authentication → Users. App hiện đăng nhập bằng email và mật khẩu.

Migration tạo các bảng `entries`, `goals`, `actions`, `gratitudes`, giới hạn truy cập theo chủ sở hữu và lưu nội dung cùng số đếm trong một giao dịch.

## Chạy và triển khai

- Chạy `npm ci` và `npm run dev` để phát triển.
- Chạy `npm run build` để tạo thư mục `dist`. Khi cấu hình hosting, chuyển các đường dẫn ứng dụng như `/history` về `index.html`.
- Trên iPhone, mở URL HTTPS trong Safari rồi chọn Chia sẻ → Thêm vào màn hình chính. Dùng cùng tài khoản nếu muốn đồng bộ với máy tính.
