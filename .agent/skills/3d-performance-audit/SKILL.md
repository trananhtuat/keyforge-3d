---
name: 3d-performance-audit
description: Kiểm duyệt hiệu năng WebGL, rò rỉ bộ nhớ GPU, độ trễ âm thanh và trải nghiệm đa thiết bị trước khi deploy website 3D lên Vercel.
---

# Quy trình Kiểm duyệt Web 3D (WebGL Production Audit)

Khi được yêu cầu kiểm duyệt dự án 3D, hãy đọc trực tiếp mã nguồn trong `/src` và kiểm tra 5 hạng mục sau (dẫn chứng đúng `File:Dòng`):

1. **Rò rỉ React Re-render trong 3D:** Quét toàn bộ file dùng `useFrame` xem có gọi `setState`, tạo `new THREE.Vector3()` / `new THREE.Color()` bên trong vòng lặp 60fps (gây rác bộ nhớ GC) hay không.
2. **Draw Calls & Bộ nhớ GPU:** Kiểm tra các vật thể lặp có dùng `InstancedMesh` hoặc chia sẻ Geometry chưa; mọi `CanvasTexture` / `Geometry` tạo động có gọi `.dispose()` khi unmount không.
3. **Chính sách Âm thanh & Sự kiện bàn phím:** Xác nhận `AudioContext` được resume an toàn; listener `keydown`/`keyup` đã dọn dẹp (`removeEventListener`) đúng chuẩn và không kích hoạt đè khi người dùng đang gõ vào ô input/form (nếu có).
4. **Scroll Animation & OrbitControls Conflict:** Kiểm tra khi cuộn trang vào chế độ Exploded View, `GSAP ScrollTrigger` có xung đột giật màn hình với `OrbitControls` hay không.
5. **Build & Deploy Vercel:** Chạy `npm run build`, kiểm tra kích thước bundle và sự tồn tại của `vercel.json`.

## Định dạng Báo cáo
Phân loại thành **CRITICAL (Sửa ngay)**, **WARNING (Nên tối ưu)**, và **PASSED (Đạt chuẩn)** kèm vị trí dòng code và giải pháp sửa cụ thể, sau đó chờ xác nhận để tự động vá lỗi.
