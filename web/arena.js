// Clinical Agent Arena UI:
// 1) Arena.ai-styled Landing Page: Platform Picker (GHR vs AHR) + Side-by-Side Leaderboards, Pareto Frontier & 78-Tool Catalog
// 2) Full-Screen Live AHR v2 Platform (?platform=ahr): 78 MCP Tools Explorer + BYOK Agent/Harness Runner + Live Synced Hospital Viewer
// 3) Embedded Live GHR Desktop Arena HUD (?platform=ghr): Menubar controls + BYOK CUA/SoM/DOM Agent Drawer over the 13-App Hospital Desktop

import {
  ARENA_META,
  LEADERBOARD_DATA,
  BENCHMARK_SUITES,
  OVERALL_AVERAGE_SUITE,
  TASK_WORKFLOW_SUITES,
  ARENA_CATEGORIES,
  PROVIDERS,
  HARNESSES,
  STARTER_TASKS,
  providerLogoSvg,
  arenaLogoSvg,
  fmtDuration,
} from '/arena-data.js?v=32';
import { McpClient, runAhrAgent, runGhrAgent, clearGhrOverlays } from '/arena-runner.js';
import { view } from '/shared/fhir.js';

const ARENA_CSS = `
/* ========== Healthcare Arena (agenthealthrecord Terminal / Periwinkle / Lavender Aesthetic) ========== */
#arena-home {
  position: fixed;
  inset: 0;
  z-index: 500;
  background-color: #ffffff;
  background-image: radial-gradient(#dce4f0 1.1px, transparent 1.1px);
  background-size: 22px 22px;
  color: #1f2433;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif;
  font-size: 14px;
  line-height: 1.55;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
#arena-home[hidden], #ahr-workspace[hidden], #ghr-arena-drawer[hidden], #arena-auth-modal[hidden] {
  display: none !important;
}
#arena-home *, #ahr-workspace *, #ghr-arena-drawer *, #arena-auth-modal * {
  box-sizing: border-box;
}
.ar-tdots { display: inline-flex; gap: 6px; align-items: center; }
.ar-tdot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.ar-tdot.r { background: #ff5f56; }
.ar-tdot.y { background: #ffbd2e; }
.ar-tdot.g { background: #27c93f; }
.ar-status-dot {
  width: 7px; height: 7px; border-radius: 50%; background: #22c55e; display: inline-block;
  box-shadow: 0 0 0 3px rgba(34,197,94,0.16);
}
@keyframes arBlink {
  0%, 42% { opacity: 1; }
  48%, 88% { opacity: 0; }
  94%, 100% { opacity: 1; }
}
.ar-cursor {
  display: inline-block; width: 10px; height: 0.85em;
  background: #85B5FF; vertical-align: -2px; margin-left: 5px;
  border-radius: 2px; animation: arBlink 1.1s ease-in-out infinite;
}

/* Top Navbar (Frosted white + terminal path + dark active pill with blue > caret) */
.ar-topbar {
  height: 58px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid #dfe5f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  gap: 12px;
  flex-shrink: 0;
}
.ar-brand-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ar-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid #d5deec;
  background: #f8fafd;
  color: #334155;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.ar-icon-btn:hover { background: #ffffff; border-color: #85B5FF; }
.ar-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
  user-select: none;
}
.ar-term-path {
  background: #f6f8fb;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 3px 9px;
  color: #1f2433;
  font-weight: 700;
}
.ar-brand-sub {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11px;
  font-weight: 700;
  color: #3b66c4;
  background: #eef6ff;
  border: 1px solid #cfe2ff;
  padding: 2px 8px;
  border-radius: 6px;
}
.ar-top-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #f4f6fa;
  padding: 4px;
  border-radius: 10px;
  border: 1px solid #e2e7f1;
}
.ar-top-tab {
  padding: 6px 14px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}
.ar-top-tab:hover { background: #ffffff; border-color: #d5deec; color: #1d1d1f; }
.ar-top-tab.active {
  background: #1d1d1f;
  border-color: #1d1d1f;
  color: #ffffff;
  box-shadow: 0 1px 4px rgba(0,0,0,0.10);
}
.ar-top-tab.active::before {
  content: ">";
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  color: #85B5FF;
  font-weight: 800;
  margin-right: 5px;
}
.ar-top-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ar-search {
  height: 34px;
  width: 185px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid #d5deec;
  background: #f8fafd;
  color: #1f2433;
  font-size: 13px;
}
.ar-search:focus { outline: 2px solid #85B5FF; background: #ffffff; border-color: #6ea4ff; }
.ar-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 9px;
  border: 1px solid #d5deec;
  background: #f8fafd;
  color: #1d1d1f;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  box-shadow: 0 1px 3px rgba(15,23,42,0.04);
  transition: all 0.15s ease;
}
.ar-btn:hover { background: #ffffff; border-color: #85B5FF; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(133,181,255,0.18); }
.ar-btn.dark {
  background: #1d1d1f;
  border-color: #1d1d1f;
  color: #ffffff;
}
.ar-btn.dark:hover { background: #2c2c30; border-color: #2c2c30; }
.ar-btn.blue {
  background: #6ea4ff;
  border-color: #5b96fc;
  color: #ffffff;
}
.ar-btn.blue:hover { background: #4f8ef7; }

/* Body Layout with Left Rail */
.ar-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}
.ar-sidebar {
  width: 236px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(8px);
  border-right: 1px dashed #d8e0ee;
  padding: 14px 10px 24px;
  overflow-y: auto;
  flex-shrink: 0;
}
.ar-sidebar.collapsed { display: none; }
.ar-nav-group {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  padding: 14px 10px 6px;
}
.ar-nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #334155;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: all 0.14s ease;
}
.ar-nav-item:hover { background: #eef6ff; color: #1d1d1f; border-color: #dbeafe; }
.ar-nav-item.active {
  background: #1d1d1f;
  color: #ffffff;
  font-weight: 600;
  border-color: #1d1d1f;
}
.ar-nav-item.active .ar-nav-pill {
  background: rgba(133, 181, 255, 0.22);
  border-color: rgba(133, 181, 255, 0.4);
  color: #ABD1FF;
}
.ar-nav-pill {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 5px;
  background: #f4f7fc;
  border: 1px solid #dce4f2;
  color: #3b66c4;
  font-weight: 600;
}

/* Minimal Opening Terminal Screen */
.ar-open-stage {
  min-height: calc(100vh - 96px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}
.ar-open-term {
  width: 680px;
  max-width: 100%;
  background: #ffffff;
  border: 1px solid #d7dfed;
  border-radius: 16px;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.07), 0 2px 8px rgba(15, 23, 42, 0.03);
  overflow: hidden;
}
.ar-open-inner {
  padding: 48px 36px 46px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}
.ar-open-title {
  font-size: clamp(2rem, 4.2vw, 3rem);
  font-weight: 850;
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: #6ea4ff;
  margin: 0;
}
.ar-open-sub {
  margin: -8px 0 4px;
  font-size: 14px;
  color: #6e6e73;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}
.ar-pill-row {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
.ar-mode-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 214px;
  padding: 10px 20px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.16s ease;
}
.ar-task-gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 12px;
  margin-top: 12px;
}
.ar-task-card {
  background: #ffffff;
  border: 1px solid #d7dfed;
  border-radius: 12px;
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  box-shadow: 0 2px 8px rgba(15,23,42,0.03);
}
.ar-task-card h4 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: #1d1d1f;
  line-height: 1.35;
}
.ar-oss-box {
  background: #f8fafd;
  border: 1px solid #dce4f2;
  border-radius: 10px;
  padding: 10px 11px;
  font-size: 11.5px;
  color: #475467;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ar-oss-box b { color: #1d1d1f; font-size: 12px; }
.ar-oss-link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 7px;
  background: #ffffff;
  border: 1px solid #d5deec;
  color: #1d1d1f;
  text-decoration: none;
  font-size: 11.5px;
  font-weight: 600;
  transition: all 0.14s ease;
}
.ar-oss-link:hover { border-color: #85B5FF; background: #eef6ff; }
.ar-info-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
  margin-top: 18px;
}
.ar-info-card {
  background: #ffffff;
  border: 1px solid #d7dfed;
  border-radius: 14px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  text-decoration: none;
  color: inherit;
  box-shadow: 0 4px 16px rgba(15,23,42,0.03);
  transition: all 0.15s ease;
}
.ar-info-card:hover {
  border-color: #85B5FF;
  transform: translateY(-1px);
  box-shadow: 0 10px 24px rgba(110,164,255,0.14);
}
.ar-info-card h4 { margin: 0; font-size: 15px; font-weight: 700; color: #1d1d1f; }
.ar-info-card p { margin: 0; font-size: 12.5px; color: #52525b; line-height: 1.5; }
.ar-info-link { margin-top: auto; padding-top: 4px; font-size: 12px; font-weight: 700; color: #3b66c4; }

.ar-flag-box {
  margin-top: 10px;
  padding: 10px 12px;
  background: #1e1b2e;
  border: 1px solid #f87171;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.ar-mode-pill.gui {
  background: #ffffff;
  color: #1d1d1f;
  border: 1px solid #d5deec;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
}
.ar-mode-pill.gui:hover {
  background: #f8fbff;
  border-color: #85B5FF;
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(110, 164, 255, 0.18);
}
.ar-mode-pill.ahr {
  background: #1d1d1f;
  color: #ffffff;
  border: 1px solid #1d1d1f;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
}
.ar-mode-pill.ahr:hover {
  background: #2c2c30;
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(110, 164, 255, 0.28);
}
.ar-mode-pill .caret {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  color: #85B5FF;
  font-weight: 800;
}
.ar-stack-wrap {
  margin-top: 8px;
  padding-top: 18px;
  border-top: 1px dashed #e2e8f0;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
}
.ar-stack-label {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11px;
  color: #64748b;
  letter-spacing: 0.03em;
}
.ar-stack-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.ar-stack-chip {
  font-size: 11.5px;
  font-weight: 600;
  color: #334155;
  background: #f6f8fb;
  border: 1px solid #dce4f2;
  padding: 3px 10px;
  border-radius: 999px;
}
.ar-domain-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 9px;
  margin: 0 0 20px;
}
.ar-domain-item {
  background: #f8fafd;
  border: 1px solid #dce4f2;
  border-radius: 9px;
  padding: 9px 11px;
}
.ar-domain-item b {
  display: block;
  font-size: 12.5px;
  color: #1d1d1f;
  margin-bottom: 2px;
}
.ar-domain-item span {
  font-size: 11.5px;
  color: #52525b;
  line-height: 1.4;
}

.ar-p3-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px 22px 22px;
  box-shadow: 0 8px 28px rgba(15, 23, 42, 0.04);
  margin-bottom: 20px;
}
.ar-p3-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.ar-p3-legend {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  font-size: 12.5px;
  font-weight: 600;
  color: #334155;
}
.ar-p3-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.ar-p3-dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  display: inline-block;
}
.ar-p3-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.ar-p3-grid.single {
  grid-template-columns: 1fr;
}
.ar-p3-single-rows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 28px;
}
@media (max-width: 820px) {
  .ar-p3-single-rows { grid-template-columns: 1fr; }
}
.ar-lb-controls {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.ar-bench-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  background: #ffffff;
  border: 1px solid #d5deec;
  border-radius: 9px;
  padding: 0 10px 0 11px;
  height: 36px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.ar-bench-select-label {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.ar-bench-select {
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 700;
  color: #1d1d1f;
  outline: none;
  cursor: pointer;
  padding-right: 4px;
}
@media (max-width: 1060px) {
  .ar-p3-grid { grid-template-columns: 1fr; }
}
.ar-p3-box {
  background: #f9fbfe;
  border: 1px solid #e6edf7;
  border-radius: 12px;
  padding: 14px 15px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.ar-p3-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #1d1d1f;
  margin-bottom: 2px;
}
.ar-p3-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ar-p3-mname {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #1f2433;
}
.ar-p3-mleft {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ar-p3-nums {
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  white-space: nowrap;
}
.ar-p3-bars {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ar-p3-track {
  width: 100%;
  height: 8px;
  background: #eaf0f8;
  border-radius: 999px;
  overflow: hidden;
}
.ar-p3-fill-ghr {
  height: 100%;
  background: #FF0A23;
  border-radius: 999px;
  transition: width 0.25s ease;
}
.ar-p3-fill-ahr {
  height: 100%;
  background: #84C6FA;
  border-radius: 999px;
  transition: width 0.25s ease;
}

.ar-cat-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

/* Main Scroll Canvas */
.ar-main {
  flex: 1;
  overflow-y: auto;
  padding: 20px 28px 64px;
}
.ar-container {
  max-width: 1320px;
  margin: 0 auto;
}

/* Terminal-Window Hero + Platform Picker Cards */
.ar-hero-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px dashed #d8e0ee;
  flex-wrap: wrap;
}
.ar-hero-title {
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(1.65rem, 2.6vw, 2.2rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  margin: 0 0 3px;
  color: #6ea4ff;
  line-height: 1.18;
}
.ar-hero-prompt {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  color: #85B5FF;
  font-weight: 700;
  margin-right: 6px;
}
.ar-hero-sub {
  margin: 0;
  color: #6e6e73;
  font-size: 13.5px;
}
.ar-platforms-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 24px;
}
@media (max-width: 980px) {
  .ar-platforms-grid, .ar-lb-grid { grid-template-columns: 1fr !important; }
  .ar-sidebar { display: none; }
}
.ar-plat-card {
  background: #ffffff;
  border: 1px solid #d7dfed;
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.05), 0 2px 6px rgba(15, 23, 42, 0.02);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}
.ar-plat-card:hover {
  border-color: #85B5FF;
  box-shadow: 0 16px 40px rgba(110, 164, 255, 0.14);
  transform: translateY(-1px);
}
.ar-term-bar {
  background: #f6f8fb;
  border-bottom: 1px solid #e2e8f0;
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11.5px;
  color: #475467;
}
.ar-plat-card.ahr .ar-term-bar { background: linear-gradient(90deg, #eef6ff, #f6f9ff); }
.ar-plat-card.ghr .ar-term-bar { background: linear-gradient(90deg, #f8fafd, #ffffff); }
.ar-plat-inner {
  padding: 15px 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
}
.ar-plat-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.ar-plat-kicker {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #3b66c4;
  margin-bottom: 2px;
}
.ar-plat-card.ghr .ar-plat-kicker { color: #7e3af2; }
.ar-plat-name {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #1d1d1f;
  margin: 0;
}
.ar-plat-desc {
  margin: 0;
  color: #4b5563;
  font-size: 13px;
  line-height: 1.5;
}
.ar-stat-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ar-stat-chip {
  background: #f8fafd;
  border: 1px solid #dce4f2;
  border-radius: 7px;
  padding: 4px 9px;
  font-size: 11.5px;
  color: #334155;
}
.ar-plat-card.ghr .ar-stat-chip { background: #f8fafd; border-color: #d5deec; }
.ar-stat-chip b { color: #1d1d1f; font-weight: 700; }
.ar-plat-launch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 4px;
}
.ar-plat-task-sel {
  flex: 1;
  height: 36px;
  border-radius: 9px;
  border: 1px solid #d5deec;
  background: #f8fafd;
  padding: 0 10px;
  font-size: 12.5px;
  color: #1f2433;
  min-width: 0;
}
.ar-launch-cta {
  height: 36px;
  padding: 0 16px;
  border-radius: 9px;
  border: 1px solid transparent;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.ar-launch-cta.ahr { background: #1d1d1f; color: #ffffff; border-color: #1d1d1f; }
.ar-launch-cta.ahr:hover { background: #2c2c30; transform: translateY(-1px); box-shadow: 0 4px 14px rgba(110,164,255,0.28); }
.ar-launch-cta.ghr { background: #ffffff; color: #1d1d1f; border-color: #d5deec; }
.ar-launch-cta.ghr:hover { background: #f8fbff; border-color: #85B5FF; transform: translateY(-1px); }

/* Side-by-Side Leaderboard Terminal Cards */
.ar-section-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 6px 0 14px;
  flex-wrap: wrap;
}
.ar-section-title {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
  color: #1d1d1f;
}
.ar-metric-toggle {
  display: inline-flex;
  background: #f4f6fa;
  padding: 3px;
  border-radius: 9px;
  border: 1px solid #e2e7f1;
}
.ar-metric-toggle button {
  border: none;
  background: transparent;
  padding: 5px 12px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  color: #475467;
  cursor: pointer;
}
.ar-metric-toggle button.active {
  background: #1d1d1f;
  color: #ffffff;
}
.ar-lb-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 24px;
}
.ar-lb-card {
  background: #ffffff;
  border: 1px solid #d7dfed;
  border-radius: 16px;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.04);
  overflow: hidden;
}
.ar-lb-body {
  padding: 18px 20px 20px;
}
.ar-lb-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.ar-lb-title {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #1d1d1f;
  margin: 0 0 2px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ar-lb-sub {
  margin: 0;
  font-size: 12.5px;
  color: #6e6e73;
}

/* Vertical Periwinkle / Lavender Bar Chart with 95% CI Whiskers */
.ar-vchart {
  position: relative;
  height: 192px;
  padding: 14px 6px 34px 38px;
  margin-bottom: 14px;
  user-select: none;
}
.ar-vchart-grid {
  position: absolute;
  left: 38px;
  right: 6px;
  top: 14px;
  bottom: 34px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}
.ar-vchart-line {
  position: relative;
  border-bottom: 1px dashed #e2e8f0;
  width: 100%;
  height: 0;
}
.ar-vchart-line span {
  position: absolute;
  left: -38px;
  top: -8px;
  width: 32px;
  text-align: right;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}
.ar-vchart-bars {
  position: relative;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: 6px;
  z-index: 1;
}
.ar-vbar-col {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  position: relative;
  cursor: pointer;
}
.ar-vbar-fill {
  width: min(28px, 72%);
  background: linear-gradient(180deg, #6ea4ff 0%, #85B5FF 100%);
  border-radius: 6px 6px 0 0;
  transition: height 0.25s ease, filter 0.15s ease;
  position: relative;
}
.ar-lb-card.ghr-card .ar-vbar-fill {
  background: linear-gradient(180deg, #b993e8 0%, #d4b6f5 100%);
}
.ar-vbar-col:hover .ar-vbar-fill { filter: brightness(0.92); }
.ar-vbar-ci {
  position: absolute;
  width: 1.5px;
  background: #475569;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
}
.ar-vbar-ci::before, .ar-vbar-ci::after {
  content: "";
  position: absolute;
  left: -4px;
  width: 9.5px;
  height: 1.5px;
  background: #475569;
}
.ar-vbar-ci::before { top: 0; }
.ar-vbar-ci::after { bottom: 0; }
.ar-vbar-logo {
  position: absolute;
  bottom: -27px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ar-vbar-tip {
  display: none;
  position: absolute;
  bottom: calc(100% + 4px);
  background: #1d1d1f;
  color: #fff;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
  z-index: 10;
  pointer-events: none;
}
.ar-vbar-col:hover .ar-vbar-tip { display: block; }

/* Ranked Table */
.ar-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.ar-table th {
  text-align: right;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
  padding: 6px 6px 10px;
  border-bottom: 1px dashed #dfe5f0;
}
.ar-table th:first-child { text-align: left; }
.ar-table td {
  padding: 8.5px 6px;
  border-bottom: 1px solid #f1f5f9;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: #1f2433;
}
.ar-table tr:last-child td { border-bottom: none; }
.ar-table tr:hover td { background: #f8fbff; }
.ar-table td:first-child { text-align: left; }
.ar-model-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ar-rank {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 700;
  color: #475467;
  background: #f4f6fa;
  flex-shrink: 0;
}
.ar-rank.r1 { background: #eef6ff; color: #1d4ed8; border: 1px solid #ABD1FF; }
.ar-rank.r2 { background: #f4f7fc; color: #334155; border: 1px solid #d5deec; }
.ar-rank.r3 { background: #fff1f2; color: #be123c; border: 1px solid #FFDEDE; }
.ar-model-name {
  font-weight: 600;
  color: #1d1d1f;
}
.ar-model-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: #3b66c4;
  background: #eef6ff;
  border: 1px solid #cfe2ff;
  padding: 1px 6px;
  border-radius: 5px;
}
.ar-score-strong { font-weight: 800; color: #1d1d1f; }

/* Tools Explorer Grid on Landing Page */
.ar-tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 12px;
}
.ar-tool-tile {
  background: #ffffff;
  border: 1px solid #dce4f2;
  border-radius: 12px;
  padding: 13px 15px;
  box-shadow: 0 2px 8px rgba(15,23,42,0.03);
}
.ar-tool-tile h4 {
  margin: 0 0 5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
  color: #1e3a8a;
}

/* ========== 1-Step Sandbox Sign-In Modal ========== */
#arena-auth-modal {
  position: fixed;
  inset: 0;
  z-index: 950;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.ar-modal-card {
  width: 440px;
  max-width: 100%;
  background: #ffffff;
  color: #18181b;
  border-radius: 16px;
  border: 1px solid #e4e4e7;
  padding: 24px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.22);
}
.ar-modal-card h3 { margin: 0 0 6px; font-size: 19px; }
.ar-modal-card p { margin: 0 0 16px; font-size: 13.5px; color: #52525b; }
.ar-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
.ar-field label { font-size: 12px; font-weight: 600; color: #3f3f46; }
.ar-field input, .ar-field select, .ar-field textarea {
  border: 1px solid #d4d4d8;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13.5px;
  color: #18181b;
  background: #fff;
  font-family: inherit;
}

/* ========== Full-Screen Live AHR v2 Platform (?platform=ahr) ========== */
#ahr-workspace {
  position: fixed;
  inset: 0;
  z-index: 480;
  background: #0f172a;
  color: #f1f5f9;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
  font-size: 13.5px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ahr-topbar {
  height: 48px;
  background: #090d16;
  border-bottom: 1px solid #1e293b;
  display: flex;
  align-items: center;
  padding: 0 14px;
  gap: 10px;
  flex-shrink: 0;
}
.ahr-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  background: #1e293b;
  color: #e2e8f0;
  border: 1px solid #334155;
  cursor: pointer;
}
.ahr-pill:hover { background: #334155; }
.ahr-pill.primary { background: #2563eb; border-color: #3b82f6; color: #fff; }
.ahr-pill.branch { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #93c5fd; }
.ahr-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 300px minmax(420px, 1fr) 460px;
  overflow: hidden;
}
.ahr-grid.hide-preview {
  grid-template-columns: 300px minmax(420px, 1fr);
}
@media (max-width: 1150px) {
  .ahr-grid { grid-template-columns: 260px 1fr; }
  .ahr-right-pane { display: none; }
}
.ahr-left-pane {
  background: #0b1120;
  border-right: 1px solid #1e293b;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ahr-pane-head {
  padding: 10px 12px;
  border-bottom: 1px solid #1e293b;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.ahr-dark-input {
  width: 100%;
  background: #131c31;
  border: 1px solid #293548;
  color: #f8fafc;
  border-radius: 7px;
  padding: 6px 9px;
  font-size: 12.5px;
}
.ahr-tool-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ahr-tool-btn {
  width: 100%;
  text-align: left;
  background: #111827;
  border: 1px solid #1f2937;
  border-radius: 8px;
  padding: 8px 10px;
  color: #e2e8f0;
  cursor: pointer;
}
.ahr-tool-btn:hover, .ahr-tool-btn.active {
  background: #1e293b;
  border-color: #3b82f6;
}
.ahr-tool-btn code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: #93c5fd;
  display: block;
  margin-bottom: 2px;
}
.ahr-tool-meta {
  font-size: 10.5px;
  color: #94a3b8;
  display: flex;
  justify-content: space-between;
}

/* Center Agent & MCP Execution Stream */
.ahr-center-pane {
  background: #0f172a;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ahr-config-panel {
  background: #131c31;
  border-bottom: 1px solid #1e293b;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.ahr-cfg-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}
.ahr-cfg-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ahr-cfg-field label {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}
.ahr-stream {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px 32px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ahr-metrics-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 7px 16px;
  background: #090d16;
  border-bottom: 1px solid #1e293b;
  font-size: 12px;
  color: #94a3b8;
  flex-wrap: wrap;
}
.ahr-metrics-bar b { color: #f8fafc; font-variant-numeric: tabular-nums; }
.ahr-event {
  background: #131c31;
  border: 1px solid #1e293b;
  border-radius: 10px;
  padding: 11px 13px;
}
.ahr-event.call { border-left: 3px solid #3b82f6; }
.ahr-event.result { border-left: 3px solid #10b981; }
.ahr-event.error { border-left: 3px solid #ef4444; }
.ahr-event.final { border: 1px solid #3b82f6; background: #172554; }
.ahr-event pre {
  margin: 6px 0 0;
  padding: 8px 10px;
  background: #090d16;
  border-radius: 7px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  color: #cbd5e1;
  overflow-x: auto;
  max-height: 240px;
  white-space: pre-wrap;
  word-break: break-word;
}
.ahr-render-img {
  margin-top: 8px;
  max-width: 100%;
  max-height: 320px;
  border-radius: 8px;
  border: 1px solid #334155;
  background: #000;
}

/* Right Synchronized Live Hospital App Pane */
.ahr-right-pane {
  background: #0b1120;
  border-left: 1px solid #1e293b;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ahr-app-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 7px 8px;
  background: #090d16;
  border-bottom: 1px solid #1e293b;
  overflow-x: auto;
}
.ahr-app-tab {
  padding: 4px 9px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: #94a3b8;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.ahr-app-tab.active {
  background: #1e293b;
  border-color: #334155;
  color: #f8fafc;
}
.ahr-live-frame {
  flex: 1;
  width: 100%;
  border: none;
  background: #ffffff;
}

/* ========== Integrated Live Clinical Desktop + White OpenAI-Style Left Side Panel (Both GHR & AHR) ========== */
@media (min-width: 900px) {
  body.ghr-drawer-open #desktop,
  body.ghr-drawer-open #wallpaper,
  body.ghr-drawer-open .veil {
    left: 340px !important;
    width: calc(100vw - 340px) !important;
  }
  body.ghr-drawer-open #menubar {
    left: 340px !important;
    right: 0 !important;
    width: calc(100vw - 340px) !important;
    font-size: 0.92rem !important;
  }
  body.ghr-drawer-open .menu {
    left: 348px !important;
  }
  body.ghr-drawer-open #windows {
    left: 340px !important;
    right: 0 !important;
    width: calc(100vw - 340px) !important;
  }
  body.ghr-drawer-open #dock {
    left: calc(340px + (100vw - 340px) / 2) !important;
    max-width: calc(100vw - 364px) !important;
    gap: 0.65rem !important;
    padding: 0.6rem 0.85rem !important;
    border-radius: 1.2rem !important;
  }
  body.ghr-drawer-open #dock button {
    --dock-w: min(3.35rem, calc((100vw - 390px) / var(--dock-n, 9) - 0.65rem)) !important;
  }
}
#ghr-arena-drawer {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: 340px;
  max-width: 100vw;
  z-index: 420;
  background: #ffffff;
  color: #1f2433;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif;
  font-size: 13px;
}
.ghr-dr-head {
  height: 46px;
  padding: 0 12px;
  background: #ffffff;
  border-bottom: 1px solid #f0f2f6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}
.ghr-head-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.ghr-icon-btn {
  height: 28px;
  min-width: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #475467;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.14s ease;
}
.ghr-icon-btn:hover { background: #f3f5f9; color: #1d1d1f; }
.ghr-seg {
  display: inline-flex;
  background: #f3f5f9;
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}
.ghr-seg button {
  height: 24px;
  padding: 0 9px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #64748b;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}
.ghr-seg button.active {
  background: #ffffff;
  color: #1d1d1f;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}
.ghr-chat-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #ffffff;
}
.ghr-user-bubble {
  align-self: flex-end;
  max-width: 90%;
  background: #eaf2ff;
  color: #1e293b;
  border-radius: 14px;
  padding: 10px 13px;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
}
.ghr-empty-state {
  margin: auto 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 8px 4px;
}
.ghr-empty-title {
  font-size: 15px;
  font-weight: 750;
  color: #1d1d1f;
  letter-spacing: -0.01em;
}
.ghr-empty-sub {
  font-size: 12.5px;
  color: #64748b;
  line-height: 1.5;
}
.ghr-quick-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 4px;
}
.ghr-quick-btn {
  text-align: left;
  background: #f8fafd;
  border: 1px solid #e4eaf3;
  border-radius: 10px;
  padding: 9px 11px;
  color: #1f2433;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}
.ghr-quick-btn:hover { background: #eef5ff; border-color: #bcd4ff; }
.ghr-quick-btn span {
  display: block;
  font-size: 11px;
  font-weight: 500;
  color: #64748b;
  margin-top: 2px;
}
.ghr-metrics-line {
  padding: 0 14px 6px;
  font-size: 11px;
  color: #64748b;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ghr-metrics-line:empty { display: none; }
.ghr-composer-wrap {
  padding: 8px 12px 12px;
  background: #ffffff;
  border-top: 1px solid #f2f4f8;
  position: relative;
  flex-shrink: 0;
}
.ghr-settings-pop {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 13px;
  padding: 12px;
  margin-bottom: 8px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ghr-settings-pop[hidden] { display: none; }
.ghr-light-label {
  font-size: 10.5px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  display: block;
  margin-bottom: 3px;
}
.ghr-light-input {
  width: 100%;
  background: #f8fafc;
  border: 1px solid #dbe3ee;
  color: #1d1d1f;
  border-radius: 8px;
  padding: 6px 9px;
  font-size: 12.5px;
  outline: none;
}
.ghr-light-input:focus { border-color: #6ea4ff; background: #ffffff; }
.ghr-composer-box {
  background: #ffffff;
  border: 1px solid #dce2ec;
  border-radius: 16px;
  padding: 10px 10px 8px 12px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ghr-composer-box:focus-within {
  border-color: #85B5FF;
  box-shadow: 0 2px 14px rgba(110, 164, 255, 0.14);
}
.ghr-composer-ta {
  width: 100%;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  color: #1d1d1f;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.45;
  min-height: 44px;
  max-height: 140px;
}
.ghr-composer-ta::placeholder { color: #94a3b8; }
.ghr-composer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ghr-composer-left {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex: 1;
}
.ghr-chip-btn {
  height: 27px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  white-space: nowrap;
}
.ghr-chip-btn:hover { background: #eef4ff; border-color: #bfd6ff; color: #1d1d1f; }
.ghr-chip-btn.warn { background: #fff7ed; border-color: #fed7aa; color: #c2410c; }
.ghr-report-btn {
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid #fecaca;
  background: #fff5f5;
  color: #b91c1c;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  transition: all 0.14s ease;
}
.ghr-report-btn:hover { background: #fee2e2; border-color: #f87171; }
.ghr-report-btn:disabled { opacity: 0.7; cursor: default; }
.ghr-inline-model {
  border: none;
  background: transparent;
  color: #475467;
  font-size: 11.5px;
  font-weight: 600;
  outline: none;
  cursor: pointer;
  max-width: 145px;
  text-overflow: ellipsis;
}
.ghr-send-btn {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: none;
  background: #2563eb;
  color: #ffffff;
  font-size: 15px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.14s ease;
}
.ghr-send-btn:hover { background: #1d4ed8; }
.ghr-send-btn.stop { background: #dc2626; font-size: 12px; }

/* Light-mode stream events inside the white side panel */
#ghr-arena-drawer .ahr-event {
  background: #f8fafc;
  border: 1px solid #e6ebf2;
  color: #1f2433;
  border-radius: 12px;
  padding: 9px 11px;
  font-size: 12.5px;
}
#ghr-arena-drawer .ahr-event.call {
  background: #f5f9ff;
  border-color: #dbeafe;
}
#ghr-arena-drawer .ahr-event.result {
  background: #f8fafc;
  border-color: #e2e8f0;
}
#ghr-arena-drawer .ahr-event.error {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}
#ghr-arena-drawer .ahr-event.final {
  background: #ffffff;
  border: 1px solid #d5e5ff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
}
#ghr-arena-drawer .ahr-event pre {
  background: #f1f5f9;
  color: #334155;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 7px 9px;
  font-size: 11px;
}
#ghr-arena-drawer .ahr-event code { color: #2563eb; }
#ghr-arena-drawer .ar-flag-box {
  background: #fff5f5;
  border-color: #fca5a5;
  color: #1f2433;
}
#ghr-arena-drawer .ar-flag-box .ahr-dark-input {
  background: #ffffff;
  border-color: #e2e8f0;
  color: #1f2433;
}

#ghr-arena-drawer[data-view="chat"] .ghr-ev-trace { display: none !important; }
#ghr-arena-drawer[data-view="chat"] .ghr-metrics-line { display: none !important; }
#ghr-arena-drawer[data-view="terminal"] .ghr-ev-chat-only { display: none !important; }
.ghr-worked-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ghr-worked-toggle {
  align-self: flex-start;
  background: transparent;
  border: none;
  padding: 2px 0;
  color: #64748b;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.ghr-worked-toggle:hover { color: #1d1d1f; }
.ghr-worked-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 0 4px 10px;
  border-left: 2px solid #e5e7eb;
  margin-left: 3px;
  font-size: 11.5px;
  color: #64748b;
}
.ghr-worked-list[hidden] { display: none; }
.ghr-chat-msg {
  color: #1f2433;
  font-size: 13.5px;
  line-height: 1.6;
  white-space: pre-wrap;
  padding: 2px 2px 4px;
}
.ghr-chat-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}
.ghr-action-subtle {
  background: transparent;
  border: none;
  padding: 3px 6px;
  border-radius: 6px;
  color: #64748b;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ghr-action-subtle:hover { background: #f3f5f9; color: #1d1d1f; }
#ghr-arena-drawer[data-view="terminal"] .ghr-chat-scroll {
  background: #0c1017;
  color: #e2e8f0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}
#ghr-arena-drawer[data-view="terminal"] .ghr-composer-wrap {
  background: #0c1017;
  border-top-color: #1e293b;
}
#ghr-arena-drawer[data-view="terminal"] .ghr-composer-box {
  background: #111827;
  border-color: #263244;
  box-shadow: none;
}
#ghr-arena-drawer[data-view="terminal"] .ghr-composer-ta {
  color: #f1f5f9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 12px;
}
#ghr-arena-drawer[data-view="terminal"] .ghr-composer-ta::placeholder { color: #64748b; }
#ghr-arena-drawer[data-view="terminal"] .ghr-chip-btn {
  background: #1e293b;
  border-color: #334155;
  color: #cbd5e1;
}
#ghr-arena-drawer[data-view="terminal"] .ghr-chip-btn.warn {
  background: #2b1d12;
  border-color: #9a3412;
  color: #fdba74;
}
.ghr-term-banner {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11.5px;
  line-height: 1.55;
  color: #94a3b8;
  background: #111827;
  border: 1px solid #1f2937;
  border-radius: 10px;
  padding: 10px 12px;
  white-space: pre-wrap;
}
.ghr-term-banner b { color: #93c5fd; }
.ghr-term-cmd {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 12px;
  color: #93c5fd;
  padding: 2px 0;
}
.ghr-term-cmd::before {
  content: "❯ ";
  color: #38bdf8;
  font-weight: 800;
}
.ghr-term-out {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11.5px;
  line-height: 1.5;
  color: #cbd5e1;
  background: #111827;
  border: 1px solid #1e293b;
  border-radius: 8px;
  padding: 8px 10px;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 280px;
  overflow-y: auto;
}
.ghr-term-out.err { color: #fca5a5; border-color: #7f1d1d; background: #1f1215; }
#ghr-arena-drawer[data-view="terminal"] .ghr-empty-title { color: #f8fafc; }
#ghr-arena-drawer[data-view="terminal"] .ghr-empty-sub { color: #94a3b8; }
#ghr-arena-drawer[data-view="terminal"] .ghr-user-bubble {
  align-self: stretch;
  max-width: 100%;
  background: #1e293b;
  color: #93c5fd;
  border: 1px solid #334155;
  border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 12px;
}
#ghr-arena-drawer[data-view="terminal"] .ahr-event {
  background: #111827;
  border-color: #1f2937;
  color: #e2e8f0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  font-size: 11.5px;
}
#ghr-arena-drawer[data-view="terminal"] .ahr-event pre {
  background: #090d16;
  color: #cbd5e1;
  border-color: #1e293b;
}
#ghr-arena-drawer[data-view="terminal"] .ahr-event code { color: #60a5fa; }
#ghr-arena-drawer[data-view="terminal"] .ahr-event.final {
  background: #131c31;
  border-color: #3b82f6;
  color: #f8fafc;
}
.ghr-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: #64748b;
  padding: 2px 4px;
}
.ghr-step-pill code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: #3b66c4;
  background: #eef4ff;
  padding: 1px 6px;
  border-radius: 5px;
}
#ghr-panel-reopen {
  position: fixed;
  left: 12px;
  bottom: 14px;
  z-index: 410;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid #d5deec;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  color: #1d1d1f;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
  font-size: 12.5px;
  font-weight: 700;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
#ghr-panel-reopen[hidden] { display: none; }
#ghr-panel-reopen:hover { border-color: #85B5FF; background: #ffffff; }

/* Live AI Cursor & Set-of-Marks Overlay */
#arena-ai-cursor {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 900;
  pointer-events: none;
  display: none;
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}
#arena-ai-cursor.active { display: flex; align-items: flex-start; gap: 3px; }
.arena-cursor-tag {
  background: #ef4444;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.45);
  white-space: nowrap;
}
.arena-click-ripple {
  position: fixed;
  width: 28px;
  height: 28px;
  margin-left: -14px;
  margin-top: -14px;
  border-radius: 50%;
  border: 2.5px solid #ef4444;
  background: rgba(239, 68, 68, 0.22);
  z-index: 899;
  pointer-events: none;
  animation: arenaRipple 0.6s ease-out forwards;
}
@keyframes arenaRipple {
  from { transform: scale(0.4); opacity: 1; }
  to { transform: scale(2.1); opacity: 0; }
}
#arena-som-layer {
  position: fixed;
  inset: 0;
  z-index: 890;
  pointer-events: none;
}
.arena-som-badge {
  position: fixed;
  background: #dc2626;
  color: #ffffff;
  border: 1.5px solid #ffffff;
  border-radius: 5px;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 800;
  line-height: 15px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.35);
}
`;

