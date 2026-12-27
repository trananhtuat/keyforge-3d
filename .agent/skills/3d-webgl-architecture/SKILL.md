---
name: 3d-webgl-architecture
description: Quy chuẩn kiến trúc production khi xây dựng website 3D tương tác bằng React Three Fiber, Three.js, GSAP, Web Audio API và Tailwind CSS ở tốc độ 60fps.
---

# Quy chuẩn Kiến trúc Web 3D Tương tác (60fps Standard)

Khi xây dựng bất kỳ website 3D nào với React Three Fiber (R3F), bắt buộc tuân thủ các nguyên tắc kỹ thuật sau:

## 1. Quản lý State & Vòng lặp Render (Chống giật lag)
- **Tuyệt đối không dùng React `useState` trong `useFrame`:** Mọi chuyển động theo thời gian thực (nhấn phím, sóng ánh sáng, xoay vật thể, camera lerp) phải cập nhật trực tiếp qua `useRef` hoặc đọc state không gây re-render từ **Zustand** (`useStore.getState()`).
- **Cấu hình Canvas chuẩn:** Luôn đặt `dpr={[1, 2]}`, `shadows="percentage"` (hoặc mềm), `gl={{ antialias: true, powerPreference: 'high-performance' }}`, và bọc cảnh 3D trong `<Suspense>` kèm màn hình Loading % mượt mà.

## 2. Tối ưu Hình học & Vật liệu (Procedural 3D)
- **Tái sử dụng Geometry & Material:** Khai báo và memoize (`useMemo`) các geometry/material dùng chung ở ngoài vòng lặp render.
- **Dùng `InstancedMesh` cho vật thể lặp:** Các chi tiết lặp lại số lượng lớn (switch cơ, bóng LED SMD, ốc vít, tinh tú) bắt buộc gom vào `InstancedMesh` để giảm thiểu Draw Calls xuống mức thấp nhất.
- **Giải phóng tài nguyên GPU:** Mọi `BufferGeometry`, `Material`, hoặc `CanvasTexture` tạo động phải được `.dispose()` trong cleanup function của `useEffect`.

## 3. Thẩm mỹ Ánh sáng & Giao diện HUD
- **Ánh sáng Studio:** Luôn kết hợp `<Environment preset="city" | "studio" />` (hoặc Lightformers tự dựng) với 1 đèn Key Light đổ bóng mềm và 1 đèn Rim Light tạo viền sắc nét trên nền tối. Không chỉ dùng mỗi `ambientLight` phẳng.
- **Giao diện nổi (Floating HUD):** Thiết kế theo phong cách Glassmorphism tối giản (`backdrop-blur-md`, nền bán trong suốt tối, viền mảnh `1px solid rgba(255,255,255,0.1)`), không che khuất vật thể 3D chính ở trung tâm.
- **Ngôn ngữ hiển thị:** Toàn bộ chữ trên giao diện, tên biến và comment code dùng **Tiếng Anh** chuẩn xác.

## 4. Tương thích Thiết bị & Âm thanh
- **Web Audio API:** Chỉ khởi tạo hoặc gọi `audioContext.resume()` sau tương tác đầu tiên của người dùng (click/keydown) để tuân thủ chính sách Autoplay của trình duyệt.
- **Responsive Camera:** Tự động điều chỉnh `fov` hoặc khoảng cách camera `z` trên màn hình nhỏ để vật thể 3D luôn nằm trọn trong khung hình.
