# Dr. M.G.R. EventPulse — Maduravoyal Campus, Chennai

A vibrant event tracking and forecasting web app built for **Dr. M.G.R. Educational and Research Institute (Deemed to be University), Maduravoyal, Chennai – 600 095**, with **2 separate access modes (`Student Access` & `Admin Access`)**, campus photo gallery, official Google/Instagram/YouTube/Maps sources, single-link external registration, and live notifications!

---

## 🔐 Two Access Modes
1. **Student / Staff Viewer Access (Default)**
   - Browse upcoming Technical, Non-Technical, Sports, Cultural (**RAIN**), and Staff/FDP events.
   - See clear **For Students (Non-Staff)** / **For Staff / Faculty Only** / **Open to All** tags below every title.
   - View cash prizes, timing, venue, countdowns, campus photos, and click **Register Now ↗** (single external form link).
   - Enable **Notify Me** bell reminders & receive live alerts.
   - *Cannot post, edit, or delete events.*
2. **Admin / Organizer Access**
   - Click **Student • Admin Login** in the top bar (or footer).
   - **Demo Login:** username `admin` • passcode `admin@123`
   - Unlocks: **+ Post Event**, **Edit / Push Update Alerts**, **Delete Event**, **📢 Send Alert** (broadcast), **Edit Official Social Links**, and **Change Admin Passcode**.

> **Important Security Note:** Because this project currently runs as a pure static website (no backend server), edits and the Admin passcode are stored in the visitor's browser (`localStorage`). For **real public multi-device syncing** (where an Admin posts from a laptop and all 5,000 students instantly see it on their phones with server-verified Admin login), connect a free backend like **Firebase (Auth + Firestore)** or **Supabase**.

---

## 🌍 How to Make This Website LIVE for FREE (So Anyone Can Open It!)

### Option 1 — **Netlify Drop** (Easiest — Takes 60 seconds!)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop) and sign in free (Google / GitHub / Email).
2. Drag and drop this entire folder:
   `C:\Users\loq\.gemini\antigravity\scratch\campus-pulse-events`
3. Netlify instantly gives you a live public link like `https://mgr-eventpulse.netlify.app` that anyone on a phone or laptop can open for free!

### Option 2 — **GitHub Pages** (Free forever, great for college projects!)
1. Create a free account on [github.com](https://github.com) and create a new public repository named `mgr-eventpulse`.
2. Upload all files from this folder (`index.html`, `styles.css`, `data.js`, `app.js`, `README.md`, and the `assets` folder).
3. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / root) → Save**.
4. Your website goes live free at `https://YOUR-USERNAME.github.io/mgr-eventpulse/`!

### Option 3 — **Vercel** (Fast & free)
1. Go to [vercel.com](https://vercel.com), import your GitHub repository, and click **Deploy**.

---

## 🌐 Official Sources Linked
- **Official Website:** https://drmgrdu.ac.in/
- **Google Search:** Dr. M.G.R. Educational and Research Institute, Maduravoyal
- **Google Maps (Main Campus):** Periyar E.V.R. High Road (NH-4), Maduravoyal, Chennai – 600 095
- **YouTube Official Channel:** https://www.youtube.com/@MGRERI
- **Instagram:** `#drmgruniversity` (Admins can paste the exact official Instagram profile URL in **Admin Settings**)

2. **Swap in Custom Event Thumbnails**
   - Upload your own event thumbnail images into the `assets/` folder on GitHub (or use the photo upload button when adding/editing an event).
