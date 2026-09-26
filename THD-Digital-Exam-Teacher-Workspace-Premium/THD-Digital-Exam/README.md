# THD Digital Exam

Nền tảng luyện thi trực tuyến của **Trường THPT Trần Hưng Đạo** — giao diện mới theo hướng academic premium, responsive và mobile-first.

## Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- Firebase / Firestore
- KaTeX
- Lucide Icons

## Chạy local

```bash
npm install
npm run dev
```

Kiểm tra TypeScript:

```bash
npm run lint
```

Build production:

```bash
npm run build
```

## Deploy GitHub Pages

Repository đã có workflow tại `.github/workflows/deploy-pages.yml`.

1. Push toàn bộ mã nguồn lên GitHub, nhánh `main`.
2. Vào **Settings → Pages**.
3. Chọn **GitHub Actions** làm nguồn triển khai.
4. Mỗi lần push lên `main`, GitHub Actions sẽ build và deploy thư mục `dist`.

`vite.config.ts` dùng `base: './'` để bundle hoạt động tốt khi triển khai dưới đường dẫn repository.

## Firebase

Không commit secret vào repository. Dùng `.env.example` làm mẫu và cấu hình các biến môi trường cần thiết cho môi trường triển khai.

## Giao diện

Bộ nhận diện mới sử dụng:

- Navy sâu + cobalt/cyan làm màu thương hiệu.
- Typography DM Sans + Manrope.
- Card tối giản, border mảnh, shadow nhẹ.
- Hero kiểu digital platform.
- Responsive từ điện thoại đến desktop.
- Các màn hình làm bài và kết quả hiện hữu được giữ nguyên logic nghiệp vụ.

> Lưu ý: GitHub Pages chỉ phục vụ frontend tĩnh. Firebase/Firestore vẫn là backend dữ liệu của ứng dụng.

## Teacher Workspace UI

The teacher administration workspace uses a premium responsive layout with a compact top header, horizontal workspace navigation, searchable command bar, left-side exam library navigation, recent-exam cards, and a clean responsive exam table. Existing Firebase/data flows are preserved.