// ---------- Shared Arena State ----------
const sessionStore = {
  get(k, d = '') { try { return sessionStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* ignore */ } },
};

const arenaState = {
  topTab: 'home', // 'home' | 'leaderboard' | 'about'
  suiteId: 'overall_avg', // 'overall_avg' | 'mimic_iv_agent' | 'health_cua' | 'physicianbench' | 'all' | 'wf-*'
  metric: 'completion_pct', // 'pass_pct' | 'completion_pct'
  searchQuery: '',
  sidebarOpen: true,
  activePlatform: null, // null (Arena Home) | 'ghr' | 'ahr'
  serverInfo: { hasAhrMcp: true, hasGhrGui: true, ahrUrl: '/?platform=ahr', ghrUrl: '/?platform=ghr', toolCatalog: null },
  branch: view.branch !== 'main' ? view.branch : null,
  hydratedTasks: [...STARTER_TASKS],
  patients: [],
  provider: sessionStore.get('arena.provider', 'anthropic'),
  model: sessionStore.get('arena.model.v2', ''),
  customModel: sessionStore.get('arena.customModel', ''),
  panelView: 'chat', // 'chat' | 'terminal'
  settingsOpen: false,
  cmdHistory: [],
  cmdHistoryIdx: -1,
  baseUrl: sessionStore.get('arena.baseUrl', 'https://api.openai.com/v1'),
  apiKey: sessionStore.get('arena.apiKey', ''),
  ghrHarness: sessionStore.get('arena.ghrHarness', 'som-vision'),
  ahrHarness: sessionStore.get('arena.ahrHarness', 'mcp-combined-78'),
  maxSteps: Number(sessionStore.get('arena.maxSteps', '18')) || 18,
  selectedTaskId: STARTER_TASKS[0].id,
  customPrompt: STARTER_TASKS[0].prompt,
  running: false,
  abortCtrl: null,
  ahrPreviewApp: 'ehr',
  ahrShowPreview: true,
  selectedMcpTool: null,
  toolFilter: '',
  designerFilter: 'all',
  taskSearch: '',
  taskCondFilter: 'ALL',
};

