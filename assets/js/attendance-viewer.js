/**
 * Afreh Technologies — Biometric Attendance Terminal 3D Showcase & Software Demo
 * Renders the user's fingerprint-attendance.stl enclosure (125 x 90 x 28 mm)
 * with a continuous rounded royal-blue accent rim, piano-black front face,
 * glowing green LED pill + halo, recessed optical fingerprint bay, circular
 * speaker grille, and live interactive 3.5" TFT touchscreen software walkthrough.
 */
(function () {
  function initAttendanceShowcase() {
    const stage = document.getElementById('attendance-3d-stage');
    if (!stage) return;

    const overlay = document.getElementById('attendance-3d-overlay');
    const overlayText = document.getElementById('attendance-overlay-text');
    const stepCaption = document.getElementById('attendance-step-caption');
    const btnScan = document.getElementById('att-btn-scan');
    const btnLogs = document.getElementById('att-btn-logs');
    const btnHome = document.getElementById('att-btn-home');
    const btnAutoDemo = document.getElementById('att-btn-autodemo');
    const btnOrbit = document.getElementById('att-btn-orbit');
    const modeButtons = document.querySelectorAll('.att-mode-btn');

    // -----------------------------------------------------------------------
    // 1. Live Software Demo Modes (Church / School / Corporate)
    // -----------------------------------------------------------------------
    const MODES = {
      church: {
        title: 'Church Access',
        personName: 'Grace Mensah',
        personRole: 'Choir Dept • Member #CH-0412',
        badgeText: 'CHECKED IN • SUNDAY SERVICE',
        syncText: 'Synced to Church Dashboard',
        logs: [
          { name: 'Grace Mensah',    dept: 'Choir',       time: '08:42 AM', status: 'IN' },
          { name: 'Daniel Osei',     dept: 'Ushering',    time: '08:39 AM', status: 'IN' },
          { name: 'Abena Boateng',   dept: 'Media Team',  time: '08:35 AM', status: 'IN' },
          { name: 'Samuel Frimpong', dept: 'First Timer', time: '08:31 AM', status: 'NEW' }
        ]
      },
      school: {
        title: 'School Access',
        personName: 'Kwame Asante',
        personRole: 'JHS 2 Gold • ID #AV-2026-088',
        badgeText: 'PRESENT • PARENT SMS SENT',
        syncText: 'Synced with AssessVault',
        logs: [
          { name: 'Kwame Asante',  dept: 'JHS 2 Gold', time: '07:28 AM', status: 'IN' },
          { name: 'Ama Serwaa',    dept: 'JHS 3 Blue', time: '07:25 AM', status: 'IN' },
          { name: 'Mr. K. Appiah', dept: 'Math Staff', time: '07:19 AM', status: 'IN' },
          { name: 'Kojo Mensah',   dept: 'SHS 1 Sci',  time: '07:14 AM', status: 'IN' }
        ]
      },
      corporate: {
        title: 'Corporate Access',
        personName: 'Nana Yaw Afreh',
        personRole: 'Engineering • ID #EMP-019',
        badgeText: 'CLOCKED IN • ON TIME',
        syncText: 'Synced to HR & Payroll',
        logs: [
          { name: 'Nana Yaw Afreh', dept: 'Engineering', time: '08:02 AM', status: 'IN' },
          { name: 'Esi Owusu',      dept: 'Finance',     time: '07:58 AM', status: 'IN' },
          { name: 'Yaw Adjei',      dept: 'Operations',  time: '07:55 AM', status: 'IN' },
          { name: 'Akua Darko',     dept: 'HR Admin',    time: '07:49 AM', status: 'IN' }
        ]
      }
    };

    let currentModeKey = 'church';
    let screenState = 'home'; // 'home' | 'scanning' | 'verified' | 'logs'
    let stateTimer = 0;
    let scanProgress = 0;
    let autoDemo = true;
    let demoPhaseTime = 0;

    function updateStepCaption() {
      if (!stepCaption) return;
      const modeLabel = MODES[currentModeKey].title;
      if (screenState === 'home') {
        stepCaption.innerHTML = '<strong>Step 1 — Ready:</strong> Live ' + modeLabel + ' interface on the 3.5" touch display. Tap <em>Test Scan</em> to simulate check-in.';
      } else if (screenState === 'scanning') {
        stepCaption.innerHTML = '<strong>Step 2 — Biometric Capture:</strong> Recessed optical fingerprint sensor illuminates and verifies identity in under 0.5s.';
      } else if (screenState === 'verified') {
        stepCaption.innerHTML = '<strong>Step 3 — Verified &amp; Synced:</strong> Green status LED confirms check-in and syncs attendance to the cloud / SMS engine.';
      } else if (screenState === 'logs') {
        stepCaption.innerHTML = '<strong>Step 4 — Live Logs:</strong> Admins review real-time check-in logs directly on-device or export reports by department.';
      }
    }

    function updateActionHighlights() {
      if (btnHome) btnHome.classList.toggle('active', screenState === 'home');
      if (btnScan) btnScan.classList.toggle('active', screenState === 'scanning' || screenState === 'verified');
      if (btnLogs) btnLogs.classList.toggle('active', screenState === 'logs');
    }

    function setScreenState(nextState) {
      screenState = nextState;
      stateTimer = 0;
      if (nextState === 'scanning') scanProgress = 0;
      updateStepCaption();
      updateActionHighlights();
    }

    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-mode');
        if (!MODES[key]) return;
        currentModeKey = key;
        modeButtons.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        updateStepCaption();
      });
    });

    if (btnHome) {
      btnHome.addEventListener('click', () => {
        autoDemo = false;
        if (btnAutoDemo) btnAutoDemo.classList.remove('active');
        setScreenState('home');
      });
    }
    if (btnScan) {
      btnScan.addEventListener('click', () => {
        autoDemo = false;
        if (btnAutoDemo) btnAutoDemo.classList.remove('active');
        setScreenState('scanning');
      });
    }
    if (btnLogs) {
      btnLogs.addEventListener('click', () => {
        autoDemo = false;
        if (btnAutoDemo) btnAutoDemo.classList.remove('active');
        setScreenState('logs');
      });
    }
    if (btnAutoDemo) {
      btnAutoDemo.addEventListener('click', () => {
        autoDemo = !autoDemo;
        btnAutoDemo.classList.toggle('active', autoDemo);
        btnAutoDemo.setAttribute('aria-pressed', String(autoDemo));
        demoPhaseTime = 0;
      });
    }

    // -----------------------------------------------------------------------
    // 2. Unified High-Res Front-Face Canvas (1250 x 900 -> 10px per mm)
    //    Matches the exact 125 x 90 mm reference product design!
    // -----------------------------------------------------------------------
    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = 1250;
    frontCanvas.height = 900;
    const ctx = frontCanvas.getContext('2d');

    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    function drawFrontFace(nowSec) {
      const m = MODES[currentModeKey];
      const W = frontCanvas.width;  // 1250 (125mm)
      const H = frontCanvas.height; // 900  (90mm)

      // 1. Piano-Black Glossy Front Panel
      const panelGrad = ctx.createLinearGradient(0, 0, W, H);
      panelGrad.addColorStop(0, '#141923');
      panelGrad.addColorStop(0.45, '#090C11');
      panelGrad.addColorStop(1, '#11161F');
      ctx.fillStyle = panelGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle glossy reflection sweep across top-left of front face
      const gloss = ctx.createLinearGradient(0, 0, W * 0.7, H * 0.55);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
      gloss.addColorStop(0.5, 'rgba(255, 255, 255, 0.015)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle Inner Hairline Border (inside the 3D royal-blue rim)
      roundRect(ctx, 18, 18, W - 36, H - 36, 72);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.55)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 3. Recessed 3.5" Touchscreen Frame (Left: 780 x 590 px)
      const sx = 82, sy = 122, sw = 776, sh = 594;
      roundRect(ctx, sx - 12, sy - 12, sw + 24, sh + 24, 18);
      ctx.fillStyle = '#030508';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Clip into 3.5" TFT active screen area
      ctx.save();
      roundRect(ctx, sx, sy, sw, sh, 8);
      ctx.clip();

      // Vivid Electric Royal-Blue Background with Silk Light Waves (matches reference)
      const scrBg = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
      scrBg.addColorStop(0, '#0026D9');
      scrBg.addColorStop(0.48, '#0B46FF');
      scrBg.addColorStop(1, '#041B88');
      ctx.fillStyle = scrBg;
      ctx.fillRect(sx, sy, sw, sh);

      // Soft luminous blue-white silk waves behind the clock
      const wave1 = ctx.createRadialGradient(sx + 160, sy + 270, 20, sx + 220, sy + 290, 380);
      wave1.addColorStop(0, 'rgba(147, 197, 253, 0.42)');
      wave1.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
      wave1.addColorStop(1, 'rgba(11, 70, 255, 0)');
      ctx.fillStyle = wave1;
      ctx.fillRect(sx, sy, sw, sh);

      ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
      ctx.beginPath();
      ctx.moveTo(sx, sy + 260);
      ctx.bezierCurveTo(sx + 220, sy + 185, sx + 480, sy + 355, sx + sw, sy + 225);
      ctx.lineTo(sx + sw, sy + 335);
      ctx.bezierCurveTo(sx + 460, sy + 425, sx + 220, sy + 275, sx, sy + 340);
      ctx.closePath();
      ctx.fill();

      // Top Header Row inside 3.5" Screen
      // Left Institution Icon (Church / School / Corporate)
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFFFFF';
      const ix = sx + 128, iy = sy + 98;
      if (currentModeKey === 'church') {
        // Steeple + cross + church body (just like reference image)
        ctx.fillRect(ix - 3, iy - 62, 6, 22);
        ctx.fillRect(ix - 10, iy - 55, 20, 5);
        ctx.beginPath();
        ctx.moveTo(ix, iy - 42); ctx.lineTo(ix - 20, iy - 8); ctx.lineTo(ix + 20, iy - 8);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(ix - 24, iy - 8, 48, 62);
        // Side wings
        ctx.beginPath();
        ctx.moveTo(ix - 24, iy + 8); ctx.lineTo(ix - 48, iy + 26); ctx.lineTo(ix - 48, iy + 54); ctx.lineTo(ix - 24, iy + 54);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(ix + 24, iy + 8); ctx.lineTo(ix + 48, iy + 26); ctx.lineTo(ix + 48, iy + 54); ctx.lineTo(ix + 24, iy + 54);
        ctx.closePath(); ctx.fill();
        // Arch doorway & windows
        ctx.fillStyle = '#0B46FF';
        roundRect(ctx, ix - 9, iy + 24, 18, 30, 8); ctx.fill();
        ctx.fillRect(ix - 6, iy + 2, 12, 14);
      } else if (currentModeKey === 'school') {
        ctx.beginPath();
        ctx.moveTo(ix, iy - 34); ctx.lineTo(ix - 44, iy - 12); ctx.lineTo(ix, iy + 10); ctx.lineTo(ix + 44, iy - 12);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(ix - 24, iy + 4, 48, 28);
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(ix + 38, iy - 10); ctx.lineTo(ix + 38, iy + 28); ctx.stroke();
      } else {
        ctx.fillRect(ix - 30, iy - 38, 60, 88);
        ctx.fillStyle = '#0B46FF';
        for (let r = 0; r < 3; r++) {
          for (let col = 0; col < 2; col++) {
            ctx.fillRect(ix - 20 + col * 24, iy - 26 + r * 20, 14, 12);
          }
        }
        ctx.fillRect(ix - 8, iy + 32, 16, 18);
      }

      // Title ("Church Access" / "School Access" / "Corporate Access")
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 42px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.title, sx + sw * 0.51, sy + 102);

      // Top-Right Wi-Fi Symbol
      const wx = sx + sw - 90, wy = sy + 106;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(wx, wy, i * 16, Math.PI * 1.24, Math.PI * 1.76);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(wx, wy + 2, 6, 0, Math.PI * 2);
      ctx.fill();

      // Screen Body States
      if (screenState === 'home') {
        const d = new Date();
        let hrs = d.getHours();
        const ampm = hrs >= 12 ? 'PM' : 'AM';
        hrs = hrs % 12 || 12;
        const mins = String(d.getMinutes()).padStart(2, '0');
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dateStr = `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = '800 118px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText(`${hrs}:${mins}`, sx + sw * 0.48, sy + 276);
        ctx.font = '700 46px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText(ampm, sx + sw * 0.48 + 195, sy + 274);

        ctx.fillStyle = '#EFF6FF';
        ctx.font = '600 38px Inter, sans-serif';
        ctx.fillText(dateStr, sx + sw * 0.51, sy + 344);

        // 3 Vibrant Bottom Action Tiles: Green Check In, Blue Settings, Purple Logs
        const tiles = [
          { label: 'Check In', top: '#22C55E', bot: '#059669', icon: 'users' },
          { label: 'Settings', top: '#38BDF8', bot: '#2563EB', icon: 'gear' },
          { label: 'Logs',     top: '#A855F7', bot: '#6D28D9', icon: 'logs' }
        ];
        const tw = 224, th = 166, tgap = 26;
        const tStartX = sx + (sw - (tw * 3 + tgap * 2)) / 2;
        const ty = sy + 394;

        tiles.forEach((t, idx) => {
          const tx = tStartX + idx * (tw + tgap);
          const tg = ctx.createLinearGradient(tx, ty, tx, ty + th);
          tg.addColorStop(0, t.top);
          tg.addColorStop(1, t.bot);
          roundRect(ctx, tx, ty, tw, th, 26);
          ctx.fillStyle = tg;
          ctx.fill();

          const cx = tx + tw / 2, cy = ty + 62;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 5;

          if (t.icon === 'users') {
            ctx.beginPath(); ctx.arc(cx - 16, cy - 14, 13, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 18, cy - 10, 11, 0, Math.PI * 2); ctx.fill();
            roundRect(ctx, cx - 34, cy + 4, 36, 22, 10); ctx.fill();
            roundRect(ctx, cx + 4, cy + 8, 28, 18, 9); ctx.fill();
          } else if (t.icon === 'gear') {
            for (let a = 0; a < 8; a++) {
              const ang = (a / 8) * Math.PI * 2;
              ctx.save();
              ctx.translate(cx + Math.cos(ang) * 23, cy + Math.sin(ang) * 23);
              ctx.rotate(ang);
              ctx.fillRect(-5, -5, 10, 10);
              ctx.restore();
            }
            ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = t.bot;
            ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
          } else {
            roundRect(ctx, cx - 22, cy - 26, 44, 54, 7); ctx.fill();
            ctx.fillStyle = t.bot;
            ctx.fillRect(cx - 12, cy - 10, 24, 5);
            ctx.fillRect(cx - 12, cy + 2, 24, 5);
            ctx.fillRect(cx - 12, cy + 14, 16, 5);
            ctx.fillStyle = '#FFFFFF';
            roundRect(ctx, cx - 10, cy - 33, 20, 10, 4); ctx.fill();
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 32px "Plus Jakarta Sans", Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(t.label, cx, ty + 138);
        });
      } else if (screenState === 'scanning') {
        roundRect(ctx, sx + 56, sy + 148, sw - 112, 396, 28);
        ctx.fillStyle = 'rgba(7, 14, 32, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        const pulse = 0.5 + 0.5 * Math.sin(nowSec * 10);
        ctx.strokeStyle = `rgba(34, 255, 120, ${0.4 + pulse * 0.6})`;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(sx + sw / 2, sy + 275, 62 + pulse * 9, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 5;
        for (let r = 16; r <= 48; r += 11) {
          ctx.beginPath();
          ctx.arc(sx + sw / 2, sy + 275, r, Math.PI * 0.85, Math.PI * 2.15);
          ctx.stroke();
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = '800 40px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText('Scanning Biometric Print...', sx + sw / 2, sy + 402);

        const bw = 480, bh = 20, bx = sx + (sw - bw) / 2, by = sy + 436;
        roundRect(ctx, bx, by, bw, bh, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fill();
        roundRect(ctx, bx, by, Math.max(28, bw * scanProgress), bh, 10);
        ctx.fillStyle = '#22C55E';
        ctx.fill();

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 25px Inter, sans-serif';
        ctx.fillText('Verifying encrypted template • ' + Math.round(scanProgress * 100) + '%', sx + sw / 2, sy + 498);
      } else if (screenState === 'verified') {
        roundRect(ctx, sx + 54, sy + 142, sw - 108, 408, 28);
        ctx.fillStyle = 'rgba(6, 78, 59, 0.90)';
        ctx.fill();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(sx + sw / 2, sy + 225, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sx + sw / 2 - 22, sy + 225);
        ctx.lineTo(sx + sw / 2 - 4, sy + 243);
        ctx.lineTo(sx + sw / 2 + 24, sy + 207);
        ctx.stroke();

        ctx.fillStyle = '#A7F3D0';
        ctx.textAlign = 'center';
        ctx.font = '800 27px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText(m.badgeText, sx + sw / 2, sy + 314);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 48px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText(m.personName, sx + sw / 2, sy + 382);

        ctx.fillStyle = '#D1FAE5';
        ctx.font = '600 28px Inter, sans-serif';
        ctx.fillText(m.personRole, sx + sw / 2, sy + 428);

        roundRect(ctx, sx + sw / 2 - 210, sy + 462, 420, 50, 25);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 24px Inter, sans-serif';
        ctx.fillText('✓ ' + m.syncText, sx + sw / 2, sy + 495);
      } else if (screenState === 'logs') {
        roundRect(ctx, sx + 40, sy + 136, sw - 80, 420, 22);
        ctx.fillStyle = 'rgba(8, 15, 32, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#38BDF8';
        ctx.textAlign = 'left';
        ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillText('LIVE ATTENDANCE LOGS', sx + 72, sy + 186);

        ctx.fillStyle = '#94A3B8';
        ctx.textAlign = 'right';
        ctx.font = '600 23px Inter, sans-serif';
        ctx.fillText('Today • 142 Verified', sx + sw - 72, sy + 186);

        m.logs.forEach((row, idx) => {
          const ry = sy + 214 + idx * 80;
          roundRect(ctx, sx + 66, ry, sw - 132, 64, 14);
          ctx.fillStyle = idx === 0 ? 'rgba(34, 197, 94, 0.22)' : 'rgba(255, 255, 255, 0.07)';
          ctx.fill();

          ctx.textAlign = 'left';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 26px "Plus Jakarta Sans", Inter, sans-serif';
          ctx.fillText(row.name, sx + 88, ry + 41);

          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 22px Inter, sans-serif';
          ctx.fillText(row.dept, sx + 370, ry + 41);

          ctx.textAlign = 'right';
          ctx.fillStyle = '#4ADE80';
          ctx.font = '700 23px monospace';
          ctx.fillText(row.time + ' • ' + row.status, sx + sw - 88, ry + 41);
        });
      }
      ctx.restore();

      // 4. Glowing Green Status LED Bar Above Fingerprint Sensor (with soft bloom halo)
      const ledX = 955, ledY = 178, ledW = 148, ledH = 22;
      const isScanning = screenState === 'scanning';
      const ledGlowColor = isScanning ? 'rgba(34, 211, 238, 0.55)' : 'rgba(34, 255, 110, 0.62)';
      const ledBloom = ctx.createRadialGradient(ledX + ledW / 2, ledY + ledH / 2, 10, ledX + ledW / 2, ledY + ledH / 2, 105);
      ledBloom.addColorStop(0, ledGlowColor);
      ledBloom.addColorStop(0.45, isScanning ? 'rgba(6, 182, 212, 0.18)' : 'rgba(16, 185, 129, 0.20)');
      ledBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ledBloom;
      ctx.fillRect(ledX - 80, ledY - 75, ledW + 160, ledH + 150);

      roundRect(ctx, ledX, ledY, ledW, ledH, 11);
      ctx.fillStyle = isScanning ? '#A5F3FC' : '#DCFCE7';
      ctx.fill();
      ctx.strokeStyle = isScanning ? '#22D3EE' : '#22C55E';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 5. Deep Recessed Optical Fingerprint Sensor Bay (Right Side — exact reference proportions)
      const bx = 918, by = 272, bw = 224, bh = 382;
      // Metallic dark-silver outer bevel
      roundRect(ctx, bx - 6, by - 6, bw + 12, bh + 12, 26);
      const bevelGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      bevelGrad.addColorStop(0, '#525C6E');
      bevelGrad.addColorStop(0.5, '#1D2430');
      bevelGrad.addColorStop(1, '#3A4354');
      ctx.fillStyle = bevelGrad;
      ctx.fill();

      // Deep dark recessed well
      roundRect(ctx, bx, by, bw, bh, 22);
      ctx.fillStyle = '#04070B';
      ctx.fill();

      // Optical sensor window inside the recessed bay (bright neon emerald glow)
      const fx = bx + 26, fy = by + 76, fw = bw - 52, fh = 224;
      const fpPulse = isScanning ? (0.82 + 0.18 * Math.sin(nowSec * 14)) : (screenState === 'verified' ? 1.0 : 0.88);

      // Soft green spill lighting onto the recessed dark walls
      ctx.save();
      roundRect(ctx, bx + 2, by + 2, bw - 4, bh - 4, 20);
      ctx.clip();
      const spill = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, 25, fx + fw / 2, fy + fh / 2, 185);
      spill.addColorStop(0, `rgba(22, 255, 96, ${0.95 * fpPulse})`);
      spill.addColorStop(0.55, `rgba(16, 205, 82, ${0.42 * fpPulse})`);
      spill.addColorStop(1, 'rgba(2, 16, 8, 0)');
      ctx.fillStyle = spill;
      ctx.fillRect(bx, by, bw, bh);

      // Glowing green optical glass pad
      roundRect(ctx, fx, fy, fw, fh, 14);
      const padGrad = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, 12, fx + fw / 2, fy + fh / 2, 130);
      padGrad.addColorStop(0, `rgba(167, 255, 196, ${0.95 * fpPulse})`);
      padGrad.addColorStop(0.42, `rgba(20, 235, 92, ${0.92 * fpPulse})`);
      padGrad.addColorStop(1, 'rgba(4, 72, 28, 0.96)');
      ctx.fillStyle = padGrad;
      ctx.fill();

      // Crisp white-green fingerprint ridges
      ctx.strokeStyle = 'rgba(236, 253, 245, 0.92)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      const fcx = fx + fw / 2, fcy = fy + fh / 2 + 4;
      for (let i = 1; i <= 7; i++) {
        ctx.beginPath();
        ctx.ellipse(fcx, fcy + 6, i * 9.5, i * 12.5, 0, Math.PI * 0.92, Math.PI * 2.08);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(fcx, fcy - 4, i * 8.2, i * 10.5, 0, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
      }

      // Animated bright white-green laser sweep during scanning
      if (isScanning) {
        const scanY = fy + 16 + ((nowSec * 220) % (fh - 32));
        const beam = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 18);
        beam.addColorStop(0, 'rgba(255, 255, 255, 0)');
        beam.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
        beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = beam;
        ctx.fillRect(fx + 4, scanY - 18, fw - 8, 36);
      }
      ctx.restore();

      // 6. Circular 2x5 Speaker/Buzzer Grille Holes Below the 3.5" Screen
      ctx.fillStyle = '#020406';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 5; col++) {
          const dx = 412 + col * 28;
          const dy = 774 + row * 26;
          ctx.beginPath();
          ctx.arc(dx, dy, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // -----------------------------------------------------------------------
    // 3. WebGL Setup (Zero-Dependency)
    // -----------------------------------------------------------------------
    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    stage.appendChild(canvas);

    let isWebGL2 = true;
    let gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
    if (!gl) {
      isWebGL2 = false;
      gl = canvas.getContext('webgl', { antialias: true, alpha: true }) ||
           canvas.getContext('experimental-webgl', { antialias: true, alpha: true });
    }
    if (!gl) {
      if (overlayText) overlayText.textContent = 'WebGL is required for the interactive 3D terminal preview.';
      return;
    }
    const derivExt = !isWebGL2 ? gl.getExtension('OES_standard_derivatives') : null;

    const solidVS = isWebGL2 ? `#version 300 es
      precision highp float;
      in vec3 aPos;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      out vec3 vWorldPos;
      void main() {
        vWorldPos = (uModel * vec4(aPos, 1.0)).xyz;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    ` : `
      precision highp float;
      attribute vec3 aPos;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      varying vec3 vWorldPos;
      void main() {
        vWorldPos = (uModel * vec4(aPos, 1.0)).xyz;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `;

    const solidFS = isWebGL2 ? `#version 300 es
      precision highp float;
      in vec3 vWorldPos;
      uniform vec3 uCameraPos;
      uniform vec3 uColor;
      uniform float uMetal;
      out vec4 fragColor;
      void main() {
        vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(uCameraPos - vWorldPos);
        vec3 L1 = normalize(vec3(0.45, 0.78, 0.88));
        vec3 L2 = normalize(vec3(-0.65, 0.35, 0.45));
        vec3 L3 = normalize(vec3(0.1, -0.5, -0.85));
        float d1 = max(dot(N, L1), 0.0);
        float d2 = max(dot(N, L2), 0.0);
        float d3 = max(dot(N, L3), 0.0);
        vec3 H1 = normalize(L1 + V);
        float spec = pow(max(dot(N, H1), 0.0), mix(30.0, 72.0, uMetal)) * mix(0.28, 0.82, uMetal);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.16;
        vec3 col = uColor * (0.36 + d1 * 0.74)
                 + vec3(0.20, 0.56, 0.98) * (d2 * 0.22)
                 + vec3(0.14, 0.35, 0.88) * (d3 * 0.16)
                 + vec3(0.90, 0.96, 1.0) * spec
                 + vec3(0.25, 0.65, 1.0) * fresnel;
        fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    ` : `
      ${derivExt ? '#extension GL_OES_standard_derivatives : enable' : ''}
      precision highp float;
      varying vec3 vWorldPos;
      uniform vec3 uCameraPos;
      uniform vec3 uColor;
      uniform float uMetal;
      void main() {
        ${derivExt ? 'vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos))); if (!gl_FrontFacing) N = -N;' : 'vec3 N = normalize(vWorldPos);'}
        vec3 V = normalize(uCameraPos - vWorldPos);
        vec3 L1 = normalize(vec3(0.45, 0.78, 0.88));
        float d1 = max(dot(N, L1), 0.0);
        vec3 H1 = normalize(L1 + V);
        float spec = pow(max(dot(N, H1), 0.0), 36.0) * 0.38;
        gl_FragColor = vec4(clamp(uColor * (0.36 + d1 * 0.74) + vec3(0.9, 0.96, 1.0) * spec, 0.0, 1.0), 1.0);
      }
    `;

    const texVS = isWebGL2 ? `#version 300 es
      precision highp float;
      in vec3 aPos;
      in vec2 aUV;
      uniform mat4 uMVP;
      out vec2 vUV;
      void main() {
        vUV = aUV;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    ` : `
      precision highp float;
      attribute vec3 aPos;
      attribute vec2 aUV;
      uniform mat4 uMVP;
      varying vec2 vUV;
      void main() {
        vUV = aUV;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `;

    const texFS = isWebGL2 ? `#version 300 es
      precision highp float;
      in vec2 vUV;
      uniform sampler2D uTex;
      out vec4 fragColor;
      void main() {
        vec4 c = texture(uTex, vUV);
        fragColor = vec4(c.rgb, 1.0);
      }
    ` : `
      precision highp float;
      varying vec2 vUV;
      uniform sampler2D uTex;
      void main() {
        vec4 c = texture2D(uTex, vUV);
        gl_FragColor = vec4(c.rgb, 1.0);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }

    function link(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }

    const solidProg = link(solidVS, solidFS);
    const texProg = link(texVS, texFS);

    function mat4Perspective(fov, aspect, near, far) {
      const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
    }
    function mat4LookAt(eye, target, up) {
      let zx = eye[0]-target[0], zy = eye[1]-target[1], zz = eye[2]-target[2];
      let l = Math.hypot(zx,zy,zz)||1; zx/=l; zy/=l; zz/=l;
      let xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx;
      l = Math.hypot(xx,xy,xz)||1; xx/=l; xy/=l; xz/=l;
      const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
      return new Float32Array([
        xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
        -(xx*eye[0]+xy*eye[1]+xz*eye[2]),
        -(yx*eye[0]+yy*eye[1]+yz*eye[2]),
        -(zx*eye[0]+zy*eye[1]+zz*eye[2]), 1
      ]);
    }
    function mat4Multiply(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
      }
      return o;
    }
    const identityMat = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);

    // Build smooth rounded-rectangle contour helper
    function sampleRoundedRect(halfW, halfH, radius, segsPerCorner) {
      const pts = [];
      const corners = [
        { cx:  halfW - radius, cy:  halfH - radius, a0: 0,               a1: Math.PI * 0.5 },
        { cx: -halfW + radius, cy:  halfH - radius, a0: Math.PI * 0.5,   a1: Math.PI },
        { cx: -halfW + radius, cy: -halfH + radius, a0: Math.PI,         a1: Math.PI * 1.5 },
        { cx:  halfW - radius, cy: -halfH + radius, a0: Math.PI * 1.5,   a1: Math.PI * 2.0 }
      ];
      for (const c of corners) {
        for (let i = 0; i <= segsPerCorner; i++) {
          const a = c.a0 + (i / segsPerCorner) * (c.a1 - c.a0);
          pts.push([c.cx + Math.cos(a) * radius, c.cy + Math.sin(a) * radius]);
        }
      }
      return pts;
    }

    // Continuous 3D Royal-Blue Rounded Accent Rim wrapping around the 125x90x28 enclosure
    function buildRoundedBlueRim() {
      const outer = sampleRoundedRect(62.85, 45.35, 8.3, 10);
      const inner = sampleRoundedRect(60.6, 43.1, 7.0, 10);
      const zBack = 10.2, zFront = 14.08;
      const v = [];
      const n = outer.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const o0 = outer[i], o1 = outer[j];
        const i0 = inner[i], i1 = inner[j];
        // Outer blue band wall (visible from side & 3/4 view)
        v.push(
          o0[0], o0[1], zBack,  o1[0], o1[1], zBack,  o1[0], o1[1], zFront,
          o0[0], o0[1], zBack,  o1[0], o1[1], zFront, o0[0], o0[1], zFront
        );
        // Front beveled blue rim ring
        v.push(
          o0[0], o0[1], zFront, o1[0], o1[1], zFront, i1[0], i1[1], zFront,
          o0[0], o0[1], zFront, i1[0], i1[1], zFront, i0[0], i0[1], zFront
        );
      }
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      return { vbo, count: v.length / 3 };
    }

    // Rounded-Rectangle Front-Face Textured Mesh (121.6 x 86.6 mm, z = +14.14)
    function buildRoundedFrontFaceMesh() {
      const contour = sampleRoundedRect(60.8, 43.3, 7.1, 10);
      const z = 14.14;
      const data = [];
      const n = contour.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const p0 = contour[i], p1 = contour[j];
        const u0 = (p0[0] + 62.5) / 125.0, v0 = 1.0 - (p0[1] + 45.0) / 90.0;
        const u1 = (p1[0] + 62.5) / 125.0, v1 = 1.0 - (p1[1] + 45.0) / 90.0;
        // Triangle fan from center (0, 0)
        data.push(
          0, 0, z, 0.5, 0.5,
          p0[0], p0[1], z, u0, v0,
          p1[0], p1[1], z, u1, v1
        );
      }
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return { vbo, count: data.length / 5 };
    }

    const blueRimPart = buildRoundedBlueRim();
    const frontFaceMesh = buildRoundedFrontFaceMesh();

    const frontTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, frontTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Decode STL Enclosure Mesh
    let enclosureVbo = null;
    let enclosureIbo = null;
    let enclosureIndexCount = 0;

    async function inflateBase64Deflate(b64) {
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const ds = new DecompressionStream('deflate');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      return await new Response(ds.readable).arrayBuffer();
    }

    async function loadEnclosure() {
      try {
        const bundled = window.AFREH_STL_MODELS && window.AFREH_STL_MODELS.attendanceTerminal;
        if (bundled && typeof DecompressionStream !== 'undefined') {
          const buf = await inflateBase64Deflate(bundled);
          const dv = new DataView(buf);
          const vCount = dv.getUint32(0, true);
          const tCount = dv.getUint32(4, true);
          const positions = new Float32Array(vCount * 3);
          let off = 8;
          for (let i = 0; i < vCount * 3; i++) {
            positions[i] = dv.getInt16(off, true) * 0.01;
            off += 2;
          }
          const indices = new Uint16Array(buf, off, tCount * 3);
          enclosureVbo = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, enclosureVbo);
          gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

          enclosureIbo = gl.createBuffer();
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, enclosureIbo);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
          enclosureIndexCount = indices.length;
          if (overlay) overlay.classList.add('hidden');
          return;
        }
        if (overlay) overlay.classList.add('hidden');
      } catch (err) {
        if (overlayText) overlayText.textContent = 'Unable to load 3D preview.';
      }
    }

    // -----------------------------------------------------------------------
    // 4. Camera & Interactive Controls (Matches Reference Front-3/4 Framing)
    // -----------------------------------------------------------------------
    let yaw = -0.18, targetYaw = -0.18;
    let pitch = 0.08, targetPitch = 0.08;
    let radius = 178, targetRadius = 178;
    let gentleOrbit = true;
    let isDragging = false;
    let lastX = 0, lastY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      gentleOrbit = false;
      if (btnOrbit) btnOrbit.classList.remove('active');
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      targetYaw -= (e.clientX - lastX) * 0.008;
      targetPitch = Math.max(-0.9, Math.min(0.9, targetPitch + (e.clientY - lastY) * 0.008));
      lastX = e.clientX;
      lastY = e.clientY;
    });

    const endDrag = () => { isDragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      targetRadius = Math.max(125, Math.min(340, targetRadius + e.deltaY * 0.18));
    }, { passive: false });

    if (btnOrbit) {
      btnOrbit.addEventListener('click', () => {
        gentleOrbit = !gentleOrbit;
        btnOrbit.classList.toggle('active', gentleOrbit);
        if (!gentleOrbit) {
          targetYaw = 0.0;
          targetPitch = 0.02;
          targetRadius = 172;
        }
      });
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(stage.clientWidth * dpr));
      const h = Math.max(1, Math.floor(stage.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resizeCanvas).observe(stage);
    } else {
      window.addEventListener('resize', resizeCanvas);
    }
    resizeCanvas();

    const sPosLoc = gl.getAttribLocation(solidProg, 'aPos');
    const sMvpLoc = gl.getUniformLocation(solidProg, 'uMVP');
    const sModelLoc = gl.getUniformLocation(solidProg, 'uModel');
    const sCamLoc = gl.getUniformLocation(solidProg, 'uCameraPos');
    const sColLoc = gl.getUniformLocation(solidProg, 'uColor');
    const sMetLoc = gl.getUniformLocation(solidProg, 'uMetal');

    const tPosLoc = gl.getAttribLocation(texProg, 'aPos');
    const tUvLoc = gl.getAttribLocation(texProg, 'aUV');
    const tMvpLoc = gl.getUniformLocation(texProg, 'uMVP');
    const tTexLoc = gl.getUniformLocation(texProg, 'uTex');

    const COL_BODY = new Float32Array([0.11, 0.13, 0.17]);
    const COL_BLUE = new Float32Array([0.14, 0.42, 0.98]);

    gl.enable(gl.DEPTH_TEST);

    let lastTime = performance.now();
    let lastTexUpload = 0;

    function render(now) {
      requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;
      const nowSec = now * 0.001;

      resizeCanvas();

      stateTimer += dt;
      if (screenState === 'scanning') {
        scanProgress = Math.min(1.0, stateTimer / 1.5);
        if (scanProgress >= 1.0) {
          setScreenState('verified');
        }
      }

      if (autoDemo) {
        demoPhaseTime += dt;
        if (screenState === 'home' && demoPhaseTime > 3.4) {
          demoPhaseTime = 0;
          setScreenState('scanning');
        } else if (screenState === 'verified' && stateTimer > 3.0) {
          demoPhaseTime = 0;
          setScreenState('logs');
        } else if (screenState === 'logs' && stateTimer > 3.5) {
          demoPhaseTime = 0;
          setScreenState('home');
        }
      }

      if (now - lastTexUpload > 42) {
        lastTexUpload = now;
        drawFrontFace(nowSec);
        gl.bindTexture(gl.TEXTURE_2D, frontTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frontCanvas);
      }

      if (gentleOrbit && !isDragging) {
        targetYaw = -0.10 + Math.sin(nowSec * 0.5) * 0.24;
        targetPitch = 0.05 + Math.cos(nowSec * 0.4) * 0.05;
      }

      yaw += (targetYaw - yaw) * 0.1;
      pitch += (targetPitch - pitch) * 0.1;
      radius += (targetRadius - radius) * 0.1;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const eye = [
        Math.cos(pitch) * Math.sin(yaw) * radius,
        Math.sin(pitch) * radius,
        Math.cos(pitch) * Math.cos(yaw) * radius
      ];

      const proj = mat4Perspective(38 * Math.PI / 180, canvas.width / canvas.height, 1, 1500);
      const view = mat4LookAt(eye, [0, 0, 0], [0, 1, 0]);
      const mvp = mat4Multiply(proj, view);

      gl.useProgram(solidProg);
      gl.uniform3fv(sCamLoc, new Float32Array(eye));
      gl.uniformMatrix4fv(sModelLoc, false, identityMat);
      gl.uniformMatrix4fv(sMvpLoc, false, mvp);

      // 1. STL Enclosure Body
      if (enclosureVbo && enclosureIndexCount > 0) {
        gl.uniform3fv(sColLoc, COL_BODY);
        gl.uniform1f(sMetLoc, 0.35);
        gl.bindBuffer(gl.ARRAY_BUFFER, enclosureVbo);
        gl.enableVertexAttribArray(sPosLoc);
        gl.vertexAttribPointer(sPosLoc, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, enclosureIbo);
        gl.drawElements(gl.TRIANGLES, enclosureIndexCount, gl.UNSIGNED_SHORT, 0);
      }

      // 2. Continuous 3D Rounded Royal-Blue Accent Rim
      gl.uniform3fv(sColLoc, COL_BLUE);
      gl.uniform1f(sMetLoc, 0.72);
      gl.bindBuffer(gl.ARRAY_BUFFER, blueRimPart.vbo);
      gl.enableVertexAttribArray(sPosLoc);
      gl.vertexAttribPointer(sPosLoc, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, blueRimPart.count);

      // 3. Unified Rounded Piano-Black Front Face with 3.5" Touchscreen, LED & Fingerprint Bay
      gl.useProgram(texProg);
      gl.uniformMatrix4fv(tMvpLoc, false, mvp);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, frontTex);
      gl.uniform1i(tTexLoc, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, frontFaceMesh.vbo);
      gl.enableVertexAttribArray(tPosLoc);
      gl.vertexAttribPointer(tPosLoc, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(tUvLoc);
      gl.vertexAttribPointer(tUvLoc, 2, gl.FLOAT, false, 20, 12);
      gl.drawArrays(gl.TRIANGLES, 0, frontFaceMesh.count);
    }

    updateStepCaption();
    updateActionHighlights();
    loadEnclosure();
    requestAnimationFrame(render);

    // -----------------------------------------------------------------------
    // 5. Waitlist Form Handler
    // -----------------------------------------------------------------------
    const waitlistForm = document.getElementById('attendance-waitlist-form');
    const waitlistStatus = document.getElementById('waitlist-status');

    if (waitlistForm && waitlistStatus) {
      waitlistForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const orgName = document.getElementById('wl-org')?.value.trim();
        const contactName = document.getElementById('wl-name')?.value.trim();
        const contactInfo = document.getElementById('wl-contact')?.value.trim();
        const orgType = document.getElementById('wl-type')?.value;
        const customNotes = document.getElementById('wl-notes')?.value.trim();

        if (!orgName || !contactName || !contactInfo || !orgType) {
          waitlistStatus.className = 'form-status error';
          waitlistStatus.textContent = 'Please complete your Name, Organization, Contact (Email/Phone), and Organization Type.';
          waitlistStatus.style.display = 'block';
          return;
        }

        const summaryText =
          `Hello Afreh Technologies, I would like to join the Early Access Waitlist for the Biometric Attendance Terminal.\n\n` +
          `Name: ${contactName}\n` +
          `Organization: ${orgName}\n` +
          `Category: ${orgType}\n` +
          `Contact: ${contactInfo}\n` +
          `Software Preferences: ${customNotes || 'Standard customizable attendance setup'}`;

        const waLink = `https://wa.me/233550545381?text=${encodeURIComponent(summaryText)}`;
        const mailLink = `mailto:info@afrehtech.org?subject=${encodeURIComponent('Biometric Attendance Waitlist - ' + orgName)}&body=${encodeURIComponent(summaryText)}`;

        waitlistStatus.className = 'form-status success';
        waitlistStatus.innerHTML = `
          <strong>You're on the Early Access Waitlist, ${escapeHtml(contactName)}!</strong><br>
          We've prepared your priority reservation for <strong>${escapeHtml(orgName)}</strong> (${escapeHtml(orgType)}).
          <div style="display:flex;flex-wrap:wrap;gap:0.65rem;margin-top:0.85rem;">
            <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm">Confirm via WhatsApp</a>
            <a href="${mailLink}" class="btn btn-outline-dark btn-sm" style="background:#FFFFFF;">Send via Email</a>
          </div>
        `;
        waitlistStatus.style.display = 'block';
        waitlistForm.reset();
      });
    }

    function escapeHtml(str) {
      const div = document.createElement('div');
      div.innerText = str || '';
      return div.innerHTML;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAttendanceShowcase);
  } else {
    initAttendanceShowcase();
  }
})();
