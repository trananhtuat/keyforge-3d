# Đặc tả sản phẩm: KeyForge 3D — Interactive Mechanical Keyboard Studio

## 1. Tổng quan & Trải nghiệm cốt lõi
KeyForge 3D là website 3D tương tác cho phép người dùng xoay ngắm, tùy biến chất liệu/màu sắc, **gõ trực tiếp trên bàn phím vật lý để thấy phím 3D nhấn lún đồng bộ kèm sóng đèn RGB & âm thanh cơ học thật**, và cuộn chuột để kích hoạt chế độ **bung tách từng lớp linh kiện (Exploded View)**.
- Tech Stack: React 19, Vite, Tailwind CSS, Three.js (`@react-three/fiber`, `@react-three/drei`), `zustand`, `gsap` (ScrollTrigger), `lucide-react`, Web Audio API (tổng hợp âm thanh 100% bằng code, không phụ thuộc file MP3 ngoài).
- Tuân thủ toàn bộ quy chuẩn trong skill `3d-webgl-architecture`.

## 2. Cấu trúc phần cứng Bàn phím 65% (67 phím — Dựng 100% Procedural)
Bàn phím gồm **5 lớp xếp chồng chuẩn kỹ thuật** (mỗi lớp bọc trong `<group>` riêng có `ref` để GSAP tách lớp theo trục Y):
1. **Bottom Case (Vỏ đáy):** Khung CNC vát cạnh tinh tế, có 2 chân đế cao su chống trượt và góc nghiêng công thái học 6 độ.
2. **PCB & Foam (Bo mạch):** Tấm mạch màu đen nhám với họa tiết đường mạch đồng/vàng tinh tế và **67 bóng đèn SMD LED** phát sáng bên dưới mỗi phím (`InstancedMesh`).
3. **Switch Plate (Tấm định vị):** Tấm kim loại phay xước (nhôm bạc hoặc đồng thau) ôm lấy thân switch.
4. **Mechanical Switches (67 công tắc cơ):** Dùng `InstancedMesh` với vỏ trên trong mờ và trục stem đổi màu theo loại switch đang chọn (Đỏ = Thocky Linear, Xanh = Clicky Blue, Nâu/Vàng = Creamy Tactile).
5. **Keycaps (67 nút phím chuẩn bố cục ANSI 65%):**
   - Đầy đủ 5 hàng phím chuẩn tỷ lệ (1u, 1.25u, 1.5u, 1.75u, 2u Backspace, 2.25u Enter/Shift, 6.25u Spacebar) kèm cụm phím mũi tên.
   - Hình khối vát cạnh mềm (sculpted profile) + ký tự (legend) sắc nét vẽ bằng `CanvasTexture` cached.
   - Bấm được bằng cả **bàn phím thật (`window.keydown/keyup`)** lẫn **click chuột trực tiếp lên từng phím 3D**.

## 3. Hiệu ứng Vật lý, RGB & Âm thanh Web Audio
- **Vật lý nhấn phím:** Khi bấm phím, cả keycap và stem tương ứng lún xuống `-0.18` đơn vị với chuyển động lò xo mượt (`lerp` trong `useFrame`), thả ra nảy về `0`.
- **Hệ thống Đèn RGB 3 chế độ (chạy 60fps trên GPU/useFrame):**
  1. `Ripple`: Khi bấm một phím, một vòng sóng ánh sáng neon lan tỏa tròn ra các phím xung quanh theo khoảng cách Euclid $(x, z)$.
  2. `Wave`: Dải màu chạy mượt liên tục từ trái sang phải.
  3. `Reactive`: Phím vừa bấm sáng rực lên rồi tắt dần mềm mại.
- **Bộ tổng hợp âm thanh Web Audio API (3 cấu hình Switch):**
  1. `Thocky` (Âm trầm sâu, đầm tai — bộ lọc Low-pass + xung bass ngắn).
  2. `Creamy` (Âm tròn, mượt — bộ lọc Band-pass trung âm).
  3. `Clicky` (Âm tanh tách sắc nét — thêm xung tần số cao giòn).
  - Tự động thêm biến thiên cao độ ngẫu nhiên (±4%) mỗi lần bấm để không bị giả máy; các phím lớn (`Space`, `Enter`, `Backspace`, `Shift`) có âm thanh trầm hơn 15%.

## 4. Giao diện Studio & Chế độ Bung lớp (Exploded View)
- **Bảng màu mặc định:** Nền không gian tối sâu `#07090E`, ánh sáng viền xanh ngọc `#10B981` và tím lạnh `#6366F1`.
- **Chế độ 1 — Interactive Studio (Đầu trang, 100vh):**
  - Header tối giản: Logo `KEYFORGE 3D`, thanh đo trực tiếp **WPM & Keystroke Visualizer** (hiển thị các phím vừa gõ), nút Bật/Tắt tiếng và nút chuyển nhanh sang chế độ *Exploded View*.
  - Thanh tùy biến nổi (Floating Glassmorphism Dock ở cạnh dưới/phải):
    - **Colorway (3 bộ màu Keycap):** *Cyber Emerald* (Đen + Xanh ngọc `#10B981`), *Stealth Carbon* (Xám than + Cam cháy `#F97316`), *Retro 90s* (Kem cổ điển + Xám + Đỏ đô).
    - **Case Material:** *Anodized Aluminum* (Kim loại tối) vs *Frosted Polycarbonate* (Nhựa mờ xuyên đèn RGB).
    - **Switch Sound:** *Thocky* | *Creamy* | *Clicky*.
    - **RGB Mode:** *Ripple* | *Wave* | *Reactive*.
- **Chế độ 2 — Scroll-Driven Exploded View (Cuộn chuột xuống):**
  - Cuộn mượt qua 3 section phía dưới (dùng `GSAP ScrollTrigger` pin Canvas 3D ở nền): Camera tự nghiêng sang góc nhìn kỹ thuật 3/4, 5 lớp linh kiện tách dần ra theo chiều dọc trục Y, hiển thị nhãn chú thích (HUD Callouts) giới thiệu từng lớp (*CNC Aluminum Case*, *Hot-Swap RGB PCB*, *Acoustic Switch Plate*, *Custom Switches*, *PBT Keycaps*).
  - Nút "Back to Typing Mode" thu gọn bàn phím trở lại tức thì.
