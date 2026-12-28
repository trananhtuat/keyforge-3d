<div align="center">

# ⌨️ KeyForge 3D

**An interactive 3D mechanical keyboard web studio built with Google Antigravity — zero manual coding required.**

Type on your real keyboard to trigger real-time 3D key travel, RGB light waves, synthesized mechanical switch acoustics, live material customization, and a scroll-driven 5-layer exploded view at 60fps.

![Live Demo](https://trananhtuat.github.io/keyforge-3d/) 

<br/>

![YouTube Tutorial](https://youtu.be/gznaLbd-AJ8)

<br />

![KeyForge 3D Banner](https://github.com/user-attachments/assets/70eaabf6-25ea-4714-98ef-05e24f799bac)

*🇬🇧 [English Prompts](./PROMPTS_EN.md)  •  🇻🇳 [Bộ câu lệnh Tiếng Việt](./PROMPTS_VI.md)  •  📄 [Product Spec](./spec.md)*

</div>

---

## ✨ Highlights

| Feature | What It Does |
| :--- | :--- |
| **5-Layer 65% Architecture** | 67 sculpted keys across 5 separate hardware layers (CNC Case, Hot-Swap RGB PCB, Switch Plate, Switches, PBT Keycaps) — built procedurally with no heavy `.glb` files. |
| **Real-Time Typing Physics** | Responds directly to your physical keyboard (`keydown` / `keyup`) and mouse clicks with smooth spring animation and zero React re-render lag. |
| **Dynamic RGB Engine** | Switch live between **Ripple** (radial wave), **Wave** (color sweep), and **Reactive** (per-key glow). |
| **Procedural Switch Acoustics** | Browser-synthesized **Thocky**, **Creamy**, and **Clicky** profiles via Web Audio API — no external `.mp3` assets needed. |
| **Studio Customizer & WPM HUD** | Swap 3 keycap colorways (**Cyber Emerald**, **Stealth Carbon**, **Retro 90s**), 2 case materials (**Anodized Aluminum**, **Frosted Polycarbonate**), and track live **WPM / Accuracy**. |
| **Scroll-Driven Exploded View** | Scroll to separate all 5 hardware layers with interactive callouts while keeping the keyboard fully typeable. |

---

## ⚡ Quick Start — Build It With Google Antigravity (No Coding)

Follow these steps to recreate the entire website from scratch using the included Starter Pack:

### 1. One-Time Setup

1. Install **Google Antigravity** (official release).
2. Install **Node.js (LTS)** from [nodejs.org](https://nodejs.org) using default settings.
3. **Restart Google Antigravity** after installing Node.js so the agent can run setup commands properly.

### 2. Build Step by Step

1. Download or clone this repository into a local folder.
2. Open a clean project folder containing `spec.md` and `.agent/` inside **Google Antigravity**.
3. Copy and run the prompts in order:
   * 🇬🇧 **English:** [`PROMPTS_EN.md`](./PROMPTS_EN.md)
   * 🇻🇳 **Tiếng Việt:** [`PROMPTS_VI.md`](./PROMPTS_VI.md)

> **Tip:** Save a checkpoint or duplicate your folder whenever you are happy with a step so you can easily roll back if you want to retry a prompt.

---

## 💻 Local Setup — For Developers

### Requirements

* Node.js `v18+` (LTS recommended)
* `npm` or `pnpm`

### Run Locally

```bash
git clone https://github.com/your-username/keyforge-3d.git
cd keyforge-3d
npm install
npm run dev
```

Open `http://localhost:5173` in your browser and start typing.

### Production Build

```bash
npm run build
npm run preview
```

---

## 🧠 Architecture & Reusable AI Skills

This repository includes two reusable Agent Skills designed to keep AI-generated Three.js apps smooth at 60fps:

* **`.agent/skills/3d-webgl-architecture/SKILL.md`** — Enforces `InstancedMesh` batching, ref-based `useFrame` loops (avoiding React `useState` inside render loops), studio Lightformers, and GPU `.dispose()` cleanup.
* **`.agent/skills/3d-performance-audit/SKILL.md`** — Automated pre-deploy checklist for draw calls, memory leaks, Web Audio autoplay rules, ScrollTrigger conflicts, and mobile responsiveness.

### Project Structure

```text
keyforge-3d/
├── spec.md                                   # Complete 3D hardware & UX specification
├── PROMPTS_EN.md                             # Step-by-step Antigravity prompts (English)
├── PROMPTS_VI.md                             # Step-by-step Antigravity prompts (Vietnamese)
├── .agent/skills/
│   ├── 3d-webgl-architecture/SKILL.md        # 60fps R3F & WebGL coding rules
│   └── 3d-performance-audit/SKILL.md         # Pre-deploy WebGL audit checklist
├── src/
│   ├── audio/                                # Procedural Web Audio switch synthesizer
│   ├── components/
│   │   ├── keyboard/                         # 5 procedural 3D hardware layers
│   │   ├── Scene3D.jsx                       # Canvas, studio lighting & camera rig
│   │   └── ...                               # HUD, WPM bar & Customizer dock
│   ├── data/                                 # ANSI 65% layout coordinates & colorways
│   └── store/                                # Zustand store & non-reactive animation refs
└── vercel.json                               # Vercel SPA routing config
```

---

## 🛠️ Tech Stack

`Google Antigravity` · `React 19` · `Vite` · `Tailwind CSS` · `Three.js` · `React Three Fiber` · `Drei` · `GSAP ScrollTrigger` · `Zustand` · `Web Audio API` · `Lucide React`

---

## 🌐 Deploy to Vercel

1. Push your project folder to a GitHub repository.
2. Open [vercel.com](https://vercel.com) → **Add New Project** → **Import** your repo.
3. Keep the default Vite build settings and click **Deploy**.

---

## 👤 Author & Series

Built by **Tuat Tran Anh** — [@tuattrananh](https://youtube.com/@tuattrananh)

* **Part 1:** KeyForge 3D — Interactive 3D Mechanical Keyboard *(This Repo)*

If you build your own colorway or custom switch profile, share your live link in the YouTube comments!