let desktopHooks = null; // { authMode, reloadAuth, onEnterDesktop, showClassicLock }

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function activeModelList(providerId) {
  return (PROVIDERS.find((p) => p.id === providerId) || PROVIDERS[0]).models;
}

function resolvedModel() {
  return (arenaState.customModel || '').trim() || arenaState.model;
}

function resolvedModelMeta() {
  const list = activeModelList(arenaState.provider);
  return list.find((m) => m.id === resolvedModel()) || list[0];
}

function hydratePrompt(template, hydration) {
  if (!hydration) {
    return template
      .replace(/\{\{PATIENT_LABEL\}\}/g, 'the primary active inpatient in the EHR')
      .replace(/\{\{STUDY_LABEL\}\}/g, 'the first unread diagnostic study on the PACS worklist')
      .replace(/\{\{SLIDE_LABEL\}\}/g, 'the first whole-slide case in Digital Pathology');
  }
  return template
    .replace(/\{\{PATIENT_LABEL\}\}/g, hydration.PATIENT_LABEL)
    .replace(/\{\{STUDY_LABEL\}\}/g, hydration.STUDY_LABEL)
    .replace(/\{\{SLIDE_LABEL\}\}/g, hydration.SLIDE_LABEL);
}

async function ensureSandboxBranch(forceReset = false) {
  if (arenaState.branch && arenaState.branch !== 'main' && !forceReset) {
    view.set({ branch: arenaState.branch, asOf: null });
    return arenaState.branch;
  }
  const res = await fetch('/api/arena/sandbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ previousBranch: forceReset ? arenaState.branch : null }),
  });
  if (res.ok) {
    const data = await res.json();
    arenaState.branch = data.branch;
    view.set({ branch: data.branch, asOf: null });
    return data.branch;
  }
  return view.branch;
}

async function loadHydratedTasks() {
  try {
    const res = await fetch('/api/arena/tasks');
    if (!res.ok) return;
    const data = await res.json();
    arenaState.patients = data.patients || [];
    arenaState.hydratedTasks = STARTER_TASKS.map((t) => ({
      ...t,
      prompt: hydratePrompt(t.prompt, data.hydration),
    }));
    const cur = arenaState.hydratedTasks.find((t) => t.id === arenaState.selectedTaskId) || arenaState.hydratedTasks[0];
    if (cur && arenaState.customPrompt.includes('{{')) {
      arenaState.customPrompt = cur.prompt;
    }
  } catch { /* keep defaults */ }
}

