# 📰 MyNewsLens

**Real-Time Multi-Source News Radar &bull; 100% Local AI Intelligence Briefings &bull; Zero Cloud Telemetry**

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-brightgreen?logo=github)](https://btrahan1.github.io/MyNewsLens/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

🌐 **Live GitHub Pages URL:** [https://btrahan1.github.io/MyNewsLens/](https://btrahan1.github.io/MyNewsLens/)

MyNewsLens is a private, lightning-fast news aggregator and AI synthesis radar running locally on your hardware or purely client-side on GitHub Pages. It ingests 260+ live stories across 14 premier global wire services, sports networks, tech publications, and science journals—presenting clean editorial cards with zero ad-bloat, tracking scripts, or paywall popups.

---

## ✨ Key Features

- **🌐 14 Live Global Outlets:**
  - **📈 Markets & Wires:** Bloomberg, Reuters, CNBC
  - **🌍 World Events:** BBC News, NPR
  - **💻 Tech & Dev:** Ars Technica, Hacker News
  - **🇺🇸 US News:** Fox News
  - **🏅 Sports:** ESPN, BBC Sport
  - **🚀 Space:** Space.com, NASA Breaking News & Releases
  - **🔬 Science:** SciTechDaily, Live Science
- **🧠 Hybrid Local AI Synthesis:**
  - **Executive Global Intelligence Briefing:** Synthesizes the day's macro trends across world, tech, and market events into an objective executive digest using your local **Qwen 27B** LLM (:8081).
  - **Instant Article Bullet Digests:** 2-bullet breakdown (What Happened, Why It Matters, plus Critical Angle) powered directly in your browser using **WebGPU Llama 3.2 1B**—100% client-side with zero latency and zero cloud dependence.
- **🌓 Day & Night Visual Modes:**
  - Deep Navy tactical dark theme.
  - Daylight mode with soft sky-blue backdrop (`#edf4fc`) and high-contrast dark slate typography.
- **⏱️ Time-of-Day Filtering:**
  - Toggle between **All Hours**, **☀️ Day Stories** (6 AM - 6 PM), and **🌙 Night Stories** (6 PM - 6 AM).
- **🛡️ Smart Reading Auto-Refresh:**
  - 3-minute refresh cycle keeps feeds fresh.
  - Automatically **pauses** if you are moving your mouse, typing in the search box, reading an AI digest, or scrolling.
  - Resets back to 3m instantly anytime you click any category, outlet, or action button.
- **⛈️ Embedded Kinetic Weather Radar:**
  - One-click access to **AnimatedWeather**, featuring 60 FPS HTML5 canvas kinetic precipitation, wind streamlines, lightning strikes, thermal heatmaps, and a 12-hour NOAA forecast scrubber across 21 US hubs.

---

## 🚀 Getting Started

### Prerequisites
- Windows PowerShell 5.1+ or PowerShell 7+
- A modern web browser with WebGPU support (Chrome, Edge, or Brave)
- *(Optional for Qwen 27B)*: Local LLM server running on port `8081` (e.g. `llama-server` or `Ollama`)

### Quickstart
1. Clone the repository:
   ```bash
   git clone https://github.com/btrahan1/MyNewsLens.git
   cd MyNewsLens
   ```
2. Start the local server:
   ```powershell
   powershell -ExecutionPolicy Bypass -File server.ps1 -Port 5070
   ```
3. Open your browser:
   ```
   http://localhost:5070/
   ```

---

## 🔒 Privacy & Architecture

MyNewsLens was built from the ground up for total privacy and autonomy:
- **No external cloud tracking, analytics, or ads.**
- RSS feeds are pulled directly from original publisher endpoints via the local backend.
- Character encoding is parsed as strict **UTF-8**, preventing mojibake artifacts on smart quotes and em dashes.
- All AI model inference runs entirely on your local machine.

---

## 📄 License
MIT License. Free to use, modify, and distribute.
