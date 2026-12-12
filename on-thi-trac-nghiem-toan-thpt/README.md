# Ôn thi trắc nghiệm môn Toán THPT

Bản thử nghiệm (V1). Giáo viên đăng nhập bằng mật khẩu máy chủ để nạp, chỉnh sửa và xem đề; học sinh làm bài không cần tài khoản, có đồng hồ và kết quả. Hỗ trợ 3 dạng câu hỏi với LaTeX/MathJax.

## Chạy trên máy cá nhân

Cần Python 3.10+.

- Windows PowerShell: `$env:TEACHER_PASSWORD='mat-khau-manh-cua-thay'`
- Linux/macOS: `export TEACHER_PASSWORD='mat-khau-manh-cua-thay'`
- Chạy `python server.py`, rồi mở http://localhost:8000.

Có thể nạp đề JSON tương thích cấu trúc Exam dự án cũ, thêm câu mẫu và chỉnh bằng JSON. Dữ liệu lưu trong `exams.json` (cần sao lưu). MathJax cần mạng Internet.

**Lưu ý:** Đây là bản thử nghiệm, không phải bản triển khai an toàn trên Internet. Muốn dùng công khai cần HTTPS, HTTPS_COOKIE=1, bảo vệ đăng nhập, sao lưu, lưu trữ lâu dài, kiểm thử và cấu hình máy chủ sản xuất. Đáp án được cung cấp cho trình duyệt để luyện tập nên không phù hợp cho thi bảo mật. Không được dùng GitHub Pages trực tiếp với `server.py`.

Mã nguồn đặt trên nhánh riêng `on-thi-trac-nghiem-toan-thpt-v1` để không ảnh hưởng dự án cũ trên `main`.