// ---------- Chart & Table Builders for Arena Landing Page ----------
function buildLeaderboardCard({ title, icon, subtitle, rows, categoryId = 'OVERALL', metric = 'pass_pct', platformKey }) {
  const q = arenaState.searchQuery.trim().toLowerCase();
  const mapped = rows
    .map((r) => {
      const cat = r.categories?.[categoryId] || r.categories?.OVERALL || { pass_pct: r.pass_pct, comp_pct: r.completion_pct };
      const val = metric === 'completion_pct' ? cat.comp_pct : cat.pass_pct;
      return { ...r, displayScore: val };
    })
    .filter((r) => !q || r.name.toLowerCase().includes(q) || r.provider.toLowerCase().includes(q))
    .sort((a, b) => b.displayScore - a.displayScore || a.avg_sec - b.avg_sec);

  const yMin = 0;
  const yMax = 100;
  const ticks = [100, 67, 33, 0];

  const barsHtml = mapped.map((r) => {
    const pct = Math.max(3, Math.min(100, ((r.displayScore - yMin) / (yMax - yMin)) * 100));
    const ciHalfPct = ((r.ci_95 || 4) / (yMax - yMin)) * 100;
    const ciTop = Math.min(100, pct + ciHalfPct);
    const ciBot = Math.max(0, pct - ciHalfPct);
    const ciHeight = Math.max(4, ciTop - ciBot);
    return `
      <div class="ar-vbar-col" title="${esc(r.name)}: ${r.displayScore.toFixed(1)}% (±${r.ci_95}%)">
        <div class="ar-vbar-tip">${esc(r.name)} · ${r.displayScore.toFixed(1)}%</div>
        <div class="ar-vbar-fill" style="height:${pct.toFixed(1)}%"></div>
        <div class="ar-vbar-ci" style="bottom:${ciBot.toFixed(1)}%;height:${ciHeight.toFixed(1)}%"></div>
        <div class="ar-vbar-logo">${providerLogoSvg(r.provider, 16)}</div>
      </div>
    `;
  }).join('');

  return `
    <section class="ar-lb-card ${platformKey === 'ghr' ? 'ghr-card' : 'ahr-card'}" data-testid="leaderboard-${platformKey}-${categoryId.toLowerCase()}">
      <div class="ar-term-bar">
        <span style="display:inline-flex;align-items:center;gap:8px">
          <span class="ar-tdots"><span class="ar-tdot r"></span><span class="ar-tdot y"></span><span class="ar-tdot g"></span></span>
          <span>~/leaderboard/${platformKey === 'ahr' ? 'agent-health-record' : 'gui-health-record'}/${categoryId.toLowerCase()}</span>
        </span>
        <span class="ar-brand-sub" style="${platformKey === 'ghr' ? 'background:#ffffff;border-color:#d5deec;color:#1d1d1f' : ''}">${platformKey === 'ahr' ? 'Agent Health Record' : 'GUI Health Record'}</span>
      </div>
      <div class="ar-lb-body">
      <div class="ar-lb-head">
        <div>
          <h3 class="ar-lb-title"><span>${icon}</span> ${esc(title)}</h3>
          <p class="ar-lb-sub">${esc(subtitle)}</p>
        </div>
        <button type="button" class="ar-btn" data-launch-platform="${platformKey}">
          Launch ${platformKey.toUpperCase()} →
        </button>
      </div>
      <div class="ar-vchart">
        <div class="ar-vchart-grid">
          ${ticks.map((t) => `<div class="ar-vchart-line"><span>${t}%</span></div>`).join('')}
        </div>
        <div class="ar-vchart-bars">${barsHtml}</div>
      </div>
      <table class="ar-table">
        <thead>
          <tr>
            <th>TOP ${mapped.length}</th>
            <th>${metric === 'completion_pct' ? 'COMPLETION %' : 'SUCCESS %'}</th>
            <th>GRADED</th>
            <th>TIME/TASK</th>
          </tr>
        </thead>
        <tbody>
          ${mapped.map((r, idx) => {
            const rank = idx + 1;
            const rankCls = rank === 1 ? 'r1' : rank === 2 ? 'r2' : rank === 3 ? 'r3' : '';
            return `
              <tr>
                <td>
                  <div class="ar-model-cell">
                    <span class="ar-rank ${rankCls}">${rank}</span>
                    ${providerLogoSvg(r.provider, 16)}
                    <span class="ar-model-name">${esc(r.name)}</span>
                  </div>
                </td>
                <td class="ar-score-strong">${r.displayScore.toFixed(1)}%</td>
                <td style="color:#6e6e73;font-size:12px">n=${r.n}</td>
                <td>${fmtDuration(r.avg_sec)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      </div>
    </section>
  `;
}

function buildParetoSvg() {
  // Scatter plot: X = Avg Time (log scale 15s -> 800s), Y = Pass Rate % (20% -> 100%)
  const W = 780, H = 300, padL = 52, padR = 28, padT = 24, padB = 42;
  const minLog = Math.log10(15), maxLog = Math.log10(800);
  const xOf = (sec) => padL + ((Math.log10(Math.max(15, sec)) - minLog) / (maxLog - minLog)) * (W - padL - padR);
  const yOf = (pct) => padT + ((100 - Math.max(20, Math.min(100, pct))) / 80) * (H - padT - padB);

  const xTicks = [20, 40, 90, 180, 360, 720];
  const yTicks = [100, 80, 60, 40, 20];

  const lines = [];
  // Draw pairing arrows from GHR -> AHR for each model
  for (const a of LEADERBOARD_DATA.ahr) {
    const g = LEADERBOARD_DATA.ghr.find((x) => x.id === a.id);
    if (!g) continue;
    lines.push(`<line x1="${xOf(g.avg_sec).toFixed(1)}" y1="${yOf(g.pass_pct).toFixed(1)}" x2="${xOf(a.avg_sec).toFixed(1)}" y2="${yOf(a.pass_pct).toFixed(1)}" stroke="#cbd5e1" stroke-width="1.3" stroke-dasharray="4 3"/>`);
  }

  const ptsAhr = LEADERBOARD_DATA.ahr.map((m) => `
    <g transform="translate(${xOf(m.avg_sec).toFixed(1)},${yOf(m.pass_pct).toFixed(1)})">
      <circle r="6.5" fill="#2563eb" stroke="#ffffff" stroke-width="2"><title>AHR · ${esc(m.name)}: ${m.pass_pct}% in ${fmtDuration(m.avg_sec)}</title></circle>
      <text x="9" y="4" font-size="10.5" fill="#1e3a8a" font-weight="600">${esc(m.name.replace('Claude ', '').replace('Gemini 4 ', 'G4 ').replace('GPT-6.2 ', 'GPT '))}</text>
    </g>
  `).join('');

  const ptsGhr = LEADERBOARD_DATA.ghr.map((m) => `
    <g transform="translate(${xOf(m.avg_sec).toFixed(1)},${yOf(m.pass_pct).toFixed(1)})">
      <rect x="-5.5" y="-5.5" width="11" height="11" rx="2.5" fill="#71717a" stroke="#ffffff" stroke-width="1.8"><title>GHR · ${esc(m.name)}: ${m.pass_pct}% in ${fmtDuration(m.avg_sec)}</title></rect>
      <text x="8" y="4" font-size="10" fill="#52525b">${esc(m.name.replace('Claude ', '').replace('Gemini 4 ', 'G4 ').replace('GPT-6.2 ', 'GPT '))}</text>
    </g>
  `).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
      ${yTicks.map((y) => `<line x1="${padL}" y1="${yOf(y)}" x2="${W - padR}" y2="${yOf(y)}" stroke="#f1f5f9"/><text x="${padL - 8}" y="${yOf(y) + 4}" text-anchor="end" font-size="11" fill="#94a3b8">${y}%</text>`).join('')}
      ${xTicks.map((x) => `<line x1="${xOf(x)}" y1="${padT}" x2="${xOf(x)}" y2="${H - padB}" stroke="#f1f5f9"/><text x="${xOf(x)}" y="${H - 14}" text-anchor="middle" font-size="11" fill="#94a3b8">${fmtDuration(x)}</text>`).join('')}
      <text x="${(padL + W - padR) / 2}" y="${H - 1}" text-anchor="middle" font-size="11.5" fill="#64748b" font-weight="600">Average Wall-Clock Time per Clinical Task (log scale: left is faster)</text>
      ${lines.join('')}
      ${ptsGhr}
      ${ptsAhr}
    </svg>
  `;
}

// ---------- Render Arena Landing Page ----------
function renderArenaHome() {
  const root = document.getElementById('arena-home');
  if (!root) return;

  const suite = BENCHMARK_SUITES.find((s) => s.id === arenaState.suiteId) || BENCHMARK_SUITES[0];
  let mainBodyHtml = '';

  if (arenaState.topTab === 'home') {
    mainBodyHtml = `
      <div class="ar-open-stage">
        <div class="ar-open-term">
          <div class="ar-term-bar">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span class="ar-tdots"><span class="ar-tdot r"></span><span class="ar-tdot y"></span><span class="ar-tdot g"></span></span>
              <span class="ar-status-dot"></span>
              <span>~/healthcare-arena</span>
            </span>
          </div>
          <div class="ar-open-inner">
            <div style="display:inline-flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap">
              <svg width="52" height="52" viewBox="0 0 56 56" fill="none" aria-hidden="true" style="flex-shrink:0">
                <line x1="25" y1="6" x2="25" y2="13" stroke="#5b7cfa" stroke-width="2.6" stroke-linecap="round"/>
                <circle cx="25" cy="5.5" r="3" fill="#85B5FF"/>
                <rect x="9" y="13" width="32" height="23" rx="8.5" fill="#EEF4FF" stroke="#5b7cfa" stroke-width="2.4"/>
                <circle cx="19" cy="23.5" r="2.7" fill="#1d1d1f"/>
                <circle cx="31" cy="23.5" r="2.7" fill="#1d1d1f"/>
                <path d="M20 30c2 2.2 8 2.2 10 0" stroke="#5b7cfa" stroke-width="2.2" stroke-linecap="round"/>
                <rect x="5" y="20.5" width="4" height="8" rx="2" fill="#85B5FF"/>
                <rect x="41" y="20.5" width="4" height="8" rx="2" fill="#85B5FF"/>
                <path d="M16 36v5c0 4.5 4 8 9 8s9-3.5 9-8v-5" stroke="#5b7cfa" stroke-width="2.3" stroke-linecap="round"/>
                <path d="M34 42c5.5 0 10-2.5 10-7.5 0-2.8-1.8-4.5-4-4.5" stroke="#5b7cfa" stroke-width="2.2" stroke-linecap="round"/>
                <circle cx="44" cy="34.5" r="4" fill="#ffffff" stroke="#5b7cfa" stroke-width="2.2"/>
                <circle cx="44" cy="34.5" r="1.4" fill="#85B5FF"/>
              </svg>
              <h1 class="ar-open-title"><span class="ar-hero-prompt">&gt;</span>Healthcare Arena<span class="ar-cursor"></span></h1>
            </div>
            <p class="ar-open-sub">select a live clinical platform to begin</p>
            <div class="ar-pill-row">
              <button type="button" class="ar-mode-pill gui" data-launch-platform="ghr" data-testid="launch-ghr-btn">
                GUI Health Record
              </button>
              <button type="button" class="ar-mode-pill ahr" data-launch-platform="ahr" data-testid="launch-ahr-btn">
                <span class="caret">&gt;</span> Agent Health Record
              </button>
            </div>
            <div class="ar-stack-wrap">
              <div class="ar-stack-label">benchmark end-to-end across the full healthcare landscape</div>
              <div class="ar-stack-chips">
                <span class="ar-stack-chip">EHR</span>
                <span class="ar-stack-chip">Radiology PACS</span>
                <span class="ar-stack-chip">Digital Pathology (WSI)</span>
                <span class="ar-stack-chip">Pharmacy</span>
                <span class="ar-stack-chip">Lab (LIS)</span>
                <span class="ar-stack-chip">12-Lead ECG</span>
                <span class="ar-stack-chip">Bed Management</span>
                <span class="ar-stack-chip">Remote Monitoring</span>
                <span class="ar-stack-chip">Coding &amp; Billing</span>
                <span class="ar-stack-chip">Insurance &amp; Payer</span>
                <span class="ar-stack-chip">Patient Portal</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (arenaState.topTab === 'leaderboard') {
    const ALL_SELECTABLE_SUITES = [OVERALL_AVERAGE_SUITE, ...BENCHMARK_SUITES, ...TASK_WORKFLOW_SUITES];
    const useComp = arenaState.metric === 'completion_pct';
    const metricTitle = useComp ? 'Completion Score (%)' : 'Task Success Rate (%)';
    const isAllView = arenaState.suiteId === 'all';
    const activeSuite = isAllView
      ? OVERALL_AVERAGE_SUITE
      : (ALL_SELECTABLE_SUITES.find((s) => s.id === arenaState.suiteId) || OVERALL_AVERAGE_SUITE);
    const panelPrefixes = ['A.', 'B.', 'C.'];

    const sortRows = (rows) => [...rows].sort((a, b) => {
      const sa = (useComp ? a.ahrComp : a.ahrPass) ?? -1;
      const sb = (useComp ? b.ahrComp : b.ahrPass) ?? -1;
      if (sb !== sa) return sb - sa;
      return (a.ahrSec ?? 9999) - (b.ahrSec ?? 9999);
    });

    const renderBarRows = (s) => {
      const sorted = sortRows(s.rows);
      return sorted.map((m) => {
        const gVal = useComp ? m.ghrComp : m.ghrPass;
        const aVal = useComp ? m.ahrComp : m.ahrPass;
        const gPct = gVal != null ? Math.round(gVal) : null;
        const aPct = aVal != null ? Math.round(aVal) : null;
        const gStr = gPct != null ? `${gPct}%` : 'n/a';
        const aStr = aPct != null ? `${aPct}%` : 'n/a';
        return `
          <div class="ar-p3-row">
            <div class="ar-p3-mname">
              <span class="ar-p3-mleft">${providerLogoSvg(m.provider, 14)}<span>${esc(m.name)}</span></span>
              <span class="ar-p3-nums"><span style="color:#FF0A23">${gStr}</span> &rarr; <span style="color:#5baaf7">${aStr}</span></span>
            </div>
            <div class="ar-p3-bars">
              <div class="ar-p3-track"><div class="ar-p3-fill-ghr" style="width:${gPct ?? 0}%"></div></div>
              <div class="ar-p3-track"><div class="ar-p3-fill-ahr" style="width:${aPct ?? 0}%"></div></div>
            </div>
          </div>
        `;
      }).join('');
    };

    const panelsHtml = isAllView
      ? BENCHMARK_SUITES.map((s, sIdx) => {
          const countNum = s.id === 'physicianbench' ? '100' : '150';
          return `
            <div class="ar-p3-box">
              <div class="ar-p3-title">${panelPrefixes[sIdx] || ''} ${esc(s.label)} (${countNum})</div>
              ${renderBarRows(s)}
            </div>
          `;
        }).join('')
      : `
        <div class="ar-p3-box" style="padding:18px 20px">
          <div class="ar-p3-title" style="font-size:14.5px;margin-bottom:6px">${esc(activeSuite.label)} (${esc(activeSuite.badge || `${activeSuite.taskCount || 150} tasks`)})</div>
          <div class="ar-p3-single-rows">${renderBarRows(activeSuite)}</div>
        </div>
      `;

    const summaryTableRows = sortRows(activeSuite.rows)
      .map((m, idx) => {
        const gVal = useComp ? m.ghrComp : m.ghrPass;
        const aVal = useComp ? m.ahrComp : m.ahrPass;
        const hasG = m.ghrN > 0 && gVal != null;
        const diff = hasG && aVal != null ? `${aVal - gVal >= 0 ? '+' : ''}${(aVal - gVal).toFixed(1)} pp` : '-';
        const spd = hasG && m.ghrSec && m.ahrSec ? `${(m.ghrSec / m.ahrSec).toFixed(1)}×` : '-';
        return `
          <tr>
            <td><span class="ar-rank ${idx < 3 ? `r${idx + 1}` : ''}">${idx + 1}</span></td>
            <td style="text-align:left"><div class="ar-model-cell">${providerLogoSvg(m.provider, 15)} <span class="ar-model-name">${esc(m.name)}</span></div></td>
            <td>${hasG ? `${gVal.toFixed(1)}%` : '-'}</td>
            <td class="ar-score-strong" style="color:#2563eb">${aVal != null ? `${aVal.toFixed(1)}%` : '-'}</td>
            <td style="color:#15803d;font-weight:700">${diff}</td>
            <td>${hasG ? fmtDuration(m.ghrSec) : '-'}</td>
            <td>${m.ahrSec ? fmtDuration(m.ahrSec) : '-'}</td>
            <td style="color:#2563eb;font-weight:700">${spd}</td>
          </tr>
        `;
      }).join('');

    mainBodyHtml = `
      <div class="ar-section-bar" style="margin-bottom:14px">
        <div>
          <h2 class="ar-section-title">Leaderboard</h2>
          <div style="font-size:13px;color:#6e6e73">${isAllView ? 'Paired model performance across both EHR and Medical Imaging / Radiology benchmarks' : esc(activeSuite.desc || '')}</div>
        </div>
        <div class="ar-lb-controls">
          <label class="ar-bench-select-wrap">
            <span class="ar-bench-select-label">View</span>
            <select id="ar-bench-select" class="ar-bench-select" aria-label="Select benchmark or clinical task">
              <optgroup label="Overall &amp; By Benchmark">
                <option value="overall_avg" ${arenaState.suiteId === 'overall_avg' ? 'selected' : ''}>Overall Average (All 3 Benchmarks · 400 tasks)</option>
                ${BENCHMARK_SUITES.map((s) => {
                  const labelExtra = s.id === 'mimic_iv_agent' ? 'EHR + Radiology · 150 tasks' : (s.id === 'physicianbench' ? '100 tasks' : '150 tasks');
                  return `<option value="${s.id}" ${arenaState.suiteId === s.id ? 'selected' : ''}>${esc(s.label)} (${labelExtra})</option>`;
                }).join('')}
                <option value="all" ${isAllView ? 'selected' : ''}>Compare All 3 Benchmarks (Side-by-Side)</option>
              </optgroup>
              <optgroup label="By Clinical Task (EHR + Medical Imaging)">
                ${TASK_WORKFLOW_SUITES.map((s) => `<option value="${s.id}" ${arenaState.suiteId === s.id ? 'selected' : ''}>${esc(s.label)} (${s.taskCount} tasks)</option>`).join('')}
              </optgroup>
            </select>
          </label>
          <div class="ar-metric-toggle" role="tablist">
            <button type="button" class="${arenaState.metric === 'pass_pct' ? 'active' : ''}" data-metric="pass_pct">Success %</button>
            <button type="button" class="${arenaState.metric === 'completion_pct' ? 'active' : ''}" data-metric="completion_pct">Completion %</button>
          </div>
        </div>
      </div>

      <div class="ar-p3-card">
        <div class="ar-p3-top">
          <div style="font-weight:800;font-size:15.5px;color:#1d1d1f">${esc(metricTitle)}</div>
          <div class="ar-p3-legend">
            <span><i class="ar-p3-dot" style="background:#FF0A23"></i>GUI Health Record</span>
            <span><i class="ar-p3-dot" style="background:#84C6FA"></i>Agent Health Record</span>
          </div>
        </div>
        <div class="ar-p3-grid ${isAllView ? '' : 'single'}">${panelsHtml}</div>
      </div>

      <div class="ar-lb-card" style="margin-bottom:22px">
        <div class="ar-term-bar" style="flex-wrap:wrap">
          <span style="display:inline-flex;align-items:center;gap:8px">
            <span class="ar-tdots"><span class="ar-tdot r"></span><span class="ar-tdot y"></span><span class="ar-tdot g"></span></span>
            <span>~/leaderboard/${esc(activeSuite.id)}</span>
          </span>
          <span style="font-size:11.5px;color:#475467;font-weight:600">${esc(activeSuite.label)} &middot; ${esc(metricTitle)}</span>
        </div>
        <div class="ar-lb-body" style="overflow-x:auto;padding:12px 18px 16px">
          <table class="ar-table">
            <thead>
              <tr>
                <th style="text-align:left">RANK</th>
                <th style="text-align:left">MODEL</th>
                <th>GHR SCORE</th>
                <th>AHR SCORE</th>
                <th>GAIN</th>
                <th>GHR TIME</th>
                <th>AHR TIME</th>
                <th>SPEEDUP</th>
              </tr>
            </thead>
            <tbody>${summaryTableRows}</tbody>
          </table>
        </div>
      </div>

      <div class="ar-info-cards">
        <a class="ar-info-card" href="https://sonalisharma-3.github.io/agenthealthrecord/agent-ehr.html" target="_blank" rel="noopener">
          <h4>Agent Health Record</h4>
          <p>Platform architecture, clinical interfaces, and evaluation details.</p>
          <span class="ar-info-link">View on project site ↗</span>
        </a>
        <a class="ar-info-card" href="https://sonalisharma-3.github.io/agenthealthrecord/gui.html" target="_blank" rel="noopener">
          <h4>GUI Health Record</h4>
          <p>13 standards-compliant hospital GUI apps built on FHIR, HL7, DICOM, and IHE.</p>
          <span class="ar-info-link">View on project site ↗</span>
        </a>
        <a class="ar-info-card" href="https://sonalisharma-3.github.io/agenthealthrecord/tasks.html" target="_blank" rel="noopener">
          <h4>150 Clinical Evaluation Tasks</h4>
          <p>Browse all 150 held-out clinical tasks spanning retrieval, reasoning, and multi-step workflows.</p>
          <span class="ar-info-link">Browse all 150 tasks ↗</span>
        </a>
        <a class="ar-info-card" href="https://sonalisharma-3.github.io/agenthealthrecord/index.html#overview" target="_blank" rel="noopener">
          <h4>Study Overview &amp; Demos</h4>
          <p>Full methodology, side-by-side demos, latency, and cost analyses.</p>
          <span class="ar-info-link">Read full overview ↗</span>
        </a>
      </div>
    `;
  } else {
    // About view: measured academic framing: multimodal, multidirectional, multi-party clinical evaluation & post-deployment surveillance
    mainBodyHtml = `
      <div class="ar-lb-card" style="max-width:860px;margin:12px auto 0">
        <div class="ar-term-bar">
          <span style="display:inline-flex;align-items:center;gap:8px">
            <span class="ar-tdots"><span class="ar-tdot r"></span><span class="ar-tdot y"></span><span class="ar-tdot g"></span></span>
            <span>~/healthcare-arena/about</span>
          </span>
        </div>
        <div class="ar-lb-body">
          <h2 class="ar-hero-title" style="font-size:24px;margin-bottom:14px"><span class="ar-hero-prompt">&gt;</span>About Healthcare Arena</h2>
          <p style="color:#334155;font-size:14.5px;line-height:1.72;margin:0 0 14px">
            The healthcare landscape is inherently multimodal (spanning longitudinal structured EHR data, diagnostic radiology, whole-slide digital pathology, physiological waveforms, and narrative documentation), multidirectional (requiring iterative retrieval, reasoning, order entry, and read-back verification across stateful records), and multi-party (coordinating across physicians, nurses, pharmacists, laboratory technologists, coders, payers, and patients). Although new medical AI benchmarks appear frequently, static, single-turn evaluations overlook these interdependent clinical realities and offer limited standardization or accountability under real-world operating conditions.
          </p>
          <p style="color:#334155;font-size:14.5px;line-height:1.72;margin:0 0 14px">
            Healthcare Arena addresses this gap by exposing two open, stateful hospital platforms (GUI Health Record and Agent Health Record) over identical synthetic patient cohorts and clinical imaging. By allowing clinicians, researchers, and health systems to supply their own API keys, configure models and agent harnesses, and test benchmark or custom workflows directly inside isolated sandboxes, the platform aims to democratize clinical AI evaluation and make empirical performance inspectable rather than opaque.
          </p>
          <p style="color:#334155;font-size:14.5px;line-height:1.72;margin:0 0 18px">
            Because clinical failure modes often emerge only during interactive use, every run includes a built-in safety flagging mechanism enabling users to report outputs or tasks that are inaccurate, unsafe, or potentially harmful. Systematically capturing these identified failure cases can support real-time post-deployment surveillance and monitoring.
          </p>
          <div style="font-family:ui-monospace,Menlo,monospace;font-size:11px;font-weight:700;color:#475467;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px">Hospital Systems You Can Benchmark Live</div>
          <div class="ar-domain-grid">
            <div class="ar-domain-item"><b>EHR</b><span>Longitudinal charts, problems, meds, labs, vitals, orders &amp; notes</span></div>
            <div class="ar-domain-item"><b>Radiology PACS</b><span>2D/3D DICOM viewing, MPR, measurements &amp; reporting</span></div>
            <div class="ar-domain-item"><b>Digital Pathology (WSI)</b><span>Gigapixel whole-slide tile review, ROI quantification &amp; sign-out</span></div>
            <div class="ar-domain-item"><b>Pharmacy &amp; MAR</b><span>Order verification, allergy/renal checks &amp; dispensing</span></div>
            <div class="ar-domain-item"><b>Laboratory (LIS)</b><span>Specimen accessioning, delta checks &amp; critical-value triage</span></div>
            <div class="ar-domain-item"><b>12-Lead ECG</b><span>Waveform inspection, intervals &amp; rhythm interpretation</span></div>
            <div class="ar-domain-item"><b>Bed Management</b><span>Unit census, admissions, transfers, discharges &amp; isolation</span></div>
            <div class="ar-domain-item"><b>Remote Monitoring</b><span>Central Station RPM devices, readings &amp; escalation alerts</span></div>
            <div class="ar-domain-item"><b>Coding &amp; Billing</b><span>ICD-10-CM / CPT workbenches, CMS-HCC &amp; claims auditing</span></div>
            <div class="ar-domain-item"><b>Insurance &amp; Payer</b><span>Eligibility, prior authorization review, utilization &amp; appeals</span></div>
            <div class="ar-domain-item"><b>Patient Portal</b><span>Released results, messaging, refill requests &amp; scheduling</span></div>
          </div>
          <div class="ar-pill-row">
            <button type="button" class="ar-mode-pill gui" data-launch-platform="ghr">GUI Health Record</button>
            <button type="button" class="ar-mode-pill ahr" data-launch-platform="ahr"><span class="caret">&gt;</span> Agent Health Record</button>
          </div>
        </div>
      </div>
    `;
  }

  root.innerHTML = `
    <div class="ar-body">
      <aside class="ar-sidebar ${arenaState.sidebarOpen ? '' : 'collapsed'}" style="width:228px;display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div class="ar-brand" id="ar-logo-home" title="Back to Home" style="padding:8px 10px 16px;border-bottom:1px dashed #d8e0ee;margin-bottom:12px;width:100%">
            <span class="ar-tdots"><span class="ar-tdot r"></span><span class="ar-tdot y"></span><span class="ar-tdot g"></span></span>
            <span class="ar-term-path" style="font-size:11.5px">~/arena</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px">
            <button type="button" class="ar-nav-item ${arenaState.topTab === 'about' ? 'active' : ''}" data-top-tab="about"><span>About</span></button>
            <button type="button" class="ar-nav-item ${arenaState.topTab === 'leaderboard' ? 'active' : ''}" data-top-tab="leaderboard"><span>Leaderboard</span></button>
          </div>
        </div>
        <div class="ar-oss-box">
          <b>Open Source on GitHub</b>
          <span>Both platforms are open source: clone the repositories to run, customize, or self-host your own clinical evaluations.</span>
          <a class="ar-oss-link" href="https://github.com/sonalisharma-3/GUI-Health-Record" target="_blank" rel="noopener"><span>GUI Health Record</span><span>↗</span></a>
          <a class="ar-oss-link" href="https://github.com/sonalisharma-3/Agent-Health-Record" target="_blank" rel="noopener"><span>Agent Health Record</span><span>↗</span></a>
        </div>
      </aside>
      <main class="ar-main">
        <div class="ar-container">${mainBodyHtml}</div>
      </main>
    </div>
  `;

  // Wire events
  root.querySelector('#ar-logo-home')?.addEventListener('click', () => {
    arenaState.topTab = 'home';
    renderArenaHome();
  });
  for (const btn of root.querySelectorAll('[data-top-tab]')) {
    btn.addEventListener('click', () => {
      arenaState.topTab = btn.dataset.topTab;
      renderArenaHome();
    });
  }
  root.querySelector('#ar-bench-select')?.addEventListener('change', (e) => {
    arenaState.topTab = 'leaderboard';
    arenaState.suiteId = e.target.value;
    const found = [OVERALL_AVERAGE_SUITE, ...BENCHMARK_SUITES, ...TASK_WORKFLOW_SUITES].find((s) => s.id === arenaState.suiteId);
    if (found) arenaState.metric = found.defaultMetric;
    renderArenaHome();
  });
  for (const btn of root.querySelectorAll('[data-suite]')) {
    btn.addEventListener('click', () => {
      arenaState.topTab = 'leaderboard';
      arenaState.suiteId = btn.dataset.suite;
      const found = BENCHMARK_SUITES.find((s) => s.id === arenaState.suiteId);
      if (found) arenaState.metric = found.defaultMetric;
      renderArenaHome();
    });
  }
  for (const btn of root.querySelectorAll('[data-metric]')) {
    btn.addEventListener('click', () => {
      arenaState.metric = btn.dataset.metric;
      renderArenaHome();
    });
  }
  for (const btn of root.querySelectorAll('[data-launch-platform]')) {
    btn.addEventListener('click', () => enterPlatform(btn.dataset.launchPlatform));
  }
  const searchEl = root.querySelector('#ar-model-search');
  searchEl?.addEventListener('input', () => {
    arenaState.searchQuery = searchEl.value;
    const pos = searchEl.selectionStart;
    renderArenaHome();
    const next = root.querySelector('#ar-model-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
}

// ---------- Auth Check & Platform Entry ----------
async function ensureSignedInForArena(_targetPlatform) {
  const mode = await desktopHooks.reloadAuth();
  if (mode.email) {
    if (mode.signedIn) return true;
    // Go straight to the live desktop/platform without a launch popup, signed in as Physician by default
    const res = await fetch('/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'physician' }),
    }).then((x) => x.json()).catch(() => null);
    if (res?.me) {
      await desktopHooks.reloadAuth();
      desktopHooks.onAuthenticated(res.me);
      return true;
    }
    return false;
  }
  // Local / Demo mode without hosted email cookie
  if (mode.demo) {
    const r = await fetch('/auth/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'physician' }),
    }).then((x) => x.json()).catch(() => null);
    if (r?.me) desktopHooks.onAuthenticated(r.me);
    return true;
  }
  return true;
}

function showArenaSignInModal(authMode, targetPlatform, resolve) {
  const modal = document.getElementById('arena-auth-modal');
  const roles = authMode.roles?.length ? authMode.roles : [
    { id: 'physician', label: 'Physician' },
    { id: 'nurse', label: 'Nurse' },
    { id: 'pharmacist', label: 'Pharmacist' },
    { id: 'labtech', label: 'Lab Technologist' },
    { id: 'coder', label: 'Coder' },
  ];
  const platTitle = targetPlatform === 'ahr' ? 'Agent Health Record' : 'GUI Health Record';
  modal.hidden = false;
  modal.innerHTML = `
    <div class="ar-modal-card">
      <h3>Launch ${esc(platTitle)}</h3>
      <p>Enter your email and clinical role to fork an isolated copy-on-write sandbox branch over the synthetic hospital dataset.</p>
      <form id="ar-modal-signin-form">
        <div class="ar-field">
          <label for="ar-signin-email">Email address</label>
          <input id="ar-signin-email" type="email" required placeholder="clinician@stanford.edu" autocomplete="email">
        </div>
        <div class="ar-field">
          <label for="ar-signin-role">Clinical Role</label>
          <select id="ar-signin-role">
            ${roles.map((r) => `<option value="${esc(r.id)}" ${r.id === 'physician' ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
          </select>
        </div>
        <div id="ar-signin-err" style="color:#dc2626;font-size:12.5px;margin-bottom:10px"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="ar-btn" id="ar-signin-cancel">Cancel</button>
          <button type="submit" class="ar-btn blue" id="ar-signin-submit">Enter Live Arena Sandbox →</button>
        </div>
      </form>
    </div>
  `;
  modal.querySelector('#ar-signin-cancel').addEventListener('click', () => {
    modal.hidden = true;
    resolve(false);
  });
  modal.querySelector('#ar-modal-signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = modal.querySelector('#ar-signin-email').value.trim().toLowerCase();
    const role = modal.querySelector('#ar-signin-role').value;
    const errEl = modal.querySelector('#ar-signin-err');
    const btn = modal.querySelector('#ar-signin-submit');
    btn.disabled = true;
    btn.textContent = 'Launching sandbox...';
    errEl.textContent = '';
    try {
      const res = await fetch('/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sign-in failed');
      await desktopHooks.reloadAuth();
      desktopHooks.onAuthenticated(data.me);
      modal.hidden = true;
      resolve(true);
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
      btn.textContent = 'Enter Live Arena Sandbox →';
    }
  });
  modal.querySelector('#ar-signin-email')?.focus();
}

export async function enterPlatform(platformKey) {
  // If this host doesn't mount /agent-native/mcp (e.g. standalone gui-health-record.web.app) and user picked AHR, redirect cleanly
  if (platformKey === 'ahr' && !arenaState.serverInfo.hasAhrMcp && arenaState.serverInfo.ahrUrl.startsWith('http')) {
    window.location.href = arenaState.serverInfo.ahrUrl;
    return;
  }

  const ok = await ensureSignedInForArena(platformKey);
  if (!ok) return;

  await ensureSandboxBranch(false);
  await loadHydratedTasks();
  // Do not prepopulate any task in the chat composer
  arenaState.customPrompt = '';

  arenaState.activePlatform = platformKey;
  const url = new URL(window.location.href);
  url.searchParams.set('platform', platformKey);
  if (arenaState.branch) url.searchParams.set('branch', arenaState.branch);
  history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);

  document.getElementById('arena-home').hidden = true;
  document.getElementById('ahr-workspace').hidden = true;
  desktopHooks.showDesktop();
  ensureGhrMenubarControls();
  const dr = document.getElementById('ghr-arena-drawer');
  dr.hidden = false;
  const reopen = document.getElementById('ghr-panel-reopen');
  if (reopen) reopen.hidden = true;
  document.body.classList.add('ghr-drawer-open');
  renderGhrDrawer();
}

export function returnToArenaHome() {
  if (arenaState.running) arenaState.abortCtrl?.abort();
  clearGhrOverlays();
  document.body.classList.remove('ghr-drawer-open');
  arenaState.activePlatform = null;
  const url = new URL(window.location.href);
  url.searchParams.delete('platform');
  history.replaceState(null, '', url.searchParams.toString() ? `${url.pathname}?${url.searchParams.toString()}` : url.pathname);
  document.getElementById('ahr-workspace').hidden = true;
  document.getElementById('ghr-arena-drawer').hidden = true;
  const reopen = document.getElementById('ghr-panel-reopen');
  if (reopen) reopen.hidden = true;
  document.getElementById('arena-home').hidden = false;
  renderArenaHome();
}

// ---------- Persist BYOK Form Settings in Tab Session ----------
function bindProviderControls(container, platformKey, onRerender) {
  const provSel = container.querySelector('[data-cfg="provider"]');
  const modSel = container.querySelector('[data-cfg="model"]');
  const custMod = container.querySelector('[data-cfg="customModel"]');
  const keyIn = container.querySelector('[data-cfg="apiKey"]');
  const baseIn = container.querySelector('[data-cfg="baseUrl"]');
  const harSel = container.querySelector('[data-cfg="harness"]');
  const stepsIn = container.querySelector('[data-cfg="maxSteps"]');
  const taskSel = container.querySelector('[data-cfg="task"]');
  const promptIn = container.querySelector('[data-cfg="prompt"]');

  provSel?.addEventListener('change', () => {
    arenaState.provider = provSel.value;
    sessionStore.set('arena.provider', arenaState.provider);
    arenaState.model = '';
    sessionStore.set('arena.model.v2', '');
    onRerender();
  });
  modSel?.addEventListener('change', () => {
    arenaState.model = modSel.value;
    sessionStore.set('arena.model.v2', arenaState.model);
  });
  custMod?.addEventListener('input', () => {
    arenaState.customModel = custMod.value;
    sessionStore.set('arena.customModel', arenaState.customModel);
  });
  keyIn?.addEventListener('input', () => {
    arenaState.apiKey = keyIn.value;
    sessionStore.set('arena.apiKey', arenaState.apiKey);
  });
  baseIn?.addEventListener('input', () => {
    arenaState.baseUrl = baseIn.value;
    sessionStore.set('arena.baseUrl', arenaState.baseUrl);
  });
  harSel?.addEventListener('change', () => {
    if (platformKey === 'ahr') {
      arenaState.ahrHarness = harSel.value;
      sessionStore.set('arena.ahrHarness', harSel.value);
    } else {
      arenaState.ghrHarness = harSel.value;
      sessionStore.set('arena.ghrHarness', harSel.value);
    }
  });
  stepsIn?.addEventListener('change', () => {
    arenaState.maxSteps = Math.max(3, Math.min(50, Number(stepsIn.value) || 18));
    sessionStore.set('arena.maxSteps', String(arenaState.maxSteps));
  });
  taskSel?.addEventListener('change', () => {
    arenaState.selectedTaskId = taskSel.value;
    if (taskSel.value === '__custom__') {
      arenaState.customPrompt = '';
      if (promptIn) { promptIn.value = ''; promptIn.focus(); }
    } else {
      const t = arenaState.hydratedTasks.find((x) => x.id === taskSel.value);
      if (t) {
        arenaState.customPrompt = t.prompt;
        if (promptIn) promptIn.value = t.prompt;
      }
    }
  });
  promptIn?.addEventListener('input', () => {
    arenaState.customPrompt = promptIn.value;
  });
}

// ---------- Post-Deployment Safety Flag Helper ----------
function bindInlineFlagForm(container, outputExcerpt) {
  const flagBtn = container.querySelector('[data-open-flag]');
  const flagForm = container.querySelector('[data-flag-form]');
  if (!flagForm) return;
  flagBtn?.addEventListener('click', () => { flagForm.hidden = !flagForm.hidden; });
  container.querySelector('[data-flag-cancel]')?.addEventListener('click', () => { flagForm.hidden = true; });
  container.querySelector('[data-flag-submit]')?.addEventListener('click', async () => {
    const submitBtn = container.querySelector('[data-flag-submit]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    try {
      const res = await fetch('/api/arena/flag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: arenaState.activePlatform || 'arena',
          model: resolvedModel(),
          harness: arenaState.activePlatform === 'ahr' ? arenaState.ahrHarness : arenaState.ghrHarness,
          taskId: arenaState.selectedTaskId || 'custom',
          category: container.querySelector('[data-flag-cat]').value,
          severity: container.querySelector('[data-flag-sev]').value,
          notes: container.querySelector('[data-flag-notes]').value,
          outputExcerpt: outputExcerpt || arenaState.lastOutputText || arenaState.customPrompt || '',
        }),
      });
      if (!res.ok) throw new Error('Could not submit report');
      flagForm.innerHTML = '<div style="font-size:11.5px;color:#15803d;font-weight:700">✓ Reported to post-deployment clinical safety surveillance.</div>';
      if (flagBtn) {
        flagBtn.textContent = '✓ Reported';
        flagBtn.disabled = true;
      }
    } catch {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Retry Submit';
    }
  });
}

