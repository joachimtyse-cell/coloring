/**
 * Fargelegger for fargeark.no (v2.1)
 * Frittstående fullskjerm-fargelegging med:
 * - To-lags multiply (svarte streker holder seg alltid skarpe)
 * - Hurtig scanline-bøttefyll med Skarp / Tett-modus (morfologisk lukking)
 * - Pensel, Sprayboks, Regnbuepensel og Viskelær med 3 størrelser
 * - "🔒 Innenfor"-lås som holder pensel, spray og regnbue inne i valgt felt per strøk
 * - Konfetti-feiring ved lagring av kunstverk
 * - Autolagring i IndexedDB + pinch-to-zoom og musehjul-zoom
 * - 4 innebygde gratis-motiver (0 kr i API-kostnad)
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
  // 1. INNEBYGDE GRATIS-MOTIVER (rene, lukkede strektegninger for bøttefyll)
  // =========================================================================

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fillStroke(ctx, fill = '#ffffff') {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.stroke();
  }

  function setupLineStyle(ctx, width = 7) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawFrame(ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    setupLineStyle(ctx, 8);
    roundRect(ctx, 32, 32, W - 64, H - 76, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
  }

  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    ctx.beginPath();
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    fillStroke(ctx);
  }

  function drawCloud(ctx, cx, cy, s = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-62, 24);
    ctx.bezierCurveTo(-92, 24, -95, -18, -62, -20);
    ctx.bezierCurveTo(-58, -56, -8, -62, 8, -32);
    ctx.bezierCurveTo(30, -56, 74, -38, 66, -12);
    ctx.bezierCurveTo(96, -8, 94, 24, 62, 24);
    ctx.closePath();
    fillStroke(ctx);
    ctx.restore();
  }

  function drawHeart(ctx, cx, cy, s = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.bezierCurveTo(-48, -2, -46, -42, -18, -42);
    ctx.bezierCurveTo(-4, -42, 0, -28, 0, -22);
    ctx.bezierCurveTo(0, -28, 4, -42, 18, -42);
    ctx.bezierCurveTo(46, -42, 48, -2, 0, 28);
    ctx.closePath();
    fillStroke(ctx);
    ctx.restore();
  }

  // Motiv 1: Snømann i vinterland
  function drawSnowman(ctx) {
    drawFrame(ctx);
    ctx.save();
    roundRect(ctx, 36, 36, W - 72, H - 84, 22);
    ctx.clip();

    setupLineStyle(ctx, 7);

    // Bakgrunnsbakker
    ctx.beginPath();
    ctx.moveTo(20, 885);
    ctx.quadraticCurveTo(230, 815, 440, 865);
    ctx.quadraticCurveTo(640, 910, 820, 845);
    ctx.lineTo(820, 1160);
    ctx.lineTo(20, 1160);
    ctx.closePath();
    fillStroke(ctx);

    // Skyer og stjerner
    drawCloud(ctx, 165, 155, 0.95);
    drawCloud(ctx, 660, 175, 0.85);
    drawStar(ctx, 355, 130, 5, 28, 13);
    drawStar(ctx, 515, 115, 5, 22, 10);
    drawStar(ctx, 135, 310, 5, 20, 9);

    // Juletre til høyre
    roundRect(ctx, 650, 800, 44, 115, 8);
    fillStroke(ctx);

    const layers = [
      { y: 820, w: 120, h: 125 },
      { y: 730, w: 100, h: 115 },
      { y: 645, w: 78, h: 105 }
    ];
    layers.forEach((l) => {
      ctx.beginPath();
      ctx.moveTo(672, l.y - l.h);
      ctx.lineTo(672 + l.w, l.y);
      ctx.lineTo(672 - l.w, l.y);
      ctx.closePath();
      fillStroke(ctx);
    });
    drawStar(ctx, 672, 525, 5, 34, 15);

    // Julekuler på treet
    [[645, 775], [705, 760], [675, 690], [642, 665], [698, 615]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      fillStroke(ctx);
    });

    // Gavepakke til venstre
    roundRect(ctx, 90, 855, 132, 122, 12);
    fillStroke(ctx);
    roundRect(ctx, 82, 830, 148, 34, 10);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.rect(144, 830, 24, 147);
    fillStroke(ctx);
    // Sløyfe
    ctx.beginPath();
    ctx.ellipse(130, 814, 24, 14, -0.35, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.ellipse(182, 814, 24, 14, 0.35, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.arc(156, 824, 11, 0, Math.PI * 2);
    fillStroke(ctx);

    // Snømann - armer med votter
    ctx.beginPath();
    ctx.moveTo(295, 595);
    ctx.lineTo(185, 535);
    ctx.lineTo(195, 515);
    ctx.lineTo(305, 575);
    ctx.closePath();
    fillStroke(ctx);
    ctx.beginPath();
    ctx.ellipse(175, 515, 32, 24, -0.5, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.ellipse(196, 495, 12, 16, 0.3, 0, Math.PI * 2);
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(495, 595);
    ctx.lineTo(595, 535);
    ctx.lineTo(585, 515);
    ctx.lineTo(485, 575);
    ctx.closePath();
    fillStroke(ctx);
    ctx.beginPath();
    ctx.ellipse(605, 515, 32, 24, 0.5, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.ellipse(584, 495, 12, 16, -0.3, 0, Math.PI * 2);
    fillStroke(ctx);

    // Snømann-kropp (3 kuler)
    ctx.beginPath();
    ctx.arc(395, 835, 152, 0, Math.PI * 2);
    fillStroke(ctx);

    ctx.beginPath();
    ctx.arc(395, 610, 112, 0, Math.PI * 2);
    fillStroke(ctx);

    // Knapper
    [575, 625, 675].forEach((y) => {
      ctx.beginPath();
      ctx.arc(395, y, 14, 0, Math.PI * 2);
      fillStroke(ctx);
    });

    // Hode
    ctx.beginPath();
    ctx.arc(395, 425, 84, 0, Math.PI * 2);
    fillStroke(ctx);

    // Skjerf
    roundRect(ctx, 435, 488, 42, 125, 16);
    fillStroke(ctx);
    roundRect(ctx, 312, 482, 166, 38, 18);
    fillStroke(ctx);

    // Ansikt
    ctx.beginPath();
    ctx.arc(365, 405, 10, 0, Math.PI * 2);
    fillStroke(ctx, '#111827');
    ctx.beginPath();
    ctx.arc(425, 405, 10, 0, Math.PI * 2);
    fillStroke(ctx, '#111827');

    // Gulrotnese
    ctx.beginPath();
    ctx.moveTo(395, 418);
    ctx.lineTo(485, 434);
    ctx.lineTo(395, 446);
    ctx.closePath();
    fillStroke(ctx);

    // Smil
    [[-34, 456], [-18, 466], [0, 470], [18, 466], [34, 456]].forEach(([dx, y]) => {
      ctx.beginPath();
      ctx.arc(395 + dx, y, 5.5, 0, Math.PI * 2);
      fillStroke(ctx, '#111827');
    });

    // Flosshatt
    roundRect(ctx, 290, 336, 210, 26, 13);
    fillStroke(ctx);
    roundRect(ctx, 328, 206, 134, 132, 16);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.rect(328, 298, 134, 38);
    fillStroke(ctx);

    ctx.restore();
    setupLineStyle(ctx, 8);
    roundRect(ctx, 32, 32, W - 64, H - 76, 26);
    ctx.stroke();
  }

  // Motiv 2: Magisk enhjørning
  function drawUnicorn(ctx) {
    drawFrame(ctx);
    ctx.save();
    roundRect(ctx, 36, 36, W - 72, H - 84, 22);
    ctx.clip();

    setupLineStyle(ctx, 7);

    // Regnbue (5 tydelige bånd)
    const radii = [360, 322, 284, 246, 208, 170];
    for (let i = 0; i < radii.length - 1; i++) {
      ctx.beginPath();
      ctx.arc(420, 790, radii[i], Math.PI, 0, false);
      ctx.arc(420, 790, radii[i + 1], 0, Math.PI, true);
      ctx.closePath();
      fillStroke(ctx);
    }

    // Skyer ved enden av regnbuen
    drawCloud(ctx, 135, 790, 1.15);
    drawCloud(ctx, 705, 790, 1.15);

    // Gressbakke
    ctx.beginPath();
    ctx.moveTo(20, 965);
    ctx.quadraticCurveTo(420, 910, 820, 965);
    ctx.lineTo(820, 1160);
    ctx.lineTo(20, 1160);
    ctx.closePath();
    fillStroke(ctx);

    // Stjerner og hjerter på himmelen
    drawStar(ctx, 145, 165, 5, 36, 16);
    drawStar(ctx, 695, 160, 5, 34, 15);
    drawStar(ctx, 255, 295, 5, 22, 10);
    drawHeart(ctx, 605, 290, 0.9);
    drawHeart(ctx, 155, 370, 0.7);

    // Hale
    ctx.beginPath();
    ctx.moveTo(275, 715);
    ctx.bezierCurveTo(165, 675, 135, 795, 195, 865);
    ctx.bezierCurveTo(230, 820, 245, 780, 290, 760);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(270, 735);
    ctx.bezierCurveTo(205, 735, 185, 825, 235, 875);
    ctx.bezierCurveTo(265, 845, 275, 795, 298, 770);
    ctx.closePath();
    fillStroke(ctx);

    // Bakre bein
    roundRect(ctx, 330, 810, 44, 155, 18);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.rect(330, 922, 44, 42);
    fillStroke(ctx);

    roundRect(ctx, 510, 810, 44, 155, 18);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.rect(510, 922, 44, 42);
    fillStroke(ctx);

    // Fremre bein
    roundRect(ctx, 275, 815, 48, 165, 20);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.rect(275, 935, 48, 45);
    fillStroke(ctx);

    roundRect(ctx, 465, 815, 48, 165, 20);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.rect(465, 935, 48, 45);
    fillStroke(ctx);

    // Kropp + hals
    ctx.beginPath();
    ctx.ellipse(395, 755, 145, 92, 0, 0, Math.PI * 2);
    fillStroke(ctx);

    drawStar(ctx, 325, 745, 5, 28, 13);

    ctx.beginPath();
    ctx.moveTo(455, 710);
    ctx.quadraticCurveTo(465, 595, 485, 525);
    ctx.lineTo(565, 550);
    ctx.quadraticCurveTo(555, 650, 525, 745);
    ctx.closePath();
    fillStroke(ctx);

    // Man
    [
      [472, 540, 405, 545, 412, 602, 468, 598],
      [464, 598, 392, 610, 404, 665, 458, 658],
      [458, 658, 402, 675, 418, 725, 464, 712]
    ].forEach(([x1, y1, cx1, cy1, cx2, cy2, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
      ctx.closePath();
      fillStroke(ctx);
    });

    // Horn
    ctx.beginPath();
    ctx.moveTo(572, 455);
    ctx.lineTo(652, 315);
    ctx.lineTo(618, 476);
    ctx.closePath();
    fillStroke(ctx);
    ctx.beginPath();
    ctx.moveTo(590, 424);
    ctx.lineTo(632, 442);
    ctx.moveTo(612, 386);
    ctx.lineTo(641, 398);
    ctx.stroke();

    // Øre
    ctx.beginPath();
    ctx.moveTo(505, 472);
    ctx.quadraticCurveTo(492, 395, 542, 418);
    ctx.quadraticCurveTo(552, 450, 545, 474);
    ctx.closePath();
    fillStroke(ctx);

    // Hode + mule + pannelugg
    ctx.beginPath();
    ctx.ellipse(575, 520, 96, 72, 0.16, 0, Math.PI * 2);
    fillStroke(ctx);

    ctx.beginPath();
    ctx.ellipse(642, 545, 42, 40, 0.1, 0, Math.PI * 2);
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(548, 454);
    ctx.bezierCurveTo(518, 445, 498, 495, 535, 515);
    ctx.bezierCurveTo(562, 498, 575, 478, 595, 462);
    ctx.closePath();
    fillStroke(ctx);

    // Øye, nesebor og smil
    ctx.beginPath();
    ctx.arc(578, 505, 16, 0, Math.PI * 2);
    fillStroke(ctx, '#111827');
    ctx.beginPath();
    ctx.arc(583, 500, 5.5, 0, Math.PI * 2);
    fillStroke(ctx, '#ffffff');

    ctx.beginPath();
    ctx.arc(654, 535, 5, 0, Math.PI * 2);
    fillStroke(ctx, '#111827');

    ctx.beginPath();
    ctx.arc(638, 558, 18, 0.2, 2.2);
    ctx.stroke();

    // Blomster på bakken
    [[165, 1045], [665, 1030]].forEach(([fx, fy]) => {
      for (let a = 0; a < 5; a++) {
        const ang = (a * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 20, fy + Math.sin(ang) * 20, 14, 0, Math.PI * 2);
        fillStroke(ctx);
      }
      ctx.beginPath();
      ctx.arc(fx, fy, 13, 0, Math.PI * 2);
      fillStroke(ctx);
    });

    ctx.restore();
    setupLineStyle(ctx, 8);
    roundRect(ctx, 32, 32, W - 64, H - 76, 26);
    ctx.stroke();
  }

  // Motiv 3: Glad dinosaur
  function drawDinosaur(ctx) {
    drawFrame(ctx);
    ctx.save();
    roundRect(ctx, 36, 36, W - 72, H - 84, 22);
    ctx.clip();

    setupLineStyle(ctx, 7);

    // Sol
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(155 + Math.cos(a - 0.16) * 68, 165 + Math.sin(a - 0.16) * 68);
      ctx.lineTo(155 + Math.cos(a) * 105, 165 + Math.sin(a) * 105);
      ctx.lineTo(155 + Math.cos(a + 0.16) * 68, 165 + Math.sin(a + 0.16) * 68);
      ctx.closePath();
      fillStroke(ctx);
    }
    ctx.beginPath();
    ctx.arc(155, 165, 62, 0, Math.PI * 2);
    fillStroke(ctx);

    // Skyer
    drawCloud(ctx, 410, 145, 0.9);
    drawCloud(ctx, 680, 185, 0.8);

    // Vulkan
    ctx.beginPath();
    ctx.moveTo(565, 920);
    ctx.lineTo(660, 560);
    ctx.lineTo(725, 560);
    ctx.lineTo(820, 920);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(660, 560);
    ctx.lineTo(725, 560);
    ctx.lineTo(745, 635);
    ctx.quadraticCurveTo(722, 665, 706, 625);
    ctx.quadraticCurveTo(690, 675, 672, 625);
    ctx.quadraticCurveTo(655, 650, 642, 630);
    ctx.closePath();
    fillStroke(ctx);

    drawCloud(ctx, 695, 480, 0.65);
    drawCloud(ctx, 730, 385, 0.5);

    // Bakke + busk
    ctx.beginPath();
    ctx.moveTo(20, 925);
    ctx.quadraticCurveTo(420, 880, 820, 930);
    ctx.lineTo(820, 1160);
    ctx.lineTo(20, 1160);
    ctx.closePath();
    fillStroke(ctx);

    drawCloud(ctx, 135, 915, 1.15);

    // Bakre bein
    roundRect(ctx, 305, 810, 62, 150, 22);
    fillStroke(ctx);
    roundRect(ctx, 455, 810, 62, 150, 22);
    fillStroke(ctx);

    // Kropp og hals
    ctx.beginPath();
    ctx.moveTo(105, 845);
    ctx.quadraticCurveTo(185, 845, 225, 765);
    ctx.bezierCurveTo(255, 650, 415, 635, 465, 675);
    ctx.bezierCurveTo(490, 575, 485, 465, 505, 395);
    ctx.bezierCurveTo(525, 330, 645, 330, 652, 412);
    ctx.bezierCurveTo(656, 468, 590, 495, 558, 482);
    ctx.bezierCurveTo(548, 575, 555, 695, 535, 785);
    ctx.bezierCurveTo(515, 865, 325, 875, 250, 855);
    ctx.quadraticCurveTo(155, 885, 105, 845);
    ctx.closePath();
    fillStroke(ctx);

    // Fremre bein + tær
    roundRect(ctx, 255, 815, 66, 165, 24);
    fillStroke(ctx);
    roundRect(ctx, 418, 815, 66, 165, 24);
    fillStroke(ctx);

    [275, 298, 438, 461].forEach((tx) => {
      ctx.beginPath();
      ctx.arc(tx, 976, 11, Math.PI, 0);
      ctx.closePath();
      fillStroke(ctx);
    });

    // Fargeprikker
    [[310, 725, 28], [385, 705, 34], [442, 748, 22], [250, 780, 18], [520, 560, 16]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      fillStroke(ctx);
    });

    // Ansikt
    ctx.beginPath();
    ctx.arc(576, 395, 15, 0, Math.PI * 2);
    fillStroke(ctx, '#111827');
    ctx.beginPath();
    ctx.arc(581, 390, 5, 0, Math.PI * 2);
    fillStroke(ctx, '#ffffff');

    ctx.beginPath();
    ctx.arc(625, 405, 5, 0, Math.PI * 2);
    fillStroke(ctx, '#111827');

    ctx.beginPath();
    ctx.arc(602, 424, 32, 0.25, 2.15);
    ctx.stroke();

    // Dinosaur-egg
    ctx.beginPath();
    ctx.ellipse(665, 1015, 48, 62, 0.12, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.arc(655, 995, 12, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.arc(685, 1025, 15, 0, Math.PI * 2);
    fillStroke(ctx);

    ctx.restore();
    setupLineStyle(ctx, 8);
    roundRect(ctx, 32, 32, W - 64, H - 76, 26);
    ctx.stroke();
  }

  // Motiv 4: Romrakett
  function drawRocket(ctx) {
    drawFrame(ctx);
    ctx.save();
    roundRect(ctx, 36, 36, W - 72, H - 84, 22);
    ctx.clip();

    setupLineStyle(ctx, 7);

    // Saturn
    ctx.beginPath();
    ctx.arc(170, 245, 62, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.ellipse(170, 250, 118, 28, -0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(170, 245, 62, Math.PI * 0.92, Math.PI * 2.02);
    ctx.closePath();
    fillStroke(ctx);

    // Måne
    ctx.beginPath();
    ctx.arc(675, 220, 74, 0, Math.PI * 2);
    fillStroke(ctx);
    [[650, 198, 17], [705, 232, 13], [662, 256, 11]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      fillStroke(ctx);
    });

    // Planeter
    ctx.beginPath();
    ctx.arc(155, 935, 54, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.moveTo(105, 920);
    ctx.quadraticCurveTo(155, 945, 207, 920);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(735, 1020, 115, 0, Math.PI * 2);
    fillStroke(ctx);

    // Stjerner
    drawStar(ctx, 685, 520, 5, 34, 15);
    drawStar(ctx, 145, 545, 5, 30, 13);
    drawStar(ctx, 220, 725, 5, 22, 10);
    drawStar(ctx, 645, 755, 5, 24, 11);
    drawStar(ctx, 310, 135, 5, 24, 11);
    drawStar(ctx, 545, 125, 5, 20, 9);

    // Flammer
    ctx.beginPath();
    ctx.moveTo(355, 790);
    ctx.bezierCurveTo(325, 900, 365, 995, 420, 1045);
    ctx.bezierCurveTo(475, 995, 515, 900, 485, 790);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(382, 790);
    ctx.bezierCurveTo(368, 865, 392, 930, 420, 965);
    ctx.bezierCurveTo(448, 930, 472, 865, 458, 790);
    ctx.closePath();
    fillStroke(ctx);

    // Dyse + finner + kropp
    ctx.beginPath();
    ctx.moveTo(360, 745);
    ctx.lineTo(480, 745);
    ctx.lineTo(500, 798);
    ctx.lineTo(340, 798);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(318, 585);
    ctx.quadraticCurveTo(215, 650, 215, 785);
    ctx.lineTo(315, 735);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(522, 585);
    ctx.quadraticCurveTo(625, 650, 625, 785);
    ctx.lineTo(525, 735);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(420, 190);
    ctx.bezierCurveTo(535, 290, 558, 520, 510, 750);
    ctx.lineTo(330, 750);
    ctx.bezierCurveTo(282, 520, 305, 290, 420, 190);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.moveTo(342, 342);
    ctx.quadraticCurveTo(420, 365, 498, 342);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(321, 682);
    ctx.quadraticCurveTo(420, 700, 519, 682);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(420, 615);
    ctx.quadraticCurveTo(445, 710, 420, 785);
    ctx.quadraticCurveTo(395, 710, 420, 615);
    ctx.closePath();
    fillStroke(ctx);

    ctx.beginPath();
    ctx.arc(420, 495, 76, 0, Math.PI * 2);
    fillStroke(ctx);
    ctx.beginPath();
    ctx.arc(420, 495, 52, 0, Math.PI * 2);
    fillStroke(ctx);

    ctx.restore();
    setupLineStyle(ctx, 8);
    roundRect(ctx, 32, 32, W - 64, H - 76, 26);
    ctx.stroke();
  }

  const DEMOS = [
    { id: 'snomann', title: 'Snømann', tag: 'Vinter', draw: drawSnowman },
    { id: 'enhjorning', title: 'Enhjørning', tag: 'Magi', draw: drawUnicorn },
    { id: 'dinosaur', title: 'Dinosaur', tag: 'Eventyr', draw: drawDinosaur },
    { id: 'rakett', title: 'Romrakett', tag: 'Verdensrommet', draw: drawRocket }
  ];

  // =========================================================================
  // 2. STYLES & DOM FOR FULLSKJERM-OVERLAY + DEMO-KORT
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

    .fa-demo-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      max-width: 100%;
    }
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

    /* Demo-velger kort (brukes i 3. fane på index.html) */
    .fa-demo-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(155px, 1fr));
      gap: 14px;
      margin-top: 12px;
    }
    .fa-demo-card {
      background: #ffffff;
      border: 1.5px solid #fed7aa;
      border-radius: 16px;
      padding: 10px;
      text-align: center;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .fa-demo-card:hover {
      transform: translateY(-2px);
      border-color: #f97316;
      box-shadow: 0 8px 20px rgba(249, 115, 22, 0.14);
    }
    .fa-demo-thumb {
      width: 100%;
      aspect-ratio: 840 / 1188;
      border-radius: 10px;
      background: #ffffff;
      border: 1px solid #f1f5f9;
      display: block;
    }
    .fa-demo-card-title {
      font-weight: 700;
      font-size: 15px;
      color: #1e293b;
    }
    .fa-demo-card-badge {
      font-size: 12px;
      font-weight: 600;
      color: #ea580c;
      background: #fff7ed;
      padding: 3px 10px;
      border-radius: 999px;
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
    }
  `;

  // =========================================================================
  // 3. STATE & KJERNEFUNKSJONALITET
  // =========================================================================

  let overlay, paintCanvas, lineCanvas, paintCtx, lineCtx;
  let barrierMask = new Uint8Array(W * H);
  let regionMaskCanvas, regionMaskCtx, regionMaskImageData, regionMask32;
  let strokeCanvas, strokeCtx;
  let undoBtn, demoPillsEl, upsellBtn, titleBadgeEl, sizesWrap, stageEl, paperEl, zoomResetBtn, fillModeWrap, lockBtn;
  let paletteEl, confettiCanvas, confettiCtx, celebrateToastEl;
  let saveTimer = null;
  let sprayTimer = null;
  let sprayPos = { x: 0, y: 0 };
  let confettiRaf = null;
  let celebrateToastTimer = null;

  let state = {
    isOpen: false,
    isDemo: false,
    currentDemoId: 'snomann',
    currentStorageKey: null,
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

  // --- Lokal autolagring i IndexedDB (uhell-sikring) ---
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

  async function saveDraftNow() {
    if (!state.currentStorageKey || !paintCanvas) return;
    const key = state.currentStorageKey;
    try {
      const dataUrl = paintCanvas.toDataURL('image/png');
      const db = await openDraftDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ dataUrl, updatedAt: Date.now() }, key);
    } catch (_) {
      // Ignorer stille i privat modus / hvis lagring er blokkert
    }
  }

  function scheduleDraftSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraftNow, 400);
  }

  async function restoreDraft(key) {
    try {
      const db = await openDraftDb();
      const record = await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (!record || !record.dataUrl || state.currentStorageKey !== key) return;

      const img = new Image();
      img.onload = () => {
        if (state.currentStorageKey !== key) return;
        paintCtx.drawImage(img, 0, 0, W, H);
      };
      img.src = record.dataUrl;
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
          <div class="fa-demo-pills" id="fa-demo-pills"></div>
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
            <button type="button" class="fa-fill-mode-btn" data-fill-mode="seal" title="Tetter små åpninger – best for foto-ark og genererte bilder">🛡️ Tett</button>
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

    // Demo-knapper øverst
    DEMOS.forEach((demo) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fa-demo-pill';
      btn.dataset.demoId = demo.id;
      btn.textContent = demo.title;
      btn.addEventListener('click', () => loadDemo(demo.id));
      demoPillsEl.appendChild(btn);
    });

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
      // Tettere mot midten, mykere og luftigere mot kanten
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
        p.vy += 0.16; // tyngdekraft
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

    // Andre finger landet -> avbryt eventuell påbegynt strek og gå rett i zoom
    if (activePointers.size === 2) {
      stopSpray();
      state.regionLocked = false;
      if (state.drawing) {
        state.drawing = false;
        undo(); // Fjern liten prikk fra finger 1 før finger 2 traff
      }
      tapStart = null;
      blockUntilAllUp = true;
      startPinchGesture();
      return;
    }

    if (activePointers.size > 2 || blockUntilAllUp) return;

    const { x, y } = getCanvasCoords(e);
    if (x < 0 || x >= W || y < 0 || y >= H) return;

    // For bøttefyll venter vi til fingeren løftes (unngår uhell-fyll ved zoom)
    if (state.tool === 'fill') {
      tapStart = { id: e.pointerId, clientX: e.clientX, clientY: e.clientY, x, y, moved: false };
      return;
    }

    // Aktiver felt-lås ("🔒 Innenfor") for Pensel, Spray og Regnbue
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

    // To-finger zoom & panorering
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

    // Utfør bøttefyll hvis det var et rent enkelttrykk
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

    // 1. Utvid (dilate) horisontalt + vertikalt for å bygge bro over små AI-glipper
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

    // 2. Trekk tilbake (erode) slik at rette linjer og hjørner beholder skarpheten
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
          out[row + x] = 1; // Bevar alltid alle ekte strekpiksler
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

    // Ikke fyll hvis man trykker rett på en strek/barriere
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

    // Bløder fargen inn under de svarte strekene så tette-masken ikke etterlater hvit kant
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
  // 5. LASTING AV MOTIV (DEMO ELLER GEMINI-BILDE)
  // =========================================================================

  function loadDemo(demoId) {
    const demo = DEMOS.find((d) => d.id === demoId) || DEMOS[0];
    state.isDemo = true;
    state.currentDemoId = demo.id;

    demoPillsEl.style.display = 'flex';
    titleBadgeEl.style.display = 'none';
    upsellBtn.style.display = 'inline-flex';

    demoPillsEl.querySelectorAll('.fa-demo-pill').forEach((p) => {
      p.classList.toggle('is-active', p.dataset.demoId === demo.id);
    });

    demo.draw(lineCtx);
    setFillMode('sharp');
    resetPaintLayer();
    resetZoom();
    state.currentStorageKey = 'demo:' + demo.id;
    restoreDraft(state.currentStorageKey);
  }

  function loadCustomImage(imageSrc, title) {
    state.isDemo = false;
    demoPillsEl.style.display = 'none';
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
      lineCtx.fillStyle = '#ffffff';
      lineCtx.fillRect(0, 0, W, H);

      // 1. Tegn på midlertidig canvas for å finne og klippe bort tom hvit marg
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

        // Bruk beskjæringen hvis vi fant et ekte motiv
        if (maxX - minX > 20 && maxY - minY > 20) {
          sx = minX;
          sy = minY;
          sw = maxX - minX + 1;
          sh = maxY - minY + 1;
        }
      } catch (_) {
        // Fallback til hele bildet hvis CORS blokkerer piksel-lesing
      }

      // 2. Skaler det beskårne motivet opp så det fyller arket pent
      const padX = 24;
      const padTop = 24;
      const padBottom = 38; // Litt plass nederst til "Laget på fargeark.no"
      const maxW = W - padX * 2;
      const maxH = H - padTop - padBottom;
      const scale = Math.min(maxW / sw, maxH / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (W - dw) / 2;
      const dy = padTop + (maxH - dh) / 2;

      lineCtx.drawImage(tmp, sx, sy, sw, sh, dx, dy, dw, dh);

      // 3. Rens nesten-hvite bakgrunnspiksler til ren hvit for sylskarp multiply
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
      } catch (_) {
        // Ignorer ved CORS-feil
      }

      setFillMode('seal');
      state.currentStorageKey = hashImageKey(imageSrc);
      restoreDraft(state.currentStorageKey);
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

    // Liten svart-hvitt blyantlogo til venstre for teksten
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

    // 1. Fargelaget nederst
    oCtx.fillStyle = '#ffffff';
    oCtx.fillRect(0, 0, W, H);
    oCtx.drawImage(paintCanvas, 0, 0);

    // 2. Streklaget multiplisert øverst
    oCtx.globalCompositeOperation = 'multiply';
    oCtx.drawImage(lineCanvas, 0, 0);
    oCtx.globalCompositeOperation = 'source-over';

    // 3. Diskret svart-hvitt logo + signatur i bunnmargen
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
  // 7. OFFENTLIG API, UPSELL & AUTOMATISK DEMO-VELGER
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

    // Lagre umiddelbart hvis det ligger en ventende endring
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      saveDraftNow();
    }

    state.isOpen = false;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';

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

  function renderDemoPicker(container) {
    ensureMounted();
    const el = typeof container === 'string' ? document.querySelector(container) : container;
    if (!el) return;

    el.innerHTML = '';
    el.classList.add('fa-demo-grid');

    DEMOS.forEach((demo) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'fa-demo-card';

      const thumb = document.createElement('canvas');
      thumb.className = 'fa-demo-thumb';
      thumb.width = W;
      thumb.height = H;
      const tCtx = thumb.getContext('2d');
      demo.draw(tCtx);

      const title = document.createElement('div');
      title.className = 'fa-demo-card-title';
      title.textContent = demo.title;

      const badge = document.createElement('div');
      badge.className = 'fa-demo-card-badge';
      badge.textContent = '🎨 Fargelegg gratis';

      card.appendChild(thumb);
      card.appendChild(title);
      card.appendChild(badge);
      card.addEventListener('click', () => window.Fargelegger.openDemo(demo.id));
      el.appendChild(card);
    });
  }

  function checkHash() {
    if (window.location.hash === '#fargelegg') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
      window.Fargelegger.openDemo('snomann');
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
      loadCustomImage(imageSrc, options.title);
    },
    openDemo(demoId = 'snomann', options = {}) {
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
