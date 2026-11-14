# ⚡ Bhavya's AI Agent

High-performance autonomous cognitive workspace featuring **275+ virtual specialist swarms**, **Quantum HUD 4DX interface**, and direct cross-application synchronization with **Bhavya's AI Assistant**.

---

## 📂 File & Folder Structure — Direct Edit Guide

| File / Folder | What It Does | When to Edit |
| :--- | :--- | :--- |
| `index.html` | Main application HTML structure | Edit welcome modal, UI containers, or DOM layout |
| `style.css` | Full styling & 4DX themes | Edit colors, glowing effects, and Quantum HUD styles (Line 4220+) |
| `app.js` | Main application logic & event handlers | Edit agent execution, chat flow, and UI interactions |
| `4dx.css` & `4dx-script.js` | WebGL 4DX shaders & visual engine | Edit background particle waves and 3D canvas physics |
| `security.js` | PBKDF2 (100k rounds) cryptographic suite | Edit client encryption, hashing, and brute-force rate limiters |
| `authSync.js` | Supabase multi-app authentication client | Edit cloud synchronization logic for user accounts & Super Admin |
| `agents.json` | 275+ AI specialists definitions | Add, remove, or modify specialist names, icons, and system prompts |
| `server.js` | Node.js local proxy & static web server | Modify local server port (default: 3000) or HTTP headers |
| `keys.json` | Encrypted local API key storage | Configure offline API keys for local execution |
| `api/proxy.js` | Serverless AI model gateway | Edit Vercel backend proxy for Gemini, Groq, Cerebras, etc. |
| `scripts/` | Maintenance & optimization tools | Run database migration or agent prompt compression scripts |

---

## 🚀 How to Run Locally

```bash
cd "C:\Users\bhavy\OneDrive\Desktop\Bhavya's AI Agent"
npm start
```
The application will be live at: **http://localhost:3000**

---

## 🌐 Production Deployment

- **Live URL**: [https://bhavyas-ai-agent.vercel.app](https://bhavyas-ai-agent.vercel.app)
- **Vercel Scope**: `ai-assistant7`
- **Deploy Command**: `npx vercel --prod --yes --scope ai-assistant7`

---

## 🛡️ Security & Super Admin

- **Shared Supabase Backend**: `https://igjljyssjyeblhaqffiw.supabase.co` (table: `college_notes`)
- **Super Admin Account**: `Bhavya Mishra` (password: `R1m 917700`)
- Features client-side zero-trust PBKDF2 password stretching with 100,000 iterations and rate-limiting lockout.