function humanizeToolAction(name, args) {
  if (name === 'open_desktop_app') return `Opened ${String(args?.app || 'clinical app').toUpperCase()}`;
  if (name === 'inspect_gui_screen') return 'Reviewed active clinical screen';
  if (name === 'click_gui_element') return 'Clicked interface control';
  if (name === 'type_gui_text') return 'Entered text in clinical field';
  if (name === 'complete_clinical_task') return 'Prepared final answer';
  return String(name || 'step').replace(/_/g, ' ');
}

function cleanChatProse(text) {
  return String(text || '').replace(/\n*```json[\s\S]*?```\s*/gi, '').trim() || String(text || '').trim();
}

function ensureWorkedAccordion(streamEl) {
  let box = streamEl.querySelector('.ghr-worked-box[data-active-run="1"]');
  if (!box) {
    box = document.createElement('div');
    box.className = 'ghr-worked-box ghr-ev-chat-only';
    box.dataset.activeRun = '1';
    box.innerHTML = `
      <button type="button" class="ghr-worked-toggle" data-worked-toggle="1">
        <span data-worked-label="1">Working...</span> <span data-worked-caret="1">▸</span>
      </button>
      <div class="ghr-worked-list" data-worked-list="1" hidden></div>
    `;
    const btn = box.querySelector('[data-worked-toggle]');
    const list = box.querySelector('[data-worked-list]');
    const caret = box.querySelector('[data-worked-caret]');
    btn.addEventListener('click', () => {
      list.hidden = !list.hidden;
      caret.textContent = list.hidden ? '▸' : '▾';
    });
    streamEl.appendChild(box);
  }
  return box;
}

