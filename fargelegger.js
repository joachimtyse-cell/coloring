/**
 * Fargelegger for fargeark.no (v3.1)
 * Frittstående fullskjerm-fargelegging med:
 * - 24 gratis-motiver i /demos/ fordelt på 4 kategorier (2+2+2 per aldersnivå)
 * - Alders- og stilmerking på kortene + ⭐ Stjerner og fargelagte forhåndsvisninger via IndexedDB
 * - To-lags multiply (svarte streker holder seg alltid skarpe)
 * - Hurtig scanline-bøttefyll med 🎯 Skarp (standard) og 🛡️ Tett-modus (morfologisk lukking)
 * - Pensel, Sprayboks, Regnbuepensel og Viskelær med 3 størrelser
 * - "🔒 Innenfor"-lås som holder pensel, spray og regnbue inne i valgt felt per strøk
 * - Konfetti-feiring ved lagring av kunstverk
 * - Pinch-to-zoom, musehjul-zoom & lokal autolagring i IndexedDB
 * - Diskret svart-hvitt blyantlogo + "Laget på fargeark.no" ved lagring og utskrift
 * - Støtte for direkte lenke: https://fargeark.no/#fargelegg
 */
(function () {
  'use strict';

  const W = 840;
  const H = 1188; // Eksakt A4-format (1 : 1.414)
  const MAX_UNDO = 18;

  const PALETTE = [
    { name: 'Rød', hex: '#ef4444' },
    { name: 'Oransje', hex: '#f97316' },
    { name: 'Gul', hex: '#facc15' },
    { name: 'Lime', hex: '#84cc16' },
    { name: 'Grønn', hex: '#22c55e' },
    { name: 'Turkis', hex: '#14b8a6' },
    { name: 'Lyseblå', hex: '#38bdf8' },
    { name: 'Blå', hex: '#3b82f6' },
    { name: 'Lilla', hex: '#a855f7' },
    { name: 'Rosa', hex: '#f472b6' },
    { name: 'Magenta', hex: '#ec4899' },
    { name: 'Fersken', hex: '#fdba74' },
    { name: 'Brun', hex: '#92400e' },
    { name: 'Grå', hex: '#94a3b8' },
    { name: 'Svart', hex: '#1e293b' },
    { name: 'Hvit', hex: '#ffffff' }
  ];

  const BRUSH_SIZES = [
    { id: 'sm', label: 'Liten', px: 10, dot: 8 },
    { id: 'md', label: 'Medium', px: 24, dot: 14 },
    { id: 'lg', label: 'Stor', px: 44, dot: 20 }
  ];

  // =========================================================================
  // 1. KATEGORI-KATALOG (24 GRATIS-MOTIVER I /demos/ – 2+2+2 PER KATEGORI)
  // =========================================================================

  const CATEGORIES = [
    { id: 'jul', label: '🎄 Jul' },
    { id: 'dyr', label: '🐾 Dyr' },
    { id: 'eventyr', label: '🦄 Eventyr' },
    { id: 'romfart', label: '🚀 Rom & Fart' }
  ];

  const DEMOS = [
    // 🎄 Jul (2 × 3–5 år, 2 × 6–9 år, 2 × 10+)
    { id: 'julenisse', category: 'jul', title: 'Julenisse', age: '3–5 år', tier: 'simple', style: 'Klassisk', src: 'demos/jul-nisse.png' },
    { id: 'snomann', category: 'jul', title: 'Snømann', age: '3–5 år', tier: 'simple', style: 'Søt', src: 'demos/jul-snomann.png' },
    { id: 'juletre', category: 'jul', title: 'Juletre', age: '6–9 år', tier: 'medium', style: 'Klassisk', src: 'demos/jul-tre.png' },
    { id: 'reinsdyr', category: 'jul', title: 'Reinsdyr', age: '6–9 år', tier: 'medium', style: 'Tegneserie', src: 'demos/jul-reinsdyr.png' },
    { id: 'pepperkakehus', category: 'jul', title: 'Pepperkakehus', age: '10+', tier: 'detailed', style: 'Søt', src: 'demos/jul-pepperkakehus.png' },
    { id: 'juleslede', category: 'jul', title: 'Juleslede', age: '10+', tier: 'detailed', style: 'Klassisk', src: 'demos/jul-slede.png' },

    // 🐾 Dyr (2 × 3–5 år, 2 × 6–9 år, 2 × 10+)
    { id: 'kattunge', category: 'dyr', title: 'Kattunge', age: '3–5 år', tier: 'simple', style: 'Søt', src: 'demos/dyr-kattunge.png' },
    { id: 'dinosaur', category: 'dyr', title: 'Dinosaur', age: '3–5 år', tier: 'simple', style: 'Tegneserie', src: 'demos/dyr-dinosaur.png' },
    { id: 'valp', category: 'dyr', title: 'Hundevalp', age: '6–9 år', tier: 'medium', style: 'Søt', src: 'demos/dyr-valp.png' },
    { id: 'panda', category: 'dyr', title: 'Panda', age: '6–9 år', tier: 'medium', style: 'Klassisk', src: 'demos/dyr-panda.png' },
    { id: 'ugle', category: 'dyr', title: 'Ugle', age: '10+', tier: 'detailed', style: 'Klassisk', src: 'demos/dyr-ugle.png' },
    { id: 'love', category: 'dyr', title: 'Løve', age: '10+', tier: 'detailed', style: 'Tegneserie', src: 'demos/dyr-love.png' },

    // 🦄 Eventyr (2 × 3–5 år, 2 × 6–9 år, 2 × 10+)
    { id: 'enhjorning', category: 'eventyr', title: 'Enhjørning', age: '3–5 år', tier: 'simple', style: 'Søt', src: 'demos/eventyr-enhjorning.png' },
    { id: 'drage', category: 'eventyr', title: 'Drage', age: '3–5 år', tier: 'simple', style: 'Tegneserie', src: 'demos/eventyr-drage.png' },
    { id: 'slott', category: 'eventyr', title: 'Eventyrslott', age: '6–9 år', tier: 'medium', style: 'Klassisk', src: 'demos/eventyr-slott.png' },
    { id: 'havfrue', category: 'eventyr', title: 'Havfrue', age: '6–9 år', tier: 'medium', style: 'Søt', src: 'demos/eventyr-havfrue.png' },
    { id: 'trehus', category: 'eventyr', title: 'Trehus', age: '10+', tier: 'detailed', style: 'Klassisk', src: 'demos/eventyr-trehus.png' },
    { id: 'foniks', category: 'eventyr', title: 'Føniks', age: '10+', tier: 'detailed', style: 'Tegneserie', src: 'demos/eventyr-foniks.png' },

    // 🚀 Rom & Fart (2 × 3–5 år, 2 × 6–9 år, 2 × 10+)
    { id: 'rakett', category: 'romfart', title: 'Romrakett', age: '3–5 år', tier: 'simple', style: 'Søt', src: 'demos/rom-rakett.png' },
    { id: 'gravemaskin', category: 'romfart', title: 'Gravemaskin', age: '3–5 år', tier: 'simple', style: 'Tegneserie', src: 'demos/fart-gravemaskin.png' },
    { id: 'brannbil', category: 'romfart', title: 'Brannbil', age: '6–9 år', tier: 'medium', style: 'Klassisk', src: 'demos/fart-brannbil.png' },
    { id: 'racerbil', category: 'romfart', title: 'Racerbil', age: '6–9 år', tier: 'medium', style: 'Tegneserie', src: 'demos/fart-racerbil.png' },
    { id: 'astronaut', category: 'romfart', title: 'Astronaut', age: '10+', tier: 'detailed', style: 'Tegneserie', src: 'demos/rom-astronaut.png' },
    { id: 'sjoroverskip', category: 'romfart', title: 'Sjørøverskip', age: '10+', tier: 'detailed', style: 'Klassisk', src: 'demos/fart-sjoroverskip.png' }
  ];

  // =========================================================================
  // 2. STYLES & DOM FOR FULLSKJERM-OVERLAY + KATEGORI-GALLERI
  // =========================================================================

  const CSS = `
    .fa-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #fffbf7;
      display: none;
      flex-direction: column;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1e293b;
      user-select: none;
      -webkit-user-select: none;
    }
    .fa-overlay.is-open { display: flex; }

    .fa-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 14px;
      background: #ffffff;
      border-bottom: 1px solid #fed7aa;
      flex-shrink: 0;
      flex-wrap: wrap;
    }
    .fa-topbar-left, .fa-topbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }
    .fa-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 13px;
      border-radius: 999px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #1e293b;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.1s, background 0.15s, border-color 0.15s;
      line-height: 1;
    }
    .fa-btn:hover { background: #fff7ed; border-color: #fdba74; }
    .fa-btn:active { transform: scale(0.97); }
    .fa-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .fa-btn-primary {
      background: #f97316;
      border-color: #f97316;
      color: #ffffff;
    }
    .fa-btn-primary:hover { background: #ea580c; border-color: #ea580c; }
    .fa-btn-upsell {
      background: #fff7ed;
      border-color: #fb923c;
      color: #c2410c;
    }
    .fa-btn-upsell:hover { background: #ffedd5; }

    .fa-demo-nav {
      display: flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      min-width: 0;
    }
    .fa-cat-select {
      padding: 6px 10px;
      border-radius: 999px;
      border: 1px solid #fdba74;
      background: #fff7ed;
      color: #9a3412;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      outline: none;
      flex-shrink: 0;
    }
    .fa-demo-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      max-width: 100%;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .fa-demo-pills::-webkit-scrollbar { display: none; }
    .fa-demo-pill {
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid #fed7aa;
      background: #fffbf7;
      color: #7c2d12;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .fa-demo-pill.is-active {
      background: #f97316;
      border-color: #f97316;
      color: #ffffff;
    }

    .fa-stage {
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      overflow: hidden;
      position: relative;
      touch-action: none;
    }
    .fa-paper {
      position: relative;
      height: 100%;
      max-height: 100%;
      aspect-ratio: 840 / 1188;
      max-width: 100%;
      background: #ffffff;
      border-radius: 14px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12), 0 0 0 1px rgba(15, 23, 42, 0.06);
      overflow: hidden;
      transform-origin: center center;
      will-change: transform;
    }
    @media (max-aspect-ratio: 840/1300) {
      .fa-paper {
        height: auto;
        width: 100%;
      }
    }
    .fa-paper canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    #fa-paint-canvas {
      touch-action: none;
      cursor: crosshair;
    }
    #fa-line-canvas {
      pointer-events: none;
      mix-blend-mode: multiply;
    }

    .fa-confetti-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 30;
    }
    .fa-celebrate-toast {
      position: absolute;
      top: 18px;
      left: 50%;
      transform: translate(-50%, -18px) scale(0.92);
      background: linear-gradient(135deg, #f97316, #ec4899);
      color: #ffffff;
      font-size: 15px;
      font-weight: 800;
      padding: 10px 20px;
      border-radius: 999px;
      box-shadow: 0 12px 28px rgba(236, 72, 153, 0.35);
      pointer-events: none;
      opacity: 0;
      z-index: 35;
      white-space: nowrap;
      transition: opacity 0.25s ease, transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .fa-celebrate-toast.is-visible {
      opacity: 1;
      transform: translate(-50%, 0) scale(1);
    }

    .fa-dock {
      background: #ffffff;
      border-top: 1px solid #fed7aa;
      padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex-shrink: 0;
    }
    .fa-tools-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .fa-tool-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 7px 12px;
      border-radius: 12px;
      border: 2px solid #e2e8f0;
      background: #f8fafc;
      color: #334155;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.1s, border-color 0.15s, background 0.15s;
    }
    .fa-tool-btn:active { transform: scale(0.96); }
    .fa-tool-btn.is-active {
      border-color: #f97316;
      background: #fff7ed;
      color: #c2410c;
    }
    .fa-tool-btn[data-tool="rainbow"].is-active {
      border-color: #a855f7;
      background: linear-gradient(135deg, #fff1f2, #fef9c3 45%, #ecfdf5 72%, #eff6ff);
      color: #7e22ce;
    }
    .fa-sizes {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-left: 4px;
      padding-left: 8px;
      border-left: 1px solid #e2e8f0;
    }
    .fa-lock-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 6px 11px;
      border-radius: 999px;
      border: 1.5px solid #cbd5e1;
      background: #f8fafc;
      color: #475569;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.1s;
    }
    .fa-lock-btn:active { transform: scale(0.96); }
    .fa-lock-btn.is-active {
      border-color: #10b981;
      background: #ecfdf5;
      color: #047857;
    }
    .fa-fill-mode {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px;
      border-radius: 999px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
    }
    .fa-fill-mode-btn {
      border: none;
      background: transparent;
      color: #475569;
      font-size: 12px;
      font-weight: 700;
      padding: 5px 10px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
    }
    .fa-fill-mode-btn.is-active {
      background: #ffffff;
      color: #ea580c;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
    }
    .fa-size-btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 2px solid #e2e8f0;
      background: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .fa-size-btn.is-active {
      border-color: #f97316;
      background: #fff7ed;
    }
    .fa-size-dot {
      border-radius: 50%;
      background: #1e293b;
      display: block;
    }

    .fa-palette {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .fa-swatch {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 3px solid #ffffff;
      box-shadow: 0 0 0 1.5px rgba(15, 23, 42, 0.2);
      cursor: pointer;
      transition: transform 0.12s, opacity 0.15s;
      padding: 0;
    }
    .fa-swatch:hover { transform: scale(1.1); }
    .fa-swatch.is-active {
      transform: scale(1.16);
      box-shadow: 0 0 0 3px #f97316;
    }
    .fa-palette.is-dimmed .fa-swatch {
      opacity: 0.72;
    }

    /* =====================================================================
       KATEGORI-GALLERI I "🎨 GRATIS"-FANEN PÅ INDEX.HTML (2+2+2)
       ===================================================================== */
    .fa-picker-root {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 10px;
    }
    .fa-picker-header {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .fa-cat-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .fa-cat-btn {
      padding: 6px 11px;
      border-radius: 999px;
      border: 1.5px solid #fed7aa;
      background: #fff7ed;
      color: #7c2d12;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s, border-color 0.15s, color 0.15s, transform 0.1s;
    }
    .fa-cat-btn:hover {
      background: #ffedd5;
      border-color: #fb923c;
    }
    .fa-cat-btn:active { transform: scale(0.97); }
    .fa-cat-btn.is-active {
      background: linear-gradient(135deg, #f43f5e, #f97316);
      border-color: transparent;
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(249, 115, 22, 0.28);
    }
    .fa-star-summary {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      align-self: flex-start;
      padding: 4px 10px;
      border-radius: 999px;
      background: #fef9c3;
      border: 1px solid #fde047;
      color: #854d0e;
      font-size: 12px;
      font-weight: 700;
    }

    .fa-demo-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .fa-demo-card {
      position: relative;
      background: #ffffff;
      border: 1.5px solid #fed7aa;
      border-radius: 16px;
      padding: 9px;
      text-align: center;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .fa-demo-card:hover {
      transform: translateY(-2px);
      border-color: #f97316;
      box-shadow: 0 8px 20px rgba(249, 115, 22, 0.14);
    }
    .fa-demo-card.is-starred {
      border-color: #facc15;
    }
    .fa-demo-thumb-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 840 / 1188;
      border-radius: 10px;
      background: #ffffff;
      border: 1px solid #f1f5f9;
      overflow: hidden;
    }
    .fa-demo-paint-preview {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .fa-demo-thumb {
      position: relative;
      z-index: 1;
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      mix-blend-mode: multiply;
    }
    .fa-demo-thumb-composite {
      position: relative;
      z-index: 1;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .fa-demo-star-badge {
      position: absolute;
      top: 6px;
      right: 6px;
      z-index: 3;
      background: linear-gradient(135deg, #facc15, #f59e0b);
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      box-shadow: 0 3px 8px rgba(245, 158, 11, 0.4);
      line-height: 1.2;
    }
    .fa-demo-card-title {
      font-weight: 700;
      font-size: 14px;
      color: #1e293b;
      line-height: 1.2;
    }
    .fa-demo-meta {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 4px;
      line-height: 1.2;
    }
    .fa-age-pill {
      font-size: 10.5px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .fa-age-simple {
      background: #ecfdf5;
      color: #047857;
    }
    .fa-age-medium {
      background: #eff6ff;
      color: #1d4ed8;
    }
    .fa-age-detailed {
      background: #faf5ff;
      color: #7e22ce;
    }
    .fa-style-text {
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
      white-space: nowrap;
    }
    .fa-demo-card-badge {
      font-size: 11.5px;
      font-weight: 700;
      color: #ea580c;
      background: #fff7ed;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .fa-demo-card.is-starred .fa-demo-card-badge {
      color: #a16207;
      background: #fef9c3;
    }

    /* Mørk modus-tilpasning for galleriet på index.html */
    [data-theme="dark"] .fa-cat-btn {
      background: #0f172a;
      border-color: #334155;
      color: #e2e8f0;
    }
    [data-theme="dark"] .fa-cat-btn:hover {
      background: rgba(249, 115, 22, 0.18);
      border-color: #fb923c;
      color: #fdba74;
    }
    [data-theme="dark"] .fa-cat-btn.is-active {
      background: linear-gradient(135deg, #f43f5e, #f97316);
      border-color: transparent;
      color: #ffffff;
    }
    [data-theme="dark"] .fa-star-summary {
      background: rgba(250, 204, 21, 0.14);
      border-color: rgba(250, 204, 21, 0.35);
      color: #fde047;
    }
    [data-theme="dark"] .fa-demo-card {
      background: #0f172a;
      border-color: #334155;
    }
    [data-theme="dark"] .fa-demo-card:hover {
      border-color: #fb923c;
    }
    [data-theme="dark"] .fa-demo-card.is-starred {
      border-color: #facc15;
    }
    [data-theme="dark"] .fa-demo-card-title {
      color: #f8fafc;
    }
    [data-theme="dark"] .fa-age-simple {
      background: rgba(16, 185, 129, 0.18);
      color: #6ee7b7;
    }
    [data-theme="dark"] .fa-age-medium {
      background: rgba(59, 130, 246, 0.18);
      color: #93c5fd;
    }
    [data-theme="dark"] .fa-age-detailed {
      background: rgba(168, 85, 247, 0.2);
      color: #d8b4fe;
    }
    [data-theme="dark"] .fa-style-text {
      color: #94a3b8;
    }
    [data-theme="dark"] .fa-demo-card-badge {
      background: rgba(249, 115, 22, 0.18);
      color: #fdba74;
    }
    [data-theme="dark"] .fa-demo-card.is-starred .fa-demo-card-badge {
      background: rgba(250, 204, 21, 0.18);
      color: #fde047;
    }

    .fa-show-sm { display: none; }

    @media (max-width: 640px) {
      .fa-btn span.fa-hide-sm,
      .fa-tool-btn span.fa-hide-sm { display: none; }
      .fa-show-sm { display: inline; }
      .fa-tool-btn { padding: 6px 9px; font-size: 12px; gap: 4px; }
      .fa-swatch { width: 32px; height: 32px; }
      .fa-topbar { padding: 8px 10px; }
      .fa-stage { padding: 8px; }
      .fa-dock { padding: 8px 10px calc(8px + env(safe-area-inset-bottom, 0px)); gap: 8px; }
      .fa-sizes { margin-left: 0; padding-left: 6px; }
      .fa-cat-select { font-size: 12px; padding: 5px 8px; }
      .fa-demo-pill { font-size: 12px; padding: 5px 10px; }
    }
  `;

  // =========================================================================
  // 3. STATE & KJERNEFUNKSJONALITET
  // =========================================================================

  let overlay, paintCanvas, lineCanvas, paintCtx, lineCtx;
  let barrierMask = new Uint8Array(W * H);
  let regionMaskCanvas, regionMaskCtx, regionMaskImageData, regionMask32;
  let strokeCanvas, strokeCtx;
  let undoBtn, demoNavEl, catSelectEl, demoPillsEl, upsellBtn, titleBadgeEl, sizesWrap, stageEl, paperEl, zoomResetBtn, fillModeWrap, lockBtn;
  let paletteEl, confettiCanvas, confettiCtx, celebrateToastEl;
  let pickerContainer = null;

  let saveTimer = null;
  let sprayTimer = null;
  let sprayPos = { x: 0, y: 0 };
  let confettiRaf = null;
  let celebrateToastTimer = null;

  // Mellomlager for ferdiglastede demo-bilder og lagrede utkast/stjerner
  const demoImageCache = new Map();  // demoId -> HTMLImageElement | null
  const demoDraftMeta = new Map();   // demoId -> { dataUrl, thumbUrl, hasPaint, saved }

  let state = {
    isOpen: false,
    isDemo: false,
    currentCategory: CATEGORIES[0].id,
    currentDemoId: DEMOS[0].id,
    currentStorageKey: null,
    loadToken: 0,
    hasHistoryEntry: false,
    tool: 'fill', // 'fill' | 'brush' | 'spray' | 'rainbow' | 'eraser'
    fillMode: 'sharp',
    stayInside: true, // Lås pensel/spray/regnbue innenfor feltet der strøket starter
    regionLocked: false,
    color: PALETTE[0].hex,
    rainbowHue: 0,
    brushPx: BRUSH_SIZES[1].px,
    drawing: false,
    lastX: 0,
    lastY: 0,
    undoStack: [],
    onCreateOwn: null
  };

  // --- Lokal autolagring i IndexedDB (uhell-sikring + stjernestatus) ---
  const DB_NAME = 'fargeark_drafts_v1';
  const STORE_NAME = 'drafts';

  function openDraftDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function hashImageKey(str) {
    let h = 2166136261;
    const len = str.length;
    const step = Math.max(1, Math.floor(len / 400));
    for (let i = 0; i < len; i += step) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'custom:' + len + ':' + (h >>> 0).toString(36);
  }

  function detectHasPaint() {
    if (!paintCtx) return false;
    try {
      const data = paintCtx.getImageData(0, 0, W, H).data;
      let colored = 0;
      for (let i = 0; i < data.length; i += 64) {
        if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
          colored++;
          if (colored >= 20) return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function renderSmallCompositeThumb() {
    const tw = 240;
    const th = 340;
    const out = document.createElement('canvas');
    out.width = tw;
    out.height = th;
    const oCtx = out.getContext('2d');
    oCtx.fillStyle = '#ffffff';
    oCtx.fillRect(0, 0, tw, th);
    oCtx.drawImage(paintCanvas, 0, 0, tw, th);
    oCtx.globalCompositeOperation = 'multiply';
    oCtx.drawImage(lineCanvas, 0, 0, tw, th);
    oCtx.globalCompositeOperation = 'source-over';
    return out.toDataURL('image/jpeg', 0.84);
  }

  async function saveDraftNow(markSaved = false) {
    if (!state.currentStorageKey || !paintCanvas) return;
    const key = state.currentStorageKey;
    const hasPaint = detectHasPaint();
    const dataUrl = paintCanvas.toDataURL('image/png');
    const thumbUrl = hasPaint && key.startsWith('demo:') ? renderSmallCompositeThumb() : null;

    let saved = false;
    if (key.startsWith('demo:')) {
      const demoId = key.slice(5);
      const prev = demoDraftMeta.get(demoId);
      saved = hasPaint ? Boolean(markSaved || (prev && prev.saved)) : false;
      if (hasPaint) {
        demoDraftMeta.set(demoId, { dataUrl, thumbUrl, hasPaint: true, saved });
      } else {
        demoDraftMeta.delete(demoId);
      }
      updateOverlayDemoPillStars();
    }

    try {
      const db = await openDraftDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ dataUrl, thumbUrl, hasPaint, saved, updatedAt: Date.now() }, key);
    } catch (_) {
      // Ignorer stille i privat modus / hvis lagring er blokkert
    }
  }

  function scheduleDraftSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveDraftNow(false), 400);
  }

  async function restoreDraft(key, token) {
    try {
      const db = await openDraftDb();
      const record = await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (!record || !record.dataUrl) return;
      if (state.currentStorageKey !== key || (token && state.loadToken !== token)) return;

      const img = new Image();
      img.onload = () => {
        if (state.currentStorageKey !== key || (token && state.loadToken !== token)) return;
        paintCtx.drawImage(img, 0, 0, W, H);
      };
      img.src = record.dataUrl;
    } catch (_) {
      // Ignorer stille
    }
  }

  async function loadAllDemoDrafts() {
    try {
      const db = await openDraftDb();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).openCursor();
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          if (!cursor) return resolve();
          const key = String(cursor.key || '');
          if (key.startsWith('demo:')) {
            const demoId = key.slice(5);
            const val = cursor.value || {};
            const hasPaint = typeof val.hasPaint === 'boolean' ? val.hasPaint : Boolean(val.dataUrl);
            if (hasPaint && val.dataUrl) {
              demoDraftMeta.set(demoId, {
                dataUrl: val.dataUrl,
                thumbUrl: val.thumbUrl || null,
                hasPaint: true,
                saved: Boolean(val.saved)
              });
            } else {
              demoDraftMeta.delete(demoId);
            }
          }
          cursor.continue();
        };
        req.onerror = () => resolve();
      });
    } catch (_) {
      // Ignorer stille
    }
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function updatePaletteUI() {
    if (!paletteEl) return;
    const usesSolidColor = state.tool !== 'eraser' && state.tool !== 'rainbow';
    paletteEl.classList.toggle('is-dimmed', !usesSolidColor);
    paletteEl.querySelectorAll('.fa-swatch').forEach((sw) => {
      sw.classList.toggle('is-active', usesSolidColor && sw.dataset.hex === state.color);
    });
  }

  function updateLockBtnUI() {
    if (!lockBtn) return;
    lockBtn.classList.toggle('is-active', state.stayInside);
    lockBtn.setAttribute('aria-pressed', state.stayInside ? 'true' : 'false');
    lockBtn.textContent = state.stayInside ? '🔒 Innenfor' : '🔓 Fri';
  }

  function loadDemoImage(demo) {
    return new Promise((resolve) => {
      if (demoImageCache.has(demo.id)) {
        return resolve(demoImageCache.get(demo.id));
      }
      const img = new Image();
      if (/^https?:\/\//i.test(demo.src)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        demoImageCache.set(demo.id, img);
        resolve(img);
      };
      img.onerror = () => {
        demoImageCache.set(demo.id, null);
        resolve(null);
      };
      img.src = demo.src;
    });
  }

  function updateOverlayDemoPillStars() {
    if (!demoPillsEl) return;
    demoPillsEl.querySelectorAll('.fa-demo-pill').forEach((pill) => {
      const demo = DEMOS.find((d) => d.id === pill.dataset.demoId);
      if (!demo) return;
      const meta = demoDraftMeta.get(demo.id);
      pill.textContent = meta && meta.hasPaint ? `⭐ ${demo.title}` : demo.title;
    });
  }

  function renderOverlayCategoryPills(categoryId) {
    if (!demoPillsEl) return;
    demoPillsEl.innerHTML = '';
    if (catSelectEl) catSelectEl.value = categoryId;

    const list = DEMOS.filter((d) => d.category === categoryId);
    list.forEach((demo) => {
      if (demoImageCache.has(demo.id) && demoImageCache.get(demo.id) === null) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fa-demo-pill' + (demo.id === state.currentDemoId ? ' is-active' : '');
      btn.dataset.demoId = demo.id;
      const meta = demoDraftMeta.get(demo.id);
      btn.textContent = meta && meta.hasPaint ? `⭐ ${demo.title}` : demo.title;
      btn.addEventListener('click', () => loadDemo(demo.id));
      demoPillsEl.appendChild(btn);
    });
  }

  function ensureMounted() {
    if (overlay) return;

    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    overlay = document.createElement('div');
    overlay.className = 'fa-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Digital fargelegging');

    overlay.innerHTML = `
      <div class="fa-topbar">
        <div class="fa-topbar-left">
          <button type="button" class="fa-btn" id="fa-close-btn">← <span class="fa-hide-sm">Tilbake</span></button>
          <span id="fa-title-badge" style="font-weight:700;font-size:15px;display:none;"></span>
          <div class="fa-demo-nav" id="fa-demo-nav">
            <select id="fa-cat-select" class="fa-cat-select" aria-label="Velg kategori"></select>
            <div class="fa-demo-pills" id="fa-demo-pills"></div>
          </div>
        </div>
        <div class="fa-topbar-right">
          <button type="button" class="fa-btn fa-btn-upsell" id="fa-zoom-reset-btn" style="display:none;">🔍 Full</button>
          <button type="button" class="fa-btn fa-btn-upsell" id="fa-upsell-btn">✨ Lag eget ark</button>
          <button type="button" class="fa-btn" id="fa-undo-btn" disabled>↩ <span class="fa-hide-sm">Angre</span></button>
          <button type="button" class="fa-btn" id="fa-clear-btn">🗑 <span class="fa-hide-sm">Tøm</span></button>
          <button type="button" class="fa-btn" id="fa-print-btn">🖨 <span class="fa-hide-sm">Skriv ut</span></button>
          <button type="button" class="fa-btn fa-btn-primary" id="fa-save-btn">⬇ Lagre</button>
        </div>
      </div>

      <div class="fa-stage">
        <div class="fa-paper">
          <canvas id="fa-paint-canvas" width="${W}" height="${H}"></canvas>
          <canvas id="fa-line-canvas" width="${W}" height="${H}"></canvas>
        </div>
        <div id="fa-celebrate-toast" class="fa-celebrate-toast" aria-live="polite"></div>
      </div>

      <canvas id="fa-confetti-canvas" class="fa-confetti-canvas"></canvas>

      <div class="fa-dock">
        <div class="fa-tools-row">
          <button type="button" class="fa-tool-btn is-active" data-tool="fill">🪣 Fyll</button>
          <button type="button" class="fa-tool-btn" data-tool="brush">🖌️ Pensel</button>
          <button type="button" class="fa-tool-btn" data-tool="spray">💨 Spray</button>
          <button type="button" class="fa-tool-btn" data-tool="rainbow">🌈 Regnbue</button>
          <button type="button" class="fa-tool-btn" data-tool="eraser">🧽 <span class="fa-hide-sm">Viskelær</span><span class="fa-show-sm">Visk</span></button>
          <div class="fa-sizes" id="fa-sizes" style="display:none;"></div>
          <button type="button" class="fa-lock-btn is-active" id="fa-lock-btn" style="display:none;" aria-pressed="true" title="Hold fargen innenfor strekene i feltet der du starter">🔒 Innenfor</button>
          <div class="fa-fill-mode" id="fa-fill-mode" role="group" aria-label="Fyll-presisjon">
            <button type="button" class="fa-fill-mode-btn is-active" data-fill-mode="sharp" title="Høy presisjon – best for ferdige ark og rene strektegninger">🎯 Skarp</button>
            <button type="button" class="fa-fill-mode-btn" data-fill-mode="seal" title="Tetter små åpninger – best for foto-ark med tynne linjer">🛡️ Tett</button>
          </div>
        </div>
        <div class="fa-palette" id="fa-palette"></div>
      </div>
    `;

    document.body.appendChild(overlay);

    paintCanvas = overlay.querySelector('#fa-paint-canvas');
    lineCanvas = overlay.querySelector('#fa-line-canvas');
    paintCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
    lineCtx = lineCanvas.getContext('2d', { willReadFrequently: true });

    // Usynlige hjelpe-canvaser for lynrask "🔒 Innenfor"-klipping
    regionMaskCanvas = document.createElement('canvas');
    regionMaskCanvas.width = W;
    regionMaskCanvas.height = H;
    regionMaskCtx = regionMaskCanvas.getContext('2d');
    regionMaskImageData = regionMaskCtx.createImageData(W, H);
    regionMask32 = new Uint32Array(regionMaskImageData.data.buffer);

    strokeCanvas = document.createElement('canvas');
    strokeCanvas.width = W;
    strokeCanvas.height = H;
    strokeCtx = strokeCanvas.getContext('2d');

    undoBtn = overlay.querySelector('#fa-undo-btn');
    demoNavEl = overlay.querySelector('#fa-demo-nav');
    catSelectEl = overlay.querySelector('#fa-cat-select');
    demoPillsEl = overlay.querySelector('#fa-demo-pills');
    upsellBtn = overlay.querySelector('#fa-upsell-btn');
    titleBadgeEl = overlay.querySelector('#fa-title-badge');
    sizesWrap = overlay.querySelector('#fa-sizes');
    fillModeWrap = overlay.querySelector('#fa-fill-mode');
    lockBtn = overlay.querySelector('#fa-lock-btn');
    paletteEl = overlay.querySelector('#fa-palette');
    confettiCanvas = overlay.querySelector('#fa-confetti-canvas');
    confettiCtx = confettiCanvas.getContext('2d');
    celebrateToastEl = overlay.querySelector('#fa-celebrate-toast');

    // Kategorivelger i fullskjerm-toppmenyen
    CATEGORIES.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = cat.label;
      catSelectEl.appendChild(opt);
    });
    catSelectEl.addEventListener('change', () => {
      const catId = catSelectEl.value;
      state.currentCategory = catId;
      const firstInCat = DEMOS.find((d) => d.category === catId && demoImageCache.get(d.id) !== null)
        || DEMOS.find((d) => d.category === catId);
      if (firstInCat) loadDemo(firstInCat.id);
    });

    fillModeWrap.querySelectorAll('[data-fill-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setFillMode(btn.dataset.fillMode));
    });

    lockBtn.addEventListener('click', () => {
      state.stayInside = !state.stayInside;
      updateLockBtnUI();
    });
    updateLockBtnUI();

    stageEl = overlay.querySelector('.fa-stage');
    paperEl = overlay.querySelector('.fa-paper');
    zoomResetBtn = overlay.querySelector('#fa-zoom-reset-btn');
    zoomResetBtn.addEventListener('click', resetZoom);
    stageEl.addEventListener('wheel', onWheelZoom, { passive: false });

    // Penselstørrelser
    BRUSH_SIZES.forEach((sz, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fa-size-btn' + (idx === 1 ? ' is-active' : '');
      btn.title = sz.label;
      btn.innerHTML = `<span class="fa-size-dot" style="width:${sz.dot}px;height:${sz.dot}px;"></span>`;
      btn.addEventListener('click', () => {
        state.brushPx = sz.px;
        sizesWrap.querySelectorAll('.fa-size-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
      sizesWrap.appendChild(btn);
    });

    // Fargepalett
    PALETTE.forEach((c, idx) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'fa-swatch' + (idx === 0 ? ' is-active' : '');
      sw.dataset.hex = c.hex;
      sw.style.background = c.hex;
      sw.title = c.name;
      sw.setAttribute('aria-label', c.name);
      sw.addEventListener('click', () => {
        state.color = c.hex;
        if (state.tool === 'eraser' || state.tool === 'rainbow') {
          setTool('brush');
        }
        updatePaletteUI();
      });
      paletteEl.appendChild(sw);
    });

    // Verktøyknapper
    overlay.querySelectorAll('.fa-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTool(btn.dataset.tool));
    });

    // Toppknapper
    overlay.querySelector('#fa-close-btn').addEventListener('click', close);
    undoBtn.addEventListener('click', undo);
    overlay.querySelector('#fa-clear-btn').addEventListener('click', clearPaint);
    overlay.querySelector('#fa-save-btn').addEventListener('click', saveImage);
    overlay.querySelector('#fa-print-btn').addEventListener('click', printImage);
    upsellBtn.addEventListener('click', handleUpsell);

    // Pointer-hendelser på canvas
    paintCanvas.addEventListener('pointerdown', onPointerDown);
    paintCanvas.addEventListener('pointermove', onPointerMove);
    paintCanvas.addEventListener('pointerup', onPointerUp);
    paintCanvas.addEventListener('pointercancel', onPointerUp);

    // Tastatursnarveier
    window.addEventListener('keydown', (e) => {
      if (state.isOpen && e.key === 'Escape') close();
      if (state.isOpen && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    });
  }

  function setTool(tool) {
    stopSpray();
    state.regionLocked = false;
    state.tool = tool;
    overlay.querySelectorAll('.fa-tool-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.tool === tool);
    });
    sizesWrap.style.display = tool === 'fill' ? 'none' : 'inline-flex';
    if (fillModeWrap) {
      fillModeWrap.style.display = tool === 'fill' ? 'inline-flex' : 'none';
    }
    if (lockBtn) {
      const supportsLock = tool === 'brush' || tool === 'spray' || tool === 'rainbow';
      lockBtn.style.display = supportsLock ? 'inline-flex' : 'none';
    }
    updatePaletteUI();
  }

  function setFillMode(mode) {
    state.fillMode = mode === 'seal' ? 'seal' : 'sharp';
    if (fillModeWrap) {
      fillModeWrap.querySelectorAll('[data-fill-mode]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.fillMode === state.fillMode);
      });
    }
    if (lineCtx) {
      if (state.fillMode === 'seal') {
        buildBarrierMask(2, 215);
      } else {
        buildBarrierMask(0, 185);
      }
    }
  }

  function resetPaintLayer() {
    paintCtx.fillStyle = '#ffffff';
    paintCtx.fillRect(0, 0, W, H);
    state.undoStack = [];
    updateUndoBtn();
  }

  function pushUndo() {
    state.undoStack.push(paintCtx.getImageData(0, 0, W, H));
    if (state.undoStack.length > MAX_UNDO) {
      state.undoStack.shift();
    }
    updateUndoBtn();
  }

  function undo() {
    if (!state.undoStack.length) return;
    const prev = state.undoStack.pop();
    paintCtx.putImageData(prev, 0, 0);
    updateUndoBtn();
    scheduleDraftSave();
  }

  function clearPaint() {
    pushUndo(); // Gjør "Tøm" mulig å angre!
    paintCtx.fillStyle = '#ffffff';
    paintCtx.fillRect(0, 0, W, H);
    scheduleDraftSave();
  }

  function updateUndoBtn() {
    if (undoBtn) undoBtn.disabled = state.undoStack.length === 0;
  }

  function getCanvasCoords(e) {
    const rect = paintCanvas.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * W),
      y: Math.round(((e.clientY - rect.top) / rect.height) * H)
    };
  }

  // --- Felt-lås ("🔒 Innenfor") for pensel, spray og regnbue ---
  function findNearestOpenPixel(startX, startY, maxRadius = 10) {
    if (!barrierMask[startY * W + startX]) return { x: startX, y: startY };
    for (let r = 1; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        const ny = startY + dy;
        if (ny < 0 || ny >= H) continue;
        const row = ny * W;
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = startX + dx;
          if (nx < 0 || nx >= W) continue;
          if (!barrierMask[row + nx]) return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  function buildRegionMask(startX, startY) {
    const seed = findNearestOpenPixel(startX, startY, 10);
    if (!seed) return false;

    regionMask32.fill(0);
    const visited = new Uint8Array(W * H);
    const bleedR = state.fillMode === 'seal' ? 2 : 1;

    function bleedToMask(cx, cy) {
      const y0 = Math.max(0, cy - bleedR);
      const y1 = Math.min(H - 1, cy + bleedR);
      const x0 = Math.max(0, cx - bleedR);
      const x1 = Math.min(W - 1, cx + bleedR);
      for (let ny = y0; ny <= y1; ny++) {
        const nrow = ny * W;
        for (let nx = x0; nx <= x1; nx++) {
          const npos = nrow + nx;
          if (barrierMask[npos]) regionMask32[npos] = 0xffffffff;
        }
      }
    }

    const stack = [seed.x, seed.y];
    while (stack.length > 0) {
      const y = stack.pop();
      const x = stack.pop();
      const row = y * W;
      if (visited[row + x] || barrierMask[row + x]) continue;

      let lx = x;
      while (lx >= 0 && !visited[row + lx] && !barrierMask[row + lx]) lx--;
      if (lx >= 0 && barrierMask[row + lx]) bleedToMask(lx, y);
      lx++;

      let rx = x;
      while (rx < W && !visited[row + rx] && !barrierMask[row + rx]) rx++;
      if (rx < W && barrierMask[row + rx]) bleedToMask(rx, y);
      rx--;

      let spanAbove = false;
      let spanBelow = false;

      for (let cx = lx; cx <= rx; cx++) {
        const pos = row + cx;
        visited[pos] = 1;
        regionMask32[pos] = 0xffffffff;

        if (y > 0) {
          const upPos = pos - W;
          if (!visited[upPos] && !barrierMask[upPos]) {
            if (!spanAbove) {
              stack.push(cx, y - 1);
              spanAbove = true;
            }
          } else {
            spanAbove = false;
            if (barrierMask[upPos]) bleedToMask(cx, y - 1);
          }
        }

        if (y < H - 1) {
          const dnPos = pos + W;
          if (!visited[dnPos] && !barrierMask[dnPos]) {
            if (!spanBelow) {
              stack.push(cx, y + 1);
              spanBelow = true;
            }
          } else {
            spanBelow = false;
            if (barrierMask[dnPos]) bleedToMask(cx, y + 1);
          }
        }
      }
    }

    regionMaskCtx.putImageData(regionMaskImageData, 0, 0);
    return true;
  }

  function drawWithOptionalLock(minX, minY, maxX, maxY, pad, drawFn) {
    if (!state.regionLocked) {
      drawFn(paintCtx);
      return;
    }

    const rx0 = Math.max(0, Math.floor(minX - pad));
    const ry0 = Math.max(0, Math.floor(minY - pad));
    const rx1 = Math.min(W, Math.ceil(maxX + pad));
    const ry1 = Math.min(H, Math.ceil(maxY + pad));
    const bw = rx1 - rx0;
    const bh = ry1 - ry0;
    if (bw <= 0 || bh <= 0) return;

    strokeCtx.clearRect(rx0, ry0, bw, bh);
    drawFn(strokeCtx);
    strokeCtx.save();
    strokeCtx.globalCompositeOperation = 'destination-in';
    strokeCtx.drawImage(regionMaskCanvas, rx0, ry0, bw, bh, rx0, ry0, bw, bh);
    strokeCtx.restore();
    paintCtx.drawImage(strokeCanvas, rx0, ry0, bw, bh, rx0, ry0, bw, bh);
    strokeCtx.clearRect(rx0, ry0, bw, bh);
  }

  // --- Sprayboks & Regnbuepensel ---
  function drawSprayDots(ctx, cx, cy, densityMultiplier = 1) {
    const radius = state.brushPx * 1.45;
    const baseDots = Math.max(18, Math.round(state.brushPx * 1.65 * densityMultiplier));
    const [r, g, b] = hexToRgb(state.color);

    ctx.save();
    for (let i = 0; i < baseDots; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = radius * Math.pow(Math.random(), 0.72);
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;
      const dotR = 1.1 + Math.random() * (state.brushPx > 30 ? 2.4 : 1.7);
      const alpha = (0.38 + Math.random() * 0.55) * (1 - (dist / radius) * 0.35);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSprayCloud(cx, cy, densityMultiplier = 1) {
    const pad = state.brushPx * 1.45 + 6;
    drawWithOptionalLock(cx, cy, cx, cy, pad, (ctx) => {
      drawSprayDots(ctx, cx, cy, densityMultiplier);
    });
  }

  function drawSpraySegment(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const step = Math.max(6, state.brushPx * 0.55);
    const steps = Math.max(1, Math.ceil(dist / step));
    const pad = state.brushPx * 1.45 + 6;

    drawWithOptionalLock(
      Math.min(x0, x1),
      Math.min(y0, y1),
      Math.max(x0, x1),
      Math.max(y0, y1),
      pad,
      (ctx) => {
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          drawSprayDots(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.6);
        }
      }
    );
  }

  function startSpray(x, y) {
    stopSpray();
    sprayPos = { x, y };
    drawSprayCloud(x, y, 1);
    sprayTimer = setInterval(() => {
      if (state.drawing && state.tool === 'spray') {
        drawSprayCloud(sprayPos.x, sprayPos.y, 0.75);
      }
    }, 45);
  }

  function stopSpray() {
    if (sprayTimer) {
      clearInterval(sprayTimer);
      sprayTimer = null;
    }
  }

  function drawRainbowDot(x, y) {
    const r = state.brushPx / 2;
    drawWithOptionalLock(x, y, x, y, r + 4, (ctx) => {
      ctx.fillStyle = `hsl(${Math.round(state.rainbowHue)}, 92%, 55%)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    state.rainbowHue = (state.rainbowHue + 16) % 360;
  }

  function drawRainbowSegment(x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5) return;

    const step = Math.max(2, state.brushPx * 0.2);
    const steps = Math.ceil(dist / step);
    const r = state.brushPx / 2;

    drawWithOptionalLock(
      Math.min(x0, x1),
      Math.min(y0, y1),
      Math.max(x0, x1),
      Math.max(y0, y1),
      r + 4,
      (ctx) => {
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const px = x0 + dx * t;
          const py = y0 + dy * t;
          state.rainbowHue = (state.rainbowHue + (dist / steps) * 0.55) % 360;
          ctx.fillStyle = `hsl(${Math.round(state.rainbowHue)}, 92%, 55%)`;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    );
  }

  // --- Konfetti-feiring ved lagring ---
  function stopConfetti() {
    if (confettiRaf) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = null;
    }
    if (confettiCtx && confettiCanvas) {
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  function showCelebrateToast(message) {
    if (!celebrateToastEl) return;
    celebrateToastEl.textContent = message;
    celebrateToastEl.classList.add('is-visible');
    clearTimeout(celebrateToastTimer);
    celebrateToastTimer = setTimeout(() => {
      celebrateToastEl.classList.remove('is-visible');
    }, 2600);
  }

  function launchConfetti() {
    showCelebrateToast('🎉 Flott jobbet! Kunstverket er lagret!');

    if (!confettiCanvas || !confettiCtx) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    stopConfetti();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = overlay.clientWidth || window.innerWidth;
    const vh = overlay.clientHeight || window.innerHeight;
    confettiCanvas.width = Math.round(vw * dpr);
    confettiCanvas.height = Math.round(vh * dpr);
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#f43f5e', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
    const pieces = [];
    const count = 115;

    for (let i = 0; i < count; i++) {
      const fromLeft = i % 3 === 0;
      const fromRight = i % 3 === 1;
      const startX = fromLeft
        ? vw * 0.15 + Math.random() * (vw * 0.2)
        : fromRight
          ? vw * 0.65 + Math.random() * (vw * 0.2)
          : vw * 0.3 + Math.random() * (vw * 0.4);
      const startY = -10 - Math.random() * 80;

      pieces.push({
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 8,
        vy: 2.5 + Math.random() * 5.5,
        size: 6 + Math.random() * 7,
        color: colors[i % colors.length],
        shape: i % 4 === 0 ? 'circle' : 'rect',
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 0.08 + Math.random() * 0.12
      });
    }

    const startTime = performance.now();
    const duration = 2800;

    function tick(now) {
      const elapsed = now - startTime;
      if (elapsed >= duration || !state.isOpen) {
        stopConfetti();
        return;
      }

      confettiCtx.clearRect(0, 0, vw, vh);
      const fade = elapsed > duration - 700 ? Math.max(0, (duration - elapsed) / 700) : 1;

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        p.vy += 0.16;
        p.vx *= 0.99;
        p.x += p.vx + Math.sin(p.tilt) * 0.9;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;

        if (p.y > vh + 30) continue;

        confettiCtx.save();
        confettiCtx.globalAlpha = fade;
        confettiCtx.translate(p.x, p.y);
        confettiCtx.rotate(p.rot);
        confettiCtx.scale(1, Math.cos(p.tilt));
        confettiCtx.fillStyle = p.color;

        if (p.shape === 'circle') {
          confettiCtx.beginPath();
          confettiCtx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          confettiCtx.fill();
        } else {
          confettiCtx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        }
        confettiCtx.restore();
      }

      confettiRaf = requestAnimationFrame(tick);
    }

    confettiRaf = requestAnimationFrame(tick);
  }

  // --- Zoom & panorering (to-finger på mobil + musehjul på PC) ---
  const activePointers = new Map();
  let zoom = { scale: 1, panX: 0, panY: 0 };
  let pinch = { active: false, startDist: 0, startScale: 1, startPanX: 0, startPanY: 0, startMidX: 0, startMidY: 0 };
  let tapStart = null;
  let blockUntilAllUp = false;

  function applyTransform() {
    if (!paperEl) return;
    if (zoom.scale <= 1.02) {
      zoom.scale = 1;
      zoom.panX = 0;
      zoom.panY = 0;
    } else {
      const maxPanX = (paperEl.offsetWidth * (zoom.scale - 1)) / 2 + 80;
      const maxPanY = (paperEl.offsetHeight * (zoom.scale - 1)) / 2 + 80;
      zoom.panX = Math.max(-maxPanX, Math.min(maxPanX, zoom.panX));
      zoom.panY = Math.max(-maxPanY, Math.min(maxPanY, zoom.panY));
    }

    paperEl.style.transform = zoom.scale === 1
      ? ''
      : `translate(${zoom.panX}px, ${zoom.panY}px) scale(${zoom.scale})`;

    if (zoomResetBtn) {
      zoomResetBtn.style.display = zoom.scale > 1.02 ? 'inline-flex' : 'none';
      zoomResetBtn.textContent = `🔍 Full (${Math.round(zoom.scale * 100)}%)`;
    }
  }

  function resetZoom() {
    zoom = { scale: 1, panX: 0, panY: 0 };
    applyTransform();
  }

  function onWheelZoom(e) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nextScale = Math.max(1, Math.min(4, zoom.scale * factor));
    const rect = stageEl.getBoundingClientRect();
    const cx = e.clientX - (rect.left + rect.width / 2);
    const cy = e.clientY - (rect.top + rect.height / 2);
    const ratio = nextScale / zoom.scale;

    zoom.panX = zoom.panX * ratio + cx * (1 - ratio);
    zoom.panY = zoom.panY * ratio + cy * (1 - ratio);
    zoom.scale = nextScale;
    applyTransform();
  }

  function startPinchGesture() {
    const pts = Array.from(activePointers.values());
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    pinch = {
      active: true,
      startDist: Math.hypot(dx, dy) || 1,
      startScale: zoom.scale,
      startPanX: zoom.panX,
      startPanY: zoom.panY,
      startMidX: (pts[0].x + pts[1].x) / 2,
      startMidY: (pts[0].y + pts[1].y) / 2
    };
  }

  function onPointerDown(e) {
    e.preventDefault();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { paintCanvas.setPointerCapture(e.pointerId); } catch (_) {}

    if (activePointers.size === 2) {
      stopSpray();
      state.regionLocked = false;
      if (state.drawing) {
        state.drawing = false;
        undo();
      }
      tapStart = null;
      blockUntilAllUp = true;
      startPinchGesture();
      return;
    }

    if (activePointers.size > 2 || blockUntilAllUp) return;

    const { x, y } = getCanvasCoords(e);
    if (x < 0 || x >= W || y < 0 || y >= H) return;

    if (state.tool === 'fill') {
      tapStart = { id: e.pointerId, clientX: e.clientX, clientY: e.clientY, x, y, moved: false };
      return;
    }

    if (state.tool !== 'eraser' && state.stayInside) {
      const ok = buildRegionMask(x, y);
      if (!ok) return;
      state.regionLocked = true;
    } else {
      state.regionLocked = false;
    }

    pushUndo();
    state.drawing = true;
    state.lastX = x;
    state.lastY = y;

    if (state.tool === 'spray') {
      startSpray(x, y);
      return;
    }

    if (state.tool === 'rainbow') {
      drawRainbowDot(x, y);
      return;
    }

    const drawColor = state.tool === 'eraser' ? '#ffffff' : state.color;
    const r = state.brushPx / 2;
    drawWithOptionalLock(x, y, x, y, r + 4, (ctx) => {
      ctx.fillStyle = drawColor;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function onPointerMove(e) {
    if (!activePointers.has(e.pointerId)) return;
    e.preventDefault();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinch.active && activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      const nextScale = Math.max(1, Math.min(4, pinch.startScale * (dist / pinch.startDist)));
      const ratio = nextScale / pinch.startScale;
      const rect = stageEl.getBoundingClientRect();
      const stageCX = rect.left + rect.width / 2;
      const stageCY = rect.top + rect.height / 2;

      zoom.scale = nextScale;
      zoom.panX = pinch.startPanX * ratio + (midX - stageCX) - (pinch.startMidX - stageCX) * ratio;
      zoom.panY = pinch.startPanY * ratio + (midY - stageCY) - (pinch.startMidY - stageCY) * ratio;
      applyTransform();
      return;
    }

    if (tapStart && tapStart.id === e.pointerId) {
      if (Math.hypot(e.clientX - tapStart.clientX, e.clientY - tapStart.clientY) > 10) {
        tapStart.moved = true;
      }
      return;
    }

    if (!state.drawing) return;
    const { x, y } = getCanvasCoords(e);

    if (state.tool === 'spray') {
      sprayPos = { x, y };
      drawSpraySegment(state.lastX, state.lastY, x, y);
      state.lastX = x;
      state.lastY = y;
      return;
    }

    if (state.tool === 'rainbow') {
      drawRainbowSegment(state.lastX, state.lastY, x, y);
      state.lastX = x;
      state.lastY = y;
      return;
    }

    const drawColor = state.tool === 'eraser' ? '#ffffff' : state.color;
    const r = state.brushPx / 2;
    drawWithOptionalLock(
      Math.min(state.lastX, x),
      Math.min(state.lastY, y),
      Math.max(state.lastX, x),
      Math.max(state.lastY, y),
      r + 4,
      (ctx) => {
        ctx.strokeStyle = drawColor;
        ctx.lineWidth = state.brushPx;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(state.lastX, state.lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    );

    state.lastX = x;
    state.lastY = y;
  }

  function onPointerUp(e) {
    activePointers.delete(e.pointerId);
    try { paintCanvas.releasePointerCapture(e.pointerId); } catch (_) {}

    if (activePointers.size < 2) {
      pinch.active = false;
    }

    stopSpray();
    state.regionLocked = false;

    if (tapStart && tapStart.id === e.pointerId) {
      const tap = tapStart;
      tapStart = null;
      if (!tap.moved && !blockUntilAllUp) {
        pushUndo();
        floodFill(tap.x, tap.y, state.color);
        scheduleDraftSave();
      }
    }

    if (state.drawing) {
      state.drawing = false;
      scheduleDraftSave();
    }

    if (activePointers.size === 0) {
      blockUntilAllUp = false;
    }
  }

  // =========================================================================
  // 4. USYNLIG TETTE-MASKE & HURTIG BØTTEFYLL
  // =========================================================================

  function buildBarrierMask(closeRadius = 0, threshold = 185) {
    const lineImg = lineCtx.getImageData(0, 0, W, H);
    const lData = lineImg.data;
    const raw = new Uint8Array(W * H);

    for (let i = 0; i < W * H; i++) {
      const off = i * 4;
      const lum = lData[off] * 0.299 + lData[off + 1] * 0.587 + lData[off + 2] * 0.114;
      if (lum < threshold) raw[i] = 1;
    }

    if (closeRadius <= 0) {
      barrierMask = raw;
      return;
    }

    const dTemp = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if (!raw[row + x]) continue;
        const x0 = Math.max(0, x - closeRadius);
        const x1 = Math.min(W - 1, x + closeRadius);
        for (let nx = x0; nx <= x1; nx++) dTemp[row + nx] = 1;
      }
    }

    const dilated = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if (!dTemp[row + x]) continue;
        const y0 = Math.max(0, y - closeRadius);
        const y1 = Math.min(H - 1, y + closeRadius);
        for (let ny = y0; ny <= y1; ny++) dilated[ny * W + x] = 1;
      }
    }

    const eTemp = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if (!dilated[row + x]) continue;
        let allSet = 1;
        const x0 = Math.max(0, x - closeRadius);
        const x1 = Math.min(W - 1, x + closeRadius);
        for (let nx = x0; nx <= x1; nx++) {
          if (!dilated[row + nx]) { allSet = 0; break; }
        }
        eTemp[row + x] = allSet;
      }
    }

    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const row = y * W;
      const y0 = Math.max(0, y - closeRadius);
      const y1 = Math.min(H - 1, y + closeRadius);
      for (let x = 0; x < W; x++) {
        if (raw[row + x]) {
          out[row + x] = 1;
          continue;
        }
        if (!eTemp[row + x]) continue;
        let allSet = 1;
        for (let ny = y0; ny <= y1; ny++) {
          if (!eTemp[ny * W + x]) { allSet = 0; break; }
        }
        if (allSet) out[row + x] = 1;
      }
    }

    barrierMask = out;
  }

  function floodFill(startX, startY, hexColor) {
    const paintImg = paintCtx.getImageData(0, 0, W, H);
    const pData = paintImg.data;

    const [fr, fg, fb] = hexToRgb(hexColor);
    const startPos = startY * W + startX;

    if (barrierMask[startPos]) return;

    const startOffset = startPos * 4;
    const tr = pData[startOffset];
    const tg = pData[startOffset + 1];
    const tb = pData[startOffset + 2];

    if (Math.abs(tr - fr) < 4 && Math.abs(tg - fg) < 4 && Math.abs(tb - fb) < 4) {
      return;
    }

    const tol = 32;
    const visited = new Uint8Array(W * H);
    const bleedR = state.fillMode === 'seal' ? 2 : 1;

    function matches(pos) {
      if (visited[pos] || barrierMask[pos]) return false;
      const off = pos * 4;
      return (
        Math.abs(pData[off] - tr) <= tol &&
        Math.abs(pData[off + 1] - tg) <= tol &&
        Math.abs(pData[off + 2] - tb) <= tol
      );
    }

    function paintPixel(pos) {
      const off = pos * 4;
      pData[off] = fr;
      pData[off + 1] = fg;
      pData[off + 2] = fb;
      pData[off + 3] = 255;
    }

    function bleedBarrier(cx, cy) {
      const y0 = Math.max(0, cy - bleedR);
      const y1 = Math.min(H - 1, cy + bleedR);
      const x0 = Math.max(0, cx - bleedR);
      const x1 = Math.min(W - 1, cx + bleedR);
      for (let ny = y0; ny <= y1; ny++) {
        const nrow = ny * W;
        for (let nx = x0; nx <= x1; nx++) {
          const npos = nrow + nx;
          if (barrierMask[npos]) paintPixel(npos);
        }
      }
    }

    const stack = [startX, startY];
    while (stack.length > 0) {
      const y = stack.pop();
      const x = stack.pop();

      let lx = x;
      const row = y * W;
      while (lx >= 0 && matches(row + lx)) lx--;
      bleedBarrier(lx, y);
      lx++;

      let rx = x;
      while (rx < W && matches(row + rx)) rx++;
      bleedBarrier(rx, y);
      rx--;

      let spanAbove = false;
      let spanBelow = false;

      for (let cx = lx; cx <= rx; cx++) {
        const pos = row + cx;
        visited[pos] = 1;
        paintPixel(pos);

        if (y > 0) {
          const upPos = pos - W;
          if (matches(upPos)) {
            if (!spanAbove) {
              stack.push(cx, y - 1);
              spanAbove = true;
            }
          } else {
            spanAbove = false;
            bleedBarrier(cx, y - 1);
          }
        }

        if (y < H - 1) {
          const dnPos = pos + W;
          if (matches(dnPos)) {
            if (!spanBelow) {
              stack.push(cx, y + 1);
              spanBelow = true;
            }
          } else {
            spanBelow = false;
            bleedBarrier(cx, y + 1);
          }
        }
      }
    }

    paintCtx.putImageData(paintImg, 0, 0);
  }

  // =========================================================================
  // 5. LASTING AV MOTIV (/demos/ PNG ELLER BRUKERGENERERT BILDE)
  // =========================================================================

  function renderImageToLineCanvas(img) {
    lineCtx.fillStyle = '#ffffff';
    lineCtx.fillRect(0, 0, W, H);

    // 1. Auto-crop: finn og klipp bort unødvendig hvit marg
    const iw = img.width;
    const ih = img.height;
    const tmp = document.createElement('canvas');
    tmp.width = iw;
    tmp.height = ih;
    const tCtx = tmp.getContext('2d', { willReadFrequently: true });
    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, iw, ih);
    tCtx.drawImage(img, 0, 0);

    let sx = 0, sy = 0, sw = iw, sh = ih;

    try {
      const data = tCtx.getImageData(0, 0, iw, ih).data;
      let minX = iw, minY = ih, maxX = -1, maxY = -1;

      for (let y = 0; y < ih; y++) {
        const row = y * iw * 4;
        for (let x = 0; x < iw; x++) {
          const off = row + x * 4;
          const lum = data[off] * 0.299 + data[off + 1] * 0.587 + data[off + 2] * 0.114;
          if (lum < 225) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX - minX > 20 && maxY - minY > 20) {
        sx = minX;
        sy = minY;
        sw = maxX - minX + 1;
        sh = maxY - minY + 1;
      }
    } catch (_) {
      // Fallback til hele bildet ved CORS-restriksjon
    }

    // 2. Skaler motivet pent opp med liten luftmarg
    const padX = 24;
    const padTop = 24;
    const padBottom = 38;
    const maxW = W - padX * 2;
    const maxH = H - padTop - padBottom;
    const scale = Math.min(maxW / sw, maxH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (W - dw) / 2;
    const dy = padTop + (maxH - dh) / 2;

    lineCtx.drawImage(tmp, sx, sy, sw, sh, dx, dy, dw, dh);

    // 3. Rens nesten-hvite piksler til ren hvit for sylskarp multiply
    try {
      const imgData = lineCtx.getImageData(0, 0, W, H);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        if (lum > 235) {
          d[i] = d[i + 1] = d[i + 2] = 255;
        }
      }
      lineCtx.putImageData(imgData, 0, 0);
    } catch (_) {}
  }

  function loadDemo(demoId) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      saveDraftNow(false);
    }

    const demo = DEMOS.find((d) => d.id === demoId) || DEMOS[0];
    const token = ++state.loadToken;
    state.isDemo = true;
    state.currentDemoId = demo.id;
    state.currentCategory = demo.category;

    demoNavEl.style.display = 'flex';
    titleBadgeEl.style.display = 'none';
    upsellBtn.style.display = 'inline-flex';

    renderOverlayCategoryPills(demo.category);
    resetPaintLayer();
    resetZoom();
    lineCtx.fillStyle = '#ffffff';
    lineCtx.fillRect(0, 0, W, H);

    state.currentStorageKey = 'demo:' + demo.id;

    loadDemoImage(demo).then((img) => {
      if (state.loadToken !== token) return;
      if (!img) {
        const fallback = DEMOS.find((d) => d.id !== demo.id && demoImageCache.get(d.id));
        if (fallback) loadDemo(fallback.id);
        return;
      }

      renderImageToLineCanvas(img);
      setFillMode('sharp');
      restoreDraft(state.currentStorageKey, token);
    });
  }

  function loadCustomImage(imageSrc, options = {}) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      saveDraftNow(false);
    }

    const token = ++state.loadToken;
    const title = typeof options === 'string' ? options : options.title;
    const defaultMode =
      options && (options.fillMode === 'seal' || options.mode === 'image')
        ? 'seal'
        : 'sharp';

    state.isDemo = false;
    demoNavEl.style.display = 'none';
    titleBadgeEl.textContent = title || 'Ditt fargeark';
    titleBadgeEl.style.display = 'inline';
    upsellBtn.style.display = 'none';

    resetPaintLayer();
    resetZoom();
    lineCtx.fillStyle = '#ffffff';
    lineCtx.fillRect(0, 0, W, H);

    const img = new Image();
    if (/^https?:\/\//i.test(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (state.loadToken !== token) return;
      renderImageToLineCanvas(img);
      setFillMode(defaultMode);
      state.currentStorageKey = hashImageKey(imageSrc);
      restoreDraft(state.currentStorageKey, token);
    };
    img.src = imageSrc;
  }

  // =========================================================================
  // 6. EKSPORT MED DISKRET "fargeark.no"-SIGNATUR & UTSKRIFT
  // =========================================================================

  function drawSignature(ctx, width, height) {
    const label = 'Laget på fargeark.no';
    const fontSize = Math.max(15, Math.round(width * 0.02));
    const marginX = Math.round(width * 0.042);
    const cy = height - Math.round(fontSize * 1.15);

    ctx.save();
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width - marginX, cy);

    const textW = ctx.measureText(label).width;
    const iconSize = Math.round(fontSize * 0.95);
    const iconX = width - marginX - textW - iconSize * 0.85;

    ctx.translate(iconX, cy);
    ctx.rotate(-Math.PI / 4);
    const w = iconSize * 0.38;
    const h = iconSize * 0.92;
    ctx.strokeStyle = '#475569';
    ctx.fillStyle = '#475569';
    ctx.lineWidth = Math.max(1.4, iconSize * 0.1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.strokeRect(-w / 2, -h / 2, w, h * 0.68);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + h * 0.18);
    ctx.lineTo(w / 2, -h / 2 + h * 0.18);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-w / 2, h * 0.18);
    ctx.lineTo(0, h * 0.5);
    ctx.lineTo(w / 2, h * 0.18);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-w * 0.25, h * 0.34);
    ctx.lineTo(0, h * 0.5);
    ctx.lineTo(w * 0.25, h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderCompositeDataUrl() {
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const oCtx = out.getContext('2d');

    oCtx.fillStyle = '#ffffff';
    oCtx.fillRect(0, 0, W, H);
    oCtx.drawImage(paintCanvas, 0, 0);

    oCtx.globalCompositeOperation = 'multiply';
    oCtx.drawImage(lineCanvas, 0, 0);
    oCtx.globalCompositeOperation = 'source-over';

    drawSignature(oCtx, W, H);

    return out.toDataURL('image/png');
  }

  function saveImage() {
    const url = renderCompositeDataUrl();
    const a = document.createElement('a');
    a.href = url;
    a.download = state.isDemo ? `fargeark-${state.currentDemoId}.png` : 'fargeark-kunstverk.png';
    document.body.appendChild(a);
    a.click();
    a.remove();

    saveDraftNow(true);
    launchConfetti();
  }

  function printImage() {
    const url = renderCompositeDataUrl();
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!doctype html><html><head><title>Skriv ut – fargeark.no</title>
      <style>
        @page { size: A4 portrait; margin: 6mm; }
        body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; }
        img { max-width: 100%; max-height: 100vh; object-fit: contain; }
      </style></head>
      <body><img src="${url}" onload="setTimeout(function(){window.focus();window.print();}, 150);" /></body></html>`);
    doc.close();

    setTimeout(() => iframe.remove(), 60000);
  }

  // =========================================================================
  // 7. OFFENTLIG API, UPSELL & KATEGORI-GALLERI MED ALDER/STIL + ⭐ STJERNER
  // =========================================================================

  function openOverlay() {
    ensureMounted();
    state.isOpen = true;
    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    if (!state.hasHistoryEntry) {
      history.pushState({ fargeleggerOpen: true }, '');
      state.hasHistoryEntry = true;
    }
  }

  function close(fromPopState = false) {
    if (!overlay || !state.isOpen) return;

    stopSpray();
    stopConfetti();
    state.regionLocked = false;

    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    saveDraftNow(false);

    state.isOpen = false;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';

    refreshDemoPicker();

    if (fromPopState) {
      state.hasHistoryEntry = false;
    } else if (state.hasHistoryEntry) {
      state.hasHistoryEntry = false;
      history.back();
    }
  }

  function handleUpsell() {
    close();
    if (typeof state.onCreateOwn === 'function') {
      state.onCreateOwn();
      return;
    }
    if (window.FargeleggerConfig && typeof window.FargeleggerConfig.onCreateOwn === 'function') {
      window.FargeleggerConfig.onCreateOwn();
      return;
    }
    const textTab = document.querySelector('[data-fargelegger-create-target]');
    if (textTab) {
      textTab.click();
      textTab.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function buildDemoCard(demo) {
    const meta = demoDraftMeta.get(demo.id);
    const isStarred = Boolean(meta && meta.hasPaint);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'fa-demo-card' + (isStarred ? ' is-starred' : '');
    card.dataset.demoId = demo.id;

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'fa-demo-thumb-wrap';

    if (isStarred) {
      const starBadge = document.createElement('span');
      starBadge.className = 'fa-demo-star-badge';
      starBadge.textContent = meta.saved ? '⭐ Lagret' : '⭐';
      starBadge.title = meta.saved ? 'Fargelagt og lagret!' : 'Påbegynt fargelegging';
      thumbWrap.appendChild(starBadge);
    }

    if (isStarred && meta.thumbUrl) {
      const compositeImg = document.createElement('img');
      compositeImg.className = 'fa-demo-thumb-composite';
      compositeImg.src = meta.thumbUrl;
      compositeImg.alt = demo.title;
      compositeImg.loading = 'lazy';
      thumbWrap.appendChild(compositeImg);
    } else {
      if (isStarred && meta.dataUrl) {
        const paintPreview = document.createElement('img');
        paintPreview.className = 'fa-demo-paint-preview';
        paintPreview.src = meta.dataUrl;
        paintPreview.alt = '';
        thumbWrap.appendChild(paintPreview);
      }

      const imgEl = document.createElement('img');
      imgEl.className = 'fa-demo-thumb';
      imgEl.src = demo.src;
      imgEl.alt = `${demo.title} (${demo.age} · ${demo.style})`;
      imgEl.loading = 'lazy';
      imgEl.onerror = () => {
        demoImageCache.set(demo.id, null);
        card.remove();
      };
      thumbWrap.appendChild(imgEl);
    }

    const title = document.createElement('div');
    title.className = 'fa-demo-card-title';
    title.textContent = demo.title;

    const metaRow = document.createElement('div');
    metaRow.className = 'fa-demo-meta';

    const agePill = document.createElement('span');
    agePill.className = `fa-age-pill fa-age-${demo.tier || 'medium'}`;
    agePill.textContent = demo.age;

    const styleText = document.createElement('span');
    styleText.className = 'fa-style-text';
    styleText.textContent = `· ${demo.style}`;

    metaRow.appendChild(agePill);
    metaRow.appendChild(styleText);

    const badge = document.createElement('div');
    badge.className = 'fa-demo-card-badge';
    badge.textContent = isStarred ? '✨ Fortsett' : '🎨 Fargelegg gratis';

    card.appendChild(thumbWrap);
    card.appendChild(title);
    card.appendChild(metaRow);
    card.appendChild(badge);
    card.addEventListener('click', () => window.Fargelegger.openDemo(demo.id));

    return card;
  }

  function renderPickerContent() {
    if (!pickerContainer) return;

    pickerContainer.innerHTML = '';
    pickerContainer.classList.remove('fa-demo-grid');
    pickerContainer.classList.add('fa-picker-root');

    const header = document.createElement('div');
    header.className = 'fa-picker-header';

    const catBar = document.createElement('div');
    catBar.className = 'fa-cat-bar';
    catBar.setAttribute('role', 'tablist');
    catBar.setAttribute('aria-label', 'Velg kategori');

    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'fa-cat-btn' + (cat.id === state.currentCategory ? ' is-active' : '');
      btn.setAttribute('aria-selected', cat.id === state.currentCategory ? 'true' : 'false');
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        state.currentCategory = cat.id;
        renderPickerContent();
      });
      catBar.appendChild(btn);
    });
    header.appendChild(catBar);

    const starredCount = demoDraftMeta.size;
    if (starredCount > 0) {
      const starSummary = document.createElement('div');
      starSummary.className = 'fa-star-summary';
      starSummary.textContent = starredCount === 1
        ? '⭐ 1 fargeark påbegynt – fortsett når du vil!'
        : `⭐ ${starredCount} fargeark påbegynt – så flink du er!`;
      header.appendChild(starSummary);
    }

    pickerContainer.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'fa-demo-grid';

    const demosInCat = DEMOS.filter((d) => d.category === state.currentCategory);
    demosInCat.forEach((demo) => {
      if (demoImageCache.has(demo.id) && demoImageCache.get(demo.id) === null) return;
      grid.appendChild(buildDemoCard(demo));
    });

    pickerContainer.appendChild(grid);
  }

  function refreshDemoPicker() {
    if (!pickerContainer) return;
    renderPickerContent();
  }

  function renderDemoPicker(container) {
    ensureMounted();
    const el = typeof container === 'string' ? document.querySelector(container) : container;
    if (!el) return;
    pickerContainer = el;

    renderPickerContent();
    loadAllDemoDrafts().then(() => {
      renderPickerContent();
    });
  }

  function checkHash() {
    if (window.location.hash === '#fargelegg') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
      window.Fargelegger.openDemo(DEMOS[0].id);
    }
  }

  window.addEventListener('popstate', () => {
    if (state.isOpen) {
      close(true);
    }
  });

  window.Fargelegger = {
    open(imageSrc, options = {}) {
      openOverlay();
      state.onCreateOwn = options.onCreateOwn || null;
      loadCustomImage(imageSrc, options);
    },
    openDemo(demoId = DEMOS[0].id, options = {}) {
      openOverlay();
      state.onCreateOwn = options.onCreateOwn || null;
      loadDemo(demoId);
    },
    close,
    renderDemoPicker
  };

  function autoInit() {
    const picker = document.getElementById('gratis-demo-grid');
    if (picker) renderDemoPicker(picker);
    checkHash();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
  window.addEventListener('hashchange', checkHash);
})();