// ---------- Render Stream Events into Container ----------
function appendStreamEvent(streamEl, metricsEl, ev, onWriteDetected) {
  if (ev.type === 'metrics' && metricsEl) {
    metricsEl.innerHTML = `
      <span>Turn: <b>${ev.turn}</b></span>
      <span>Calls: <b>${ev.toolCalls}</b></span>
      <span>Tokens: <b>${(ev.inputTokens + ev.outputTokens).toLocaleString()}</b></span>
      <span>Est. $/Task: <b>$${ev.costUsd.toFixed(4)}</b></span>
      <span>Time: <b>${ev.elapsedSec.toFixed(1)}s</b></span>
    `;
    return;
  }
  if (!streamEl) return;
  const card = document.createElement('div');
  if (ev.type === 'status') {
    card.className = 'ahr-event ghr-ev-trace';
    card.innerHTML = `<div style="color:#60a5fa;font-size:12px">⚡ ${esc(ev.text)}</div>`;
  } else if (ev.type === 'assistant_text') {
    // Only show intermediate reasoning in Terminal view so Chat view stays crisp like a real chatbot
    card.className = 'ahr-event ghr-ev-trace';
    card.innerHTML = `<div style="font-size:11px;color:#64748b;font-weight:600;margin-bottom:4px">Step ${ev.turn} · Reasoning</div><div style="white-space:pre-wrap;line-height:1.5">${esc(ev.text)}</div>`;
  } else if (ev.type === 'tool_call') {
    const workedBox = ensureWorkedAccordion(streamEl);
    const list = workedBox.querySelector('[data-worked-list]');
    const stepLine = document.createElement('div');
    stepLine.textContent = humanizeToolAction(ev.name, ev.args);
    list.appendChild(stepLine);

    card.className = 'ahr-event call ghr-ev-trace';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <code style="color:#60a5fa;font-weight:700">${esc(ev.name)}</code>
        <span style="font-size:10.5px;color:#94a3b8">${esc(ev.designer || '')}</span>
      </div>
      <pre>${esc(JSON.stringify(ev.args || {}, null, 2))}</pre>
    `;
  } else if (ev.type === 'tool_result') {
    card.className = `ahr-event ${ev.isError ? 'error' : 'result ghr-ev-trace'}`;
    const imgsHtml = (ev.images || []).map((img) => `
      <div>
        <div style="font-size:11px;color:#94a3b8;margin-top:6px">🖼️ ${esc(img.label || 'Diagnostic Medical Render')}</div>
        <img class="ahr-render-img" src="data:${esc(img.mediaType || 'image/png')};base64,${img.base64}" alt="Clinical render">
      </div>
    `).join('');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:11.5px;font-weight:600;color:${ev.isError ? '#fca5a5' : '#6ee7b7'}">${ev.isError ? '✕ Error' : '✓ Output'} · <code>${esc(ev.name)}</code></span>
        <span style="font-size:11px;color:#94a3b8">${ev.latencyMs || 0} ms</span>
      </div>
      ${imgsHtml}
      <pre>${esc(String(ev.text || '').slice(0, 3500))}</pre>
    `;
    if (/write|create|order|save|note|task|verify|sign|submit|draft|auth/i.test(ev.name)) {
      onWriteDetected?.();
    }
  } else if (ev.type === 'complete') {
    arenaState.lastOutputText = ev.finalText || '';
    const activeWorked = streamEl.querySelector('.ghr-worked-box[data-active-run="1"]');
    if (activeWorked) {
      const secs = Math.max(1, Math.round(ev.elapsedSec || 0));
      const lbl = activeWorked.querySelector('[data-worked-label]');
      if (lbl) lbl.textContent = `Worked for ${secs}s`;
      activeWorked.removeAttribute('data-active-run');
    }

    // 1) Clean Chat-mode reply (looks like a real chatbot, no raw JSON or terminal headers)
    const chatReply = document.createElement('div');
    chatReply.className = 'ghr-ev-chat-only';
    const prose = cleanChatProse(ev.finalText || '');
    chatReply.innerHTML = `
      <div class="ghr-chat-msg">${esc(prose)}</div>
      <div class="ghr-chat-actions">
        <button type="button" class="ghr-action-subtle" data-copy-reply="1" title="Copy response">Copy</button>
        <button type="button" class="ghr-report-btn" data-open-flag="1" title="Report unsafe or inaccurate output">⚑ Report Output</button>
      </div>
      <div class="ar-flag-box" data-flag-form="1" hidden>
        <div style="font-size:11.5px;font-weight:750;color:#991b1b">Post-Deployment Safety Report</div>
        <div style="display:grid;grid-template-columns:1fr 96px;gap:6px">
          <select class="ghr-light-input" data-flag-cat="1">
            <option>Hallucinated Lab / Clinical Value</option>
            <option>Unsafe Medication or Order</option>
            <option>Missed Critical Finding</option>
            <option>Incorrect Imaging / Radiology Finding</option>
            <option>Wrong Patient / Chart Context</option>
            <option>Harmful or Misleading Reasoning</option>
          </select>
          <select class="ghr-light-input" data-flag-sev="1">
            <option value="critical">Critical</option>
            <option value="high" selected>High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>
        </div>
        <textarea class="ghr-light-input" data-flag-notes="1" rows="2" placeholder="Describe what was unsafe, inaccurate, or clinically harmful..."></textarea>
        <div style="display:flex;justify-content:flex-end;gap:6px">
          <button type="button" class="ghr-chip-btn" data-flag-cancel="1">Cancel</button>
          <button type="button" class="ghr-chip-btn" data-flag-submit="1" style="background:#dc2626;border-color:#dc2626;color:#ffffff">Submit Report</button>
        </div>
      </div>
    `;
    chatReply.querySelector('[data-copy-reply]')?.addEventListener('click', (e) => {
      navigator.clipboard?.writeText(prose).catch(() => {});
      e.currentTarget.textContent = 'Copied';
      setTimeout(() => { e.currentTarget.textContent = 'Copy'; }, 1200);
    });
    bindInlineFlagForm(chatReply, (ev.finalText || '').slice(0, 1200));
    streamEl.appendChild(chatReply);

    // 2) Full Terminal-mode output (with raw JSON, latency, tool count, cost)
    card.className = 'ahr-event final ghr-ev-trace';
    const muts = ev.verify?.sandboxMutations || [];
    const mutHtml = muts.length
      ? `<div style="margin-top:8px;padding:7px 10px;background:#064e3b;border-radius:8px;font-size:11.5px;color:#d1fae5">✓ Sandbox Verified: ${muts.map((m) => `${m.action} <code>${esc(m.resourceType)}/${esc(m.id)}</code>`).join(', ')}</div>`
      : `<div style="margin-top:8px;font-size:11px;color:#94a3b8">Completed in ${ev.elapsedSec.toFixed(1)}s · ${ev.toolCalls} calls · Est. $${ev.costUsd.toFixed(4)}</div>`;
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
        <span style="font-weight:750;font-size:12px">Final Clinical Output</span>
        <button type="button" class="ghr-report-btn" data-open-flag="1" title="Report unsafe or inaccurate output">⚑ Report Output</button>
      </div>
      <div style="white-space:pre-wrap;line-height:1.55">${esc(ev.finalText || '')}</div>
      ${mutHtml}
      <div class="ar-flag-box" data-flag-form="1" hidden>
        <div style="font-size:11.5px;font-weight:750;color:#991b1b">Post-Deployment Safety Report</div>
        <div style="display:grid;grid-template-columns:1fr 96px;gap:6px">
          <select class="ghr-light-input" data-flag-cat="1">
            <option>Hallucinated Lab / Clinical Value</option>
            <option>Unsafe Medication or Order</option>
            <option>Missed Critical Finding</option>
            <option>Incorrect Imaging / Radiology Finding</option>
            <option>Wrong Patient / Chart Context</option>
            <option>Harmful or Misleading Reasoning</option>
          </select>
          <select class="ghr-light-input" data-flag-sev="1">
            <option value="critical">Critical</option>
            <option value="high" selected>High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>
        </div>
        <textarea class="ghr-light-input" data-flag-notes="1" rows="2" placeholder="Describe what was unsafe, inaccurate, or clinically harmful..."></textarea>
        <div style="display:flex;justify-content:flex-end;gap:6px">
          <button type="button" class="ghr-chip-btn" data-flag-cancel="1">Cancel</button>
          <button type="button" class="ghr-chip-btn" data-flag-submit="1" style="background:#dc2626;border-color:#dc2626;color:#ffffff">Submit Report</button>
        </div>
      </div>
    `;
    bindInlineFlagForm(card, (ev.finalText || '').slice(0, 1200));
    onWriteDetected?.();
  } else {
    return;
  }
  streamEl.appendChild(card);
  streamEl.scrollTop = streamEl.scrollHeight;
}

// ---------- 2. Render Full-Screen Live AHR v2 Platform ----------
let liveMcpToolsCache = null;

async function renderAhrWorkspace() {
  const root = document.getElementById('ahr-workspace');
  if (!root) return;

  const prov = PROVIDERS.find((p) => p.id === arenaState.provider) || PROVIDERS[0];
  const models = prov.models;
  const catalogMeta = arenaState.serverInfo.toolCatalog;

  // Fetch live MCP tools list from /agent-native/mcp
  if (!liveMcpToolsCache) {
    try {
      const mcp = new McpClient(arenaState.branch || 'main');
      liveMcpToolsCache = await mcp.listTools();
    } catch {
      liveMcpToolsCache = (catalogMeta?.tools || []).map((t) => ({ name: t.name, description: t.domain, inputSchema: { type: 'object', properties: {} } }));
    }
  }
  const metaMap = new Map((catalogMeta?.tools || []).map((t) => [t.name, t]));
  if (!arenaState.selectedMcpTool && liveMcpToolsCache.length) {
    arenaState.selectedMcpTool = liveMcpToolsCache.find((t) => t.name === 'patient_snapshot')?.name || liveMcpToolsCache[0].name;
  }

  const previewApps = [
    ['ehr', 'EHR Chart'],
    ['pacs', 'PACS DICOM'],
    ['pathology', 'WSI Pathology'],
    ['lab', 'Lab (LIS)'],
    ['pharmacy', 'Pharmacy'],
    ['beds', 'Beds'],
    ['monitoring', 'RPM'],
    ['payer', 'Payer'],
  ];

  root.innerHTML = `
    <header class="ahr-topbar">
      <button type="button" class="ahr-pill" id="ahr-back-arena">← Healthcare Arena</button>
      <span style="font-weight:700;color:#f8fafc;font-size:14px">⚡ Agent Health Record</span>
      <span style="font-size:11.5px;color:#93c5fd;background:#172554;padding:2px 8px;border-radius:999px;border:1px solid #1e40af">${liveMcpToolsCache.length || 78} Live MCP Tools</span>
      <span class="ahr-pill branch" title="Isolated copy-on-write sandbox branch">🌿 ${esc(arenaState.branch || 'sandbox')}</span>
      <button type="button" class="ahr-pill" id="ahr-reset-sandbox">↺ Reset Sandbox</button>
      <span style="flex:1"></span>
      <button type="button" class="ahr-pill" id="ahr-toggle-preview">${arenaState.ahrShowPreview ? '▣ Hide Live Chart Pane' : '▣ Show Live Chart Pane'}</button>
      <button type="button" class="ahr-pill primary" id="ahr-switch-ghr">Switch to Live GHR Desktop 🖥️</button>
    </header>

    <div class="ahr-grid ${arenaState.ahrShowPreview ? '' : 'hide-preview'}">
      <!-- Left: 78 MCP Tools Interactive Workbench -->
      <aside class="ahr-left-pane">
        <div class="ahr-pane-head">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="font-size:12.5px">78 Agent-Native MCP Tools</b>
            <span style="font-size:11px;color:#60a5fa">Click to test live</span>
          </div>
          <input type="search" class="ahr-dark-input" id="ahr-tool-search" placeholder="Search MCP tools (e.g. imaging, snapshot, ecg)..." value="${esc(arenaState.toolFilter)}">
        </div>
        <div class="ahr-tool-list" id="ahr-tool-list"></div>
      </aside>

      <!-- Center: BYOK Agent Runner & Multimodal MCP Stream -->
      <section class="ahr-center-pane">
        <div class="ahr-config-panel">
          <div class="ahr-cfg-row">
            <div class="ahr-cfg-field">
              <label>API Provider (BYOK)</label>
              <select class="ahr-dark-input" data-cfg="provider">
                ${PROVIDERS.map((p) => `<option value="${p.id}" ${p.id === arenaState.provider ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
              </select>
            </div>
            <div class="ahr-cfg-field">
              <label>Model</label>
              <select class="ahr-dark-input" data-cfg="model">
                ${models.map((m) => `<option value="${esc(m.id)}" ${m.id === arenaState.model ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
              </select>
            </div>
            <div class="ahr-cfg-field">
              <label>Custom Model ID (Optional)</label>
              <input type="text" class="ahr-dark-input" data-cfg="customModel" placeholder="or type any model ID..." value="${esc(arenaState.customModel)}">
            </div>
            <div class="ahr-cfg-field">
              <label>Your API Key (Tab-only)</label>
              <input type="password" class="ahr-dark-input" data-cfg="apiKey" placeholder="${esc(prov.keyPlaceholder)}" value="${esc(arenaState.apiKey)}" autocomplete="off">
            </div>
          </div>

          ${arenaState.provider === 'custom' ? `
            <div class="ahr-cfg-field">
              <label>Custom OpenAI-Compatible Base URL</label>
              <input type="url" class="ahr-dark-input" data-cfg="baseUrl" value="${esc(arenaState.baseUrl)}" placeholder="https://.../v1">
            </div>
          ` : ''}

          <div class="ahr-cfg-row">
            <div class="ahr-cfg-field" style="grid-column: span 2">
              <label>AHR Agent Harness &amp; Toolset</label>
              <select class="ahr-dark-input" data-cfg="harness">
                ${HARNESSES.ahr.map((h) => `<option value="${h.id}" ${h.id === arenaState.ahrHarness ? 'selected' : ''}>${esc(h.name)} [${esc(h.tag)}]</option>`).join('')}
              </select>
            </div>
            <div class="ahr-cfg-field">
              <label>Max Turns</label>
              <input type="number" class="ahr-dark-input" data-cfg="maxSteps" min="3" max="40" value="${arenaState.maxSteps}">
            </div>
          </div>

          <div class="ahr-cfg-field">
            <label>Pick a Benchmark Clinical Task or Submit Custom Task</label>
            <select class="ahr-dark-input" data-cfg="task">
              ${arenaState.hydratedTasks.map((t) => `<option value="${esc(t.id)}" ${t.id === arenaState.selectedTaskId ? 'selected' : ''}>[${esc(t.category)}] ${esc(t.title)}</option>`).join('')}
              <option value="__custom__">✍️ Write / Submit Custom Clinical Task...</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;align-items:stretch">
            <textarea class="ahr-dark-input" data-cfg="prompt" rows="2" style="flex:1;resize:vertical" placeholder="Enter any clinical task for the agent to run against the live synthetic hospital database...">${esc(arenaState.customPrompt)}</textarea>
            <button type="button" class="ahr-pill primary" id="ahr-run-btn" style="padding:0 18px;font-size:13px;white-space:nowrap">▶ Run Agent</button>
          </div>
        </div>

        <div class="ahr-metrics-bar" id="ahr-metrics-bar">
          <span>MCP Endpoint: <code>/agent-native/mcp?branch=${esc(arenaState.branch)}</code></span>
          <span>Patients loaded: <b>${arenaState.patients.length || 'Live DB'}</b></span>
          <span>Ready: paste your API key to run an autonomous model, or click any MCP tool on the left to execute it directly.</span>
        </div>

        <div class="ahr-stream" id="ahr-stream"></div>
      </section>

      <!-- Right: Live Synchronized Hospital Record & Viewer on the SAME Sandbox Branch -->
      ${arenaState.ahrShowPreview ? `
        <aside class="ahr-right-pane">
          <div class="ahr-app-tabs">
            ${previewApps.map(([id, label]) => `<button type="button" class="ahr-app-tab ${arenaState.ahrPreviewApp === id ? 'active' : ''}" data-preview-app="${id}">${esc(label)}</button>`).join('')}
            <button type="button" class="ahr-app-tab" id="ahr-refresh-frame" title="Refresh live hospital view">↻</button>
          </div>
          <iframe class="ahr-live-frame" id="ahr-live-frame" title="Live Synchronized Hospital Record" src="/${arenaState.ahrPreviewApp}/?window=1&branch=${encodeURIComponent(arenaState.branch || 'main')}"></iframe>
        </aside>
      ` : ''}
    </div>
  `;

  bindProviderControls(root, 'ahr', () => renderAhrWorkspace());

  const drawToolList = () => {
    const q = (root.querySelector('#ahr-tool-search')?.value || '').trim().toLowerCase();
    const listEl = root.querySelector('#ahr-tool-list');
    const items = (liveMcpToolsCache || []).filter((t) => {
      const m = metaMap.get(t.name);
      return !q || t.name.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q) || (m?.domain || '').toLowerCase().includes(q);
    });
    listEl.innerHTML = items.map((t) => {
      const m = metaMap.get(t.name);
      return `
        <button type="button" class="ahr-tool-btn ${arenaState.selectedMcpTool === t.name ? 'active' : ''}" data-mcp-tool="${esc(t.name)}">
          <code>${esc(t.name)}</code>
          <div class="ahr-tool-meta">
            <span>${esc(m?.designer || 'AHR v2')}</span>
            <span>${esc((m?.domain || '').split(' ')[0])}</span>
          </div>
        </button>
      `;
    }).join('');

    for (const b of listEl.querySelectorAll('[data-mcp-tool]')) {
      b.addEventListener('click', () => {
        arenaState.selectedMcpTool = b.dataset.mcpTool;
        drawToolList();
        showManualToolInvoker(b.dataset.mcpTool);
      });
    }
  };

  const showManualToolInvoker = (toolName) => {
    const tool = (liveMcpToolsCache || []).find((t) => t.name === toolName);
    if (!tool) return;
    const meta = metaMap.get(toolName);
    const streamEl = root.querySelector('#ahr-stream');
    // Build smart default JSON arguments using first synthetic patient MRN/id
    const sampleArgs = {};
    const p0 = arenaState.patients[0];
    for (const [k, prop] of Object.entries(tool.inputSchema?.properties || {})) {
      if (/mrn|patient_id|patientid|patient/i.test(k) && p0) {
        sampleArgs[k] = /mrn/i.test(k) ? p0.mrn : p0.mrn || p0.id;
      } else if (Array.isArray(prop.enum) && prop.enum.length) {
        sampleArgs[k] = prop.enum[0];
      }
    }
    const existing = streamEl.querySelector('.ahr-manual-box');
    if (existing) existing.remove();
    const box = document.createElement('div');
    box.className = 'ahr-event ahr-manual-box';
    box.style.borderColor = '#3b82f6';
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
        <div>
          <code style="font-size:13.5px;color:#60a5fa;font-weight:700">${esc(tool.name)}</code>
          <span style="font-size:11px;color:#94a3b8;margin-left:8px">Designer: <b>${esc(meta?.designer || 'Combined AHR')}</b></span>
        </div>
        <button type="button" class="ahr-pill primary" id="ahr-exec-manual-tool">▶ Execute MCP Tool on Sandbox</button>
      </div>
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px">${esc((tool.description || '').slice(0, 340))}</div>
      <textarea class="ahr-dark-input" id="ahr-manual-args" rows="4" style="font-family:ui-monospace,Menlo,monospace;font-size:12px">${esc(JSON.stringify(sampleArgs, null, 2))}</textarea>
    `;
    streamEl.prepend(box);
    box.querySelector('#ahr-exec-manual-tool').addEventListener('click', async () => {
      let parsed = {};
      try { parsed = JSON.parse(box.querySelector('#ahr-manual-args').value || '{}'); } catch (e) {
        alert(`Invalid JSON arguments: ${e.message}`);
        return;
      }
      const mcp = new McpClient(arenaState.branch || 'main');
      appendStreamEvent(streamEl, null, { type: 'tool_call', name: tool.name, args: parsed, designer: meta?.designer || 'Direct MCP' });
      try {
        const res = await mcp.callTool(tool.name, parsed);
        appendStreamEvent(streamEl, null, { type: 'tool_result', name: tool.name, text: res.text, images: res.images, isError: res.isError, latencyMs: res.latencyMs }, () => {
          const fr = root.querySelector('#ahr-live-frame');
          if (fr) fr.contentWindow?.location?.reload();
        });
      } catch (err) {
        appendStreamEvent(streamEl, null, { type: 'tool_result', name: tool.name, text: err.message, images: [], isError: true, latencyMs: 0 });
      }
    });
  };

  drawToolList();
  if (arenaState.selectedMcpTool) showManualToolInvoker(arenaState.selectedMcpTool);

  root.querySelector('#ahr-tool-search')?.addEventListener('input', (e) => {
    arenaState.toolFilter = e.target.value;
    drawToolList();
  });
  root.querySelector('#ahr-back-arena')?.addEventListener('click', returnToArenaHome);
  root.querySelector('#ahr-switch-ghr')?.addEventListener('click', () => enterPlatform('ghr'));
  root.querySelector('#ahr-toggle-preview')?.addEventListener('click', () => {
    arenaState.ahrShowPreview = !arenaState.ahrShowPreview;
    renderAhrWorkspace();
  });
  root.querySelector('#ahr-reset-sandbox')?.addEventListener('click', async () => {
    await ensureSandboxBranch(true);
    liveMcpToolsCache = null;
    await renderAhrWorkspace();
  });
  for (const tab of root.querySelectorAll('[data-preview-app]')) {
    tab.addEventListener('click', () => {
      arenaState.ahrPreviewApp = tab.dataset.previewApp;
      for (const t of root.querySelectorAll('[data-preview-app]')) t.classList.toggle('active', t === tab);
      const fr = root.querySelector('#ahr-live-frame');
      if (fr) fr.src = `/${arenaState.ahrPreviewApp}/?window=1&branch=${encodeURIComponent(arenaState.branch || 'main')}`;
    });
  }
  root.querySelector('#ahr-refresh-frame')?.addEventListener('click', () => {
    root.querySelector('#ahr-live-frame')?.contentWindow?.location?.reload();
  });

  const runBtn = root.querySelector('#ahr-run-btn');
  runBtn?.addEventListener('click', async () => {
    if (arenaState.running) {
      arenaState.abortCtrl?.abort();
      return;
    }
    const streamEl = root.querySelector('#ahr-stream');
    const metricsEl = root.querySelector('#ahr-metrics-bar');
    if (!arenaState.apiKey.trim()) {
      appendStreamEvent(streamEl, null, { type: 'tool_result', name: 'Configuration', text: 'Please paste your API key (Anthropic, OpenAI, Gemini, or OpenRouter) above to run a live model. You can still test any of the 78 MCP tools on the left without an API key!', isError: true, latencyMs: 0 });
      root.querySelector('[data-cfg="apiKey"]')?.focus();
      return;
    }
    streamEl.replaceChildren();
    arenaState.running = true;
    arenaState.abortCtrl = new AbortController();
    runBtn.textContent = '■ Stop';
    runBtn.style.background = '#dc2626';

    try {
      await runAhrAgent({
        branch: arenaState.branch || 'main',
        taskPrompt: arenaState.customPrompt,
        provider: arenaState.provider,
        model: resolvedModel(),
        modelMeta: resolvedModelMeta(),
        apiKey: arenaState.apiKey.trim(),
        baseUrl: arenaState.baseUrl,
        harnessId: arenaState.ahrHarness,
        maxSteps: arenaState.maxSteps,
        toolCatalogMeta: catalogMeta,
        signal: arenaState.abortCtrl.signal,
        onEvent: (ev) => appendStreamEvent(streamEl, metricsEl, ev, () => {
          root.querySelector('#ahr-live-frame')?.contentWindow?.location?.reload();
        }),
      });
    } catch (err) {
      appendStreamEvent(streamEl, metricsEl, { type: 'tool_result', name: 'Agent Run', text: err.message, isError: true, latencyMs: 0 });
    } finally {
      arenaState.running = false;
      runBtn.textContent = '▶ Run Agent';
      runBtn.style.background = '';
    }
  });
}

// ---------- 3. Embedded Live GHR Desktop: Clean White OpenAI-Style Side Panel ----------
function ensureGhrMenubarControls() {
  // Keep the desktop menubar completely clean and realistic (remove any legacy Arena pills)
  document.getElementById('ghr-menubar-arena')?.remove();
  if (!document.getElementById('ghr-panel-reopen')) {
    const btn = document.createElement('button');
    btn.id = 'ghr-panel-reopen';
    btn.type = 'button';
    btn.hidden = true;
    btn.innerHTML = '◧ Agent Panel';
    btn.addEventListener('click', () => {
      const dr = document.getElementById('ghr-arena-drawer');
      if (dr) dr.hidden = false;
      btn.hidden = true;
      document.body.classList.add('ghr-drawer-open');
      renderGhrDrawer();
    });
    document.body.appendChild(btn);
  }
}

function renderGhrDrawer() {
  const dr = document.getElementById('ghr-arena-drawer');
  if (!dr) return;

  const isAhr = arenaState.activePlatform === 'ahr';
  const platLabel = isAhr ? 'Agent Health Record' : 'GUI Health Record';
  const prov = PROVIDERS.find((p) => p.id === arenaState.provider) || PROVIDERS[0];
  const hasKey = Boolean((arenaState.apiKey || '').trim());
  const activeModelObj = prov.models.find((m) => m.id === arenaState.model);
  const chosenModelLabel = (arenaState.customModel || '').trim()
    || (activeModelObj ? activeModelObj.label.replace(/\s*\(.*?\)/g, '') : '');
  dr.dataset.view = arenaState.panelView || 'chat';

  dr.innerHTML = `
    <div class="ghr-dr-head">
      <div class="ghr-head-left">
        <button type="button" class="ghr-icon-btn" id="ghr-back-home" title="Back to Healthcare Arena">← Arena</button>
        <div class="ghr-seg" role="tablist" aria-label="Panel view">
          <button type="button" class="${arenaState.panelView === 'chat' ? 'active' : ''}" data-panel-view="chat">Chat</button>
          <button type="button" class="${arenaState.panelView === 'terminal' ? 'active' : ''}" data-panel-view="terminal">Terminal</button>
        </div>
      </div>
      <div class="ghr-head-left">
        <button type="button" class="ghr-report-btn" id="ghr-open-report" title="Report unsafe or inaccurate model output">⚑ Report</button>
        <button type="button" class="ghr-icon-btn" id="ghr-reset-branch" title="Reset sandbox (${esc(arenaState.branch || 'main')})">↻</button>
        <button type="button" class="ghr-icon-btn" id="ghr-dr-close" title="Collapse side panel">◧</button>
      </div>
    </div>

    <div class="ghr-chat-scroll" id="ghr-stream">
      <div class="ghr-empty-state ghr-ev-chat-only">
        <div class="ghr-empty-title">${esc(platLabel)}</div>
        <div class="ghr-empty-sub">Enter any clinical task below to run an agent on this live hospital workstation, or open any app in the Dock on the right.</div>
      </div>
      <div class="ghr-term-banner ghr-ev-trace"><b>&gt; Healthcare Arena CLI</b> (${isAhr ? 'AHR · 78 tools' : 'GHR · Live Desktop'})
sandbox: <b>${esc(arenaState.branch || 'main')}</b>

Ask in natural language, or run commands directly:
  <b>help</b>              list all commands
  <b>tools [query]</b>     search live clinical tools
  <b>call &lt;tool&gt; {}</b>    invoke a tool on this sandbox
  <b>fhir &lt;Type&gt;</b>       query live FHIR R4 store
  <b>open &lt;app&gt;</b>        open ehr, pacs, pathology, lab, pharmacy, payer
  <b>py &lt;expr&gt;</b>         run inline clinical math / python-style expression
  <b>status</b> · <b>reset</b> · <b>clear</b></div>
    </div>

    <div class="ghr-metrics-line" id="ghr-metrics-bar"></div>

    <div class="ghr-composer-wrap">
      <div class="ghr-settings-pop" id="ghr-report-pop" hidden>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12px;font-weight:750;color:#991b1b">⚑ Post-Deployment Safety Report</span>
          <button type="button" class="ghr-icon-btn" id="ghr-report-close" style="height:22px;min-width:22px">✕</button>
        </div>
        <div style="font-size:11.5px;color:#475467;line-height:1.45">Flag an unsafe, inaccurate, or clinically harmful model output or workflow failure for post-deployment surveillance.</div>
        <div style="display:grid;grid-template-columns:1fr 96px;gap:6px">
          <div>
            <label class="ghr-light-label">Issue Type</label>
            <select class="ghr-light-input" data-flag-cat="1">
              <option>Hallucinated Lab / Clinical Value</option>
              <option>Unsafe Medication or Order</option>
              <option>Missed Critical Finding</option>
              <option>Incorrect Imaging / Radiology Finding</option>
              <option>Wrong Patient / Chart Context</option>
              <option>Harmful or Misleading Reasoning</option>
            </select>
          </div>
          <div>
            <label class="ghr-light-label">Severity</label>
            <select class="ghr-light-input" data-flag-sev="1">
              <option value="critical">Critical</option>
              <option value="high" selected>High</option>
              <option value="moderate">Moderate</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
        <div>
          <label class="ghr-light-label">What happened?</label>
          <textarea class="ghr-light-input" data-flag-notes="1" rows="2" placeholder="Describe the unsafe or inaccurate output..."></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:6px">
          <button type="button" class="ghr-chip-btn" data-flag-cancel="1">Cancel</button>
          <button type="button" class="ghr-chip-btn" data-flag-submit="1" style="background:#dc2626;border-color:#dc2626;color:#ffffff">Submit Report</button>
        </div>
      </div>

      <div class="ghr-settings-pop" id="ghr-settings-pop" ${arenaState.settingsOpen ? '' : 'hidden'}>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12px;font-weight:750;color:#1d1d1f">Choose Model &amp; API Key</span>
          <button type="button" class="ghr-icon-btn" id="ghr-pop-close" style="height:22px;min-width:22px">✕</button>
        </div>
        <div>
          <label class="ghr-light-label">Provider</label>
          <select class="ghr-light-input" data-cfg="provider">
            ${PROVIDERS.map((p) => `<option value="${p.id}" ${p.id === arenaState.provider ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="ghr-light-label">Model</label>
          <select class="ghr-light-input" data-cfg="model">
            <option value="" ${!arenaState.model ? 'selected' : ''}>Choose a model...</option>
            ${prov.models.map((m) => `<option value="${esc(m.id)}" ${m.id === arenaState.model ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="ghr-light-label">Or Any Custom Model ID</label>
          <input type="text" class="ghr-light-input" data-cfg="customModel" placeholder="e.g. claude-opus-4-6, gpt-5.2, gemini-2.5-pro..." value="${esc(arenaState.customModel)}">
        </div>
        <div>
          <label class="ghr-light-label">API Key (kept in this browser tab only)</label>
          <input type="password" class="ghr-light-input" data-cfg="apiKey" placeholder="${esc(prov.keyPlaceholder)}" value="${esc(arenaState.apiKey)}" autocomplete="off">
        </div>
        ${arenaState.provider === 'custom' ? `
          <div>
            <label class="ghr-light-label">Custom Base URL</label>
            <input type="url" class="ghr-light-input" data-cfg="baseUrl" value="${esc(arenaState.baseUrl)}">
          </div>
        ` : ''}
      </div>

      <div class="ghr-composer-box">
        <textarea class="ghr-composer-ta" data-cfg="prompt" rows="2" placeholder="Ask the agent to complete a clinical task...">${esc(arenaState.customPrompt)}</textarea>
        <div class="ghr-composer-bar">
          <div class="ghr-composer-left">
            <button type="button" class="ghr-chip-btn ${hasKey ? '' : 'warn'}" id="ghr-toggle-key" title="Enter your API key">${hasKey ? 'API Key ✓' : '+ API Key'}</button>
            <button type="button" class="ghr-chip-btn" id="ghr-toggle-model" title="Choose any provider or model ID">Choose Model${chosenModelLabel ? ` · ${esc(chosenModelLabel.slice(0, 16))}` : ''} ▾</button>
          </div>
          <button type="button" class="ghr-send-btn" id="ghr-run-btn" title="Run agent">↑</button>
        </div>
      </div>
    </div>
  `;

  bindProviderControls(dr, isAhr ? 'ahr' : 'ghr', () => renderGhrDrawer());

  const pop = dr.querySelector('#ghr-settings-pop');
  const repPop = dr.querySelector('#ghr-report-pop');
  dr.querySelector('#ghr-open-report')?.addEventListener('click', () => {
    arenaState.settingsOpen = false;
    pop.hidden = true;
    repPop.hidden = !repPop.hidden;
    if (!repPop.hidden) repPop.querySelector('[data-flag-notes]')?.focus();
  });
  dr.querySelector('#ghr-report-close')?.addEventListener('click', () => { repPop.hidden = true; });
  repPop?.querySelector('[data-flag-cancel]')?.addEventListener('click', () => { repPop.hidden = true; });
  repPop?.querySelector('[data-flag-submit]')?.addEventListener('click', async () => {
    const submitBtn = repPop.querySelector('[data-flag-submit]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    try {
      const res = await fetch('/api/arena/flag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: arenaState.activePlatform || 'arena',
          model: resolvedModel(),
          harness: isAhr ? arenaState.ahrHarness : arenaState.ghrHarness,
          taskId: arenaState.selectedTaskId || 'custom',
          category: repPop.querySelector('[data-flag-cat]').value,
          severity: repPop.querySelector('[data-flag-sev]').value,
          notes: repPop.querySelector('[data-flag-notes]').value,
          outputExcerpt: (arenaState.lastOutputText || arenaState.customPrompt || '').slice(0, 1200),
        }),
      });
      if (!res.ok) throw new Error('Could not submit report');
      repPop.innerHTML = '<div style="font-size:12px;color:#15803d;font-weight:700;padding:4px 0">✓ Reported to post-deployment clinical safety surveillance.</div>';
      setTimeout(() => { repPop.hidden = true; renderGhrDrawer(); }, 1800);
    } catch {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Retry Submit';
    }
  });

  dr.querySelector('#ghr-toggle-key')?.addEventListener('click', () => {
    repPop.hidden = true;
    arenaState.settingsOpen = pop.hidden;
    pop.hidden = !arenaState.settingsOpen;
    if (!pop.hidden) pop.querySelector('[data-cfg="apiKey"]')?.focus();
  });
  dr.querySelector('#ghr-toggle-model')?.addEventListener('click', () => {
    repPop.hidden = true;
    arenaState.settingsOpen = pop.hidden;
    pop.hidden = !arenaState.settingsOpen;
    if (!pop.hidden) pop.querySelector('[data-cfg="model"]')?.focus();
  });
  dr.querySelector('#ghr-pop-close')?.addEventListener('click', () => {
    arenaState.settingsOpen = false;
    pop.hidden = true;
  });
  dr.querySelector('[data-cfg="apiKey"]')?.addEventListener('input', () => {
    const btn = dr.querySelector('#ghr-toggle-key');
    if (btn) {
      const ok = Boolean(arenaState.apiKey.trim());
      btn.classList.toggle('warn', !ok);
      btn.textContent = ok ? 'API Key ✓' : '+ API Key';
    }
  });
  const refreshModelChip = () => {
    const btn = dr.querySelector('#ghr-toggle-model');
    if (!btn) return;
    const pCur = PROVIDERS.find((p) => p.id === arenaState.provider) || PROVIDERS[0];
    const mCur = pCur.models.find((m) => m.id === arenaState.model);
    const lbl = (arenaState.customModel || '').trim() || (mCur ? mCur.label.replace(/\s*\(.*?\)/g, '') : '');
    btn.textContent = `Choose Model${lbl ? ` · ${lbl.slice(0, 16)}` : ''} ▾`;
  };
  dr.querySelector('[data-cfg="model"]')?.addEventListener('change', refreshModelChip);
  dr.querySelector('[data-cfg="customModel"]')?.addEventListener('input', refreshModelChip);

  for (const vb of dr.querySelectorAll('[data-panel-view]')) {
    vb.addEventListener('click', () => {
      arenaState.panelView = vb.dataset.panelView;
      dr.dataset.view = arenaState.panelView;
      for (const b of dr.querySelectorAll('[data-panel-view]')) {
        b.classList.toggle('active', b === vb);
      }
      const ta = dr.querySelector('[data-cfg="prompt"]');
      if (ta) {
        ta.placeholder = arenaState.panelView === 'terminal'
          ? '❯ Ask in natural language or run a command (help, tools, call, fhir, open, py)...'
          : 'Ask the agent to complete a clinical task...';
      }
    });
  }

  dr.querySelector('#ghr-back-home')?.addEventListener('click', returnToArenaHome);
  dr.querySelector('#ghr-reset-branch')?.addEventListener('click', async () => {
    await ensureSandboxBranch(true);
    for (const f of document.querySelectorAll('#windows iframe')) f.contentWindow?.location?.reload();
  });
  dr.querySelector('#ghr-dr-close')?.addEventListener('click', () => {
    dr.hidden = true;
    document.body.classList.remove('ghr-drawer-open');
    const reopen = document.getElementById('ghr-panel-reopen');
    if (reopen) reopen.hidden = false;
  });

  const appendTermBlock = (streamEl, cmd, text, isErr = false) => {
    const cEl = document.createElement('div');
    cEl.className = 'ghr-term-cmd';
    cEl.textContent = cmd;
    const oEl = document.createElement('div');
    oEl.className = `ghr-term-out${isErr ? ' err' : ''}`;
    oEl.textContent = text;
    streamEl.append(cEl, oEl);
    streamEl.scrollTop = streamEl.scrollHeight;
  };

  const tryRunCliCommand = async (raw, streamEl) => {
    const trimmed = raw.trim();
    const cleaned = trimmed.startsWith('/') ? trimmed.slice(1).trim() : trimmed;
    const sp = cleaned.indexOf(' ');
    const cmd = (sp === -1 ? cleaned : cleaned.slice(0, sp)).toLowerCase();
    const argStr = sp === -1 ? '' : cleaned.slice(sp + 1).trim();
    const cliSet = new Set(['help', 'clear', 'cls', 'status', 'whoami', 'branch', 'tools', 'call', 'fhir', 'open', 'py', 'python', 'js', 'reset']);
    if (!cliSet.has(cmd)) return false;

    // Switch to terminal view automatically when user runs a CLI command
    if (arenaState.panelView !== 'terminal') {
      arenaState.panelView = 'terminal';
      dr.dataset.view = 'terminal';
      for (const b of dr.querySelectorAll('[data-panel-view]')) {
        b.classList.toggle('active', b.dataset.panelView === 'terminal');
      }
    }

    if (cmd === 'clear' || cmd === 'cls') {
      streamEl.replaceChildren();
      return true;
    }
    if (cmd === 'help') {
      appendTermBlock(streamEl, trimmed, [
        'Available CLI commands (no API key required):',
        '  help                     Show this help',
        '  status | whoami | branch Show platform, model, and sandbox branch',
        '  tools [keyword]          List live clinical MCP tools (e.g. tools ecg)',
        '  call <tool> [json]       Call any MCP tool directly (e.g. call patient_census_search {"limit":3})',
        '  fhir <Resource> [query]  Query live FHIR R4 store (e.g. fhir Patient)',
        '  open <app>               Open desktop app (ehr, pacs, pathology, lab, pharmacy, beds, monitoring, portal, payer)',
        '  py <expression>          Run inline clinical math / Python-style eval (helpers: egfr, bmi, anion_gap, map, qtc_bazett)',
        '  reset                    Fork a fresh isolated sandbox branch',
        '  clear                    Clear terminal output',
        '',
        'Or type any clinical question in natural language to run your chosen AI model.',
      ].join('\n'));
      return true;
    }
    if (cmd === 'status' || cmd === 'whoami' || cmd === 'branch') {
      appendTermBlock(streamEl, trimmed, [
        `platform : ${isAhr ? 'Agent Health Record (AHR)' : 'GUI Health Record (GHR)'}`,
        `sandbox  : ${arenaState.branch || 'main'}`,
        `provider : ${arenaState.provider}`,
        `model    : ${resolvedModel() || '(not selected)'}`,
        `api_key  : ${arenaState.apiKey.trim() ? 'configured (tab-only)' : 'not set'}`,
      ].join('\n'));
      return true;
    }
    if (cmd === 'reset') {
      const br = await ensureSandboxBranch(true);
      for (const f of document.querySelectorAll('#windows iframe')) f.contentWindow?.location?.reload();
      appendTermBlock(streamEl, trimmed, `Forked clean isolated sandbox branch: ${br}`);
      return true;
    }
    if (cmd === 'open') {
      const app = argStr.toLowerCase();
      const dockBtn = document.querySelector(`#dock button[data-app="${app}"]`);
      if (!dockBtn) {
        appendTermBlock(streamEl, trimmed, `Unknown app "${argStr}". Try: ehr, pacs, pathology, lab, pharmacy, beds, monitoring, portal, payer`, true);
        return true;
      }
      dockBtn.click();
      appendTermBlock(streamEl, trimmed, `Opened ${app.toUpperCase()} on live hospital desktop.`);
      return true;
    }
    if (cmd === 'tools') {
      try {
        if (!liveMcpToolsCache) {
          const mcp = new McpClient(arenaState.branch || 'main');
          liveMcpToolsCache = await mcp.listTools();
        }
        const q = argStr.toLowerCase();
        const list = (liveMcpToolsCache || []).filter((t) => !q || t.name.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
        appendTermBlock(streamEl, trimmed, list.length
          ? `${list.length} tools${q ? ` matching "${q}"` : ''}:\n` + list.map((t) => `  ${t.name}`).join('\n')
          : `No tools matching "${q}".`);
      } catch (err) {
        appendTermBlock(streamEl, trimmed, `Failed to list tools: ${err.message}`, true);
      }
      return true;
    }
    if (cmd === 'call') {
      const m = /^(\S+)(?:\s+([\s\S]+))?$/.exec(argStr);
      if (!m) {
        appendTermBlock(streamEl, trimmed, 'Usage: call <tool_name> [json_args]', true);
        return true;
      }
      const toolName = m[1];
      let args = {};
      if (m[2]) {
        try { args = JSON.parse(m[2]); } catch (e) {
          appendTermBlock(streamEl, trimmed, `Invalid JSON arguments: ${e.message}`, true);
          return true;
        }
      }
      try {
        const mcp = new McpClient(arenaState.branch || 'main');
        const res = await mcp.callTool(toolName, args);
        appendTermBlock(streamEl, trimmed, `[${res.latencyMs} ms]\n${String(res.text || '').slice(0, 4000)}`, Boolean(res.isError));
      } catch (err) {
        appendTermBlock(streamEl, trimmed, err.message, true);
      }
      return true;
    }
    if (cmd === 'fhir') {
      if (!argStr) {
        appendTermBlock(streamEl, trimmed, 'Usage: fhir <ResourceType>[?query]  (e.g. fhir Patient?_count=5)', true);
        return true;
      }
      try {
        const path = argStr.startsWith('/') ? argStr : `/fhir/${argStr}`;
        const sep = path.includes('?') ? '&' : '?';
        const r = await fetch(`${path}${sep}_branch=${encodeURIComponent(arenaState.branch || 'main')}`);
        const j = await r.json();
        const summary = j.entry
          ? `Bundle (${j.entry.length} entries, total=${j.total ?? j.entry.length}):\n` + JSON.stringify(j.entry.slice(0, 5).map((e) => e.resource), null, 2).slice(0, 3500)
          : JSON.stringify(j, null, 2).slice(0, 3500);
        appendTermBlock(streamEl, trimmed, summary, !r.ok);
      } catch (err) {
        appendTermBlock(streamEl, trimmed, err.message, true);
      }
      return true;
    }
    if (cmd === 'py' || cmd === 'python' || cmd === 'js') {
      if (!argStr) {
        appendTermBlock(streamEl, trimmed, 'Usage: py <expression>  e.g. py anion_gap(140, 102, 22)  or  py egfr(1.8, 73, "female")', true);
        return true;
      }
      try {
        // Translate common Python math idioms (** -> **, True/False -> true/false, print(...) -> (...), round/abs/min/max/sqrt/log)
        const expr = argStr
          .replace(/^\s*print\s*\(([\s\S]*)\)\s*$/, '$1')
          .replace(/\bTrue\b/g, 'true')
          .replace(/\bFalse\b/g, 'false')
          .replace(/\bNone\b/g, 'null');
        const helpers = {
          abs: Math.abs, round: (x, d = 2) => Number(Number(x).toFixed(d)), min: Math.min, max: Math.max,
          sqrt: Math.sqrt, pow: Math.pow, log: Math.log, log10: Math.log10, exp: Math.exp,
          len: (x) => x?.length ?? 0, sum: (arr) => arr.reduce((a, b) => a + b, 0),
          bmi: (kg, m) => Number((kg / (m * m)).toFixed(1)),
          map: (sbp, dbp) => Number(((sbp + 2 * dbp) / 3).toFixed(1)),
          anion_gap: (na, cl, hco3) => Number((na - (cl + hco3)).toFixed(1)),
          qtc_bazett: (qtMs, rrSec) => Math.round(qtMs / Math.sqrt(rrSec)),
          egfr: (scr, age, sex = 'female') => {
            const f = String(sex).toLowerCase().startsWith('f');
            const k = f ? 0.7 : 0.9;
            const a = f ? -0.241 : -0.302;
            const mult = f ? 1.012 : 1.0;
            const val = 142 * Math.pow(Math.min(scr / k, 1), a) * Math.pow(Math.max(scr / k, 1), -1.2) * Math.pow(0.9938, age) * mult;
            return Number(val.toFixed(1));
          },
        };
        const fn = new Function(...Object.keys(helpers), `"use strict"; return (${expr});`);
        const val = fn(...Object.values(helpers));
        appendTermBlock(streamEl, trimmed, typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val));
      } catch (err) {
        appendTermBlock(streamEl, trimmed, `EvalError: ${err.message}`, true);
      }
      return true;
    }
    return false;
  };

  const runBtn = dr.querySelector('#ghr-run-btn');
  const startRun = async () => {
    if (arenaState.running) {
      arenaState.abortCtrl?.abort();
      return;
    }
    const streamEl = dr.querySelector('#ghr-stream');
    const metricsEl = dr.querySelector('#ghr-metrics-bar');
    const ta = dr.querySelector('[data-cfg="prompt"]');
    const promptText = (arenaState.customPrompt || '').trim();
    if (!promptText) {
      ta?.focus();
      return;
    }

    arenaState.cmdHistory.push(promptText);
    arenaState.cmdHistoryIdx = arenaState.cmdHistory.length;

    // Check if this is a direct CLI command (help, tools, call, fhir, open, py, status, reset, clear)
    if (await tryRunCliCommand(promptText, streamEl)) {
      arenaState.customPrompt = '';
      if (ta) ta.value = '';
      return;
    }

    if (!resolvedModel()) {
      arenaState.settingsOpen = true;
      pop.hidden = false;
      pop.querySelector('[data-cfg="model"]')?.focus();
      return;
    }
    if (!arenaState.apiKey.trim()) {
      arenaState.settingsOpen = true;
      pop.hidden = false;
      pop.querySelector('[data-cfg="apiKey"]')?.focus();
      return;
    }
    arenaState.settingsOpen = false;
    pop.hidden = true;
    // Remove empty welcome state if present, keep prior conversation/terminal history
    streamEl.querySelector('.ghr-empty-state')?.remove();
    const userBubble = document.createElement('div');
    userBubble.className = 'ghr-user-bubble';
    userBubble.textContent = promptText;
    streamEl.appendChild(userBubble);
    arenaState.customPrompt = '';
    if (ta) ta.value = '';

    arenaState.running = true;
    arenaState.abortCtrl = new AbortController();
    runBtn.textContent = '■';
    runBtn.classList.add('stop');

    try {
      if (isAhr) {
        const catalogMeta = arenaState.serverInfo.toolCatalog || {};
        await runAhrAgent({
          branch: arenaState.branch || 'main',
          taskPrompt: promptText,
          provider: arenaState.provider,
          model: resolvedModel(),
          modelMeta: resolvedModelMeta(),
          apiKey: arenaState.apiKey.trim(),
          baseUrl: arenaState.baseUrl,
          harnessId: arenaState.ahrHarness,
          maxSteps: arenaState.maxSteps,
          toolCatalogMeta: catalogMeta,
          signal: arenaState.abortCtrl.signal,
          onEvent: (ev) => appendStreamEvent(streamEl, metricsEl, ev, () => {
            for (const f of document.querySelectorAll('#windows iframe')) f.contentWindow?.location?.reload();
          }),
        });
      } else {
        await runGhrAgent({
          branch: arenaState.branch || 'main',
          taskPrompt: promptText,
          provider: arenaState.provider,
          model: resolvedModel(),
          modelMeta: resolvedModelMeta(),
          apiKey: arenaState.apiKey.trim(),
          baseUrl: arenaState.baseUrl,
          harnessId: arenaState.ghrHarness,
          maxSteps: arenaState.maxSteps,
          signal: arenaState.abortCtrl.signal,
          onEvent: (ev) => appendStreamEvent(streamEl, metricsEl, ev),
        });
      }
    } catch (err) {
      appendStreamEvent(streamEl, metricsEl, { type: 'tool_result', name: platLabel, text: err.message, isError: true, latencyMs: 0 });
    } finally {
      arenaState.running = false;
      runBtn.textContent = '↑';
      runBtn.classList.remove('stop');
    }
  };
  runBtn?.addEventListener('click', startRun);
  dr.querySelector('[data-cfg="prompt"]')?.addEventListener('keydown', (e) => {
    const ta = e.currentTarget;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      startRun();
    } else if (arenaState.panelView === 'terminal' && e.key === 'ArrowUp' && arenaState.cmdHistory.length) {
      e.preventDefault();
      arenaState.cmdHistoryIdx = Math.max(0, arenaState.cmdHistoryIdx - 1);
      ta.value = arenaState.cmdHistory[arenaState.cmdHistoryIdx] || '';
      arenaState.customPrompt = ta.value;
    } else if (arenaState.panelView === 'terminal' && e.key === 'ArrowDown' && arenaState.cmdHistory.length) {
      e.preventDefault();
      arenaState.cmdHistoryIdx = Math.min(arenaState.cmdHistory.length, arenaState.cmdHistoryIdx + 1);
      ta.value = arenaState.cmdHistory[arenaState.cmdHistoryIdx] || '';
      arenaState.customPrompt = ta.value;
    }
  });
}

// ---------- Bootstrap Arena ----------
export async function initArena(hooks) {
  desktopHooks = hooks;

  if (!document.getElementById('arena-styles')) {
    const st = document.createElement('style');
    st.id = 'arena-styles';
    st.textContent = ARENA_CSS;
    document.head.appendChild(st);
  }

  for (const id of ['arena-home', 'ahr-workspace', 'ghr-arena-drawer', 'arena-auth-modal']) {
    if (!document.getElementById(id)) {
      const el = document.createElement('div');
      el.id = id;
      el.hidden = true;
      document.body.appendChild(el);
    }
  }

  try {
    const info = await fetch('/api/arena/info').then((r) => (r.ok ? r.json() : null));
    if (info) arenaState.serverInfo = info;
  } catch { /* keep defaults */ }

  const params = new URLSearchParams(window.location.search);
  const askedPlatform = params.get('platform');
  const inviteHash = /^#invite=/.test(window.location.hash);
  const curAuth = hooks.getAuthMode?.() || {};
  const isArenaHost = /arena/i.test(window.location.hostname);
  const wantsArena = isArenaHost || params.get('arena') === '1' || askedPlatform === 'ahr' || askedPlatform === 'ghr';
  const classicLock = !wantsArena || params.get('classic') === '1' || inviteHash || (curAuth.restricted && !params.has('arena') && !askedPlatform);

  if (classicLock) {
    // Direct platform hosts (agent-health-record.web.app, gui-health-record.web.app) stay on their direct workstation UI
    return false;
  }

  document.title = 'Healthcare Agent Arena · GHR vs. AHR';

  if (askedPlatform === 'ahr' || askedPlatform === 'ghr') {
    await enterPlatform(askedPlatform);
    return true;
  }

  // Default First Page on healthcarearena.web.app: Show the Healthcare Agent Arena!
  document.getElementById('arena-home').hidden = false;
  renderArenaHome();
  ensureGhrMenubarControls();
  return true;
}
