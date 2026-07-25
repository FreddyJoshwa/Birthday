/**
 * -------------------------------------------------------------
 * PREMIUM INTERACTIVE SURPRISE LOGIC 💜
 * -------------------------------------------------------------
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- APPLICATION STATE ---
  const state = {
    currentSection: 'sec-opening',
    musicPlaying: false,
    audioCtx: null,
    synthInterval: null,
    quizScore: 0,
    quizCurrent: 1,
    candleBlown: false,
    micStream: null,
    micAudioCtx: null,
    micAnalyser: null
  };

  // --- HTML ELEMENTS ---
  const secOpening = document.getElementById('sec-opening');
  const secCake = document.getElementById('sec-cake');
  const secQuiz = document.getElementById('sec-quiz');
  const secMemory = document.getElementById('sec-memory');
  const secWish = document.getElementById('sec-wish');
  const secExit = document.getElementById('sec-exit');

  // Background canvases
  const ambientCanvas = document.getElementById('ambient-canvas');
  const confettiCanvas = document.getElementById('confetti-canvas');

  // Audio Toggle
  const musicToggle = document.getElementById('music-toggle');
  const musicOnIcon = document.getElementById('music-on-icon');
  const musicOffIcon = document.getElementById('music-off-icon');

  // Navigation Buttons
  const btnOpenYes = document.getElementById('btn-open-yes');
  const btnOpenNo = document.getElementById('btn-open-no');
  const btnCakeContinue = document.getElementById('btn-cake-continue');
  const btnQuizContinue = document.getElementById('btn-quiz-continue');
  const btnMemoryContinue = document.getElementById('btn-memory-continue');
  const btnWishExit = document.getElementById('btn-wish-exit');
  
  // Exit view sub-views
  const btnPlaySurprise = document.getElementById('btn-play-surprise');
  const exitWaitView = document.getElementById('exit-wait-view');
  const exitVideoView = document.getElementById('exit-video-view');
  const btnFinalExit = document.getElementById('btn-final-exit');
  const exitGoodbyeView = document.getElementById('exit-goodbye-view');
  const btnRestart = document.getElementById('btn-restart');

  // --- SECTION NAVIGATION ---
  function navigateTo(targetId) {
    const currentEl = document.getElementById(state.currentSection);
    const targetEl = document.getElementById(targetId);

    // Reset any runaway buttons so they return to their default layout flow
    const noButtons = ['btn-open-no', 'btn-quiz-no-1', 'btn-quiz-no-5'];
    noButtons.forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.style.position = '';
        btn.style.left = '';
        btn.style.top = '';
        btn.style.zIndex = '';
        if (btn.originalParent) {
          btn.originalParent.appendChild(btn);
          btn.originalParent = null;
        }
      }
    });

    // Fade out current
    currentEl.classList.remove('active');
    
    setTimeout(() => {
      currentEl.classList.add('hidden');
      targetEl.classList.remove('hidden');
      
      // Force layout reflow
      targetEl.offsetHeight;

      // Fade in target
      targetEl.classList.add('active');
      state.currentSection = targetId;

      // Trigger section-specific initializations
      onSectionActive(targetId);
    }, 600); // match transition speed
  }

  function onSectionActive(sectionId) {
    if (sectionId === 'sec-cake') {
      startCakeCountdown();
    } else if (sectionId === 'sec-memory') {
      triggerTimelineAnimations();
    } else if (sectionId === 'sec-wish') {
      startLetterTyping();
    } else if (sectionId === 'sec-exit') {
      initFunnyVideoPlaceholder();
    }
  }

  // --- MUSIC & AUDIO CONTROLS (HTML5 AUDIO + WEB AUDIO FOR EFFECTS) ---
  const bgMusic = document.getElementById('bg-music');

  function initAudioContext() {
    if (state.audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    state.audioCtx = new AudioContextClass();
  }

  function startMusic() {
    if (state.musicPlaying) return;
    
    // Initialize Web Audio context for sketch and blow feedback effects
    initAudioContext();
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      state.audioCtx.resume();
    }
    
    // Play custom user audio file from starting page
    bgMusic.play().catch(err => {
      console.warn("Autoplay blocked or audio file missing. Music will activate on next tap.", err);
    });
    
    state.musicPlaying = true;
    musicOnIcon.classList.remove('hidden');
    musicOffIcon.classList.add('hidden');
  }

  function stopMusic() {
    if (!state.musicPlaying) return;
    
    bgMusic.pause();
    
    state.musicPlaying = false;
    musicOnIcon.classList.add('hidden');
    musicOffIcon.classList.remove('hidden');
  }

  // Audio button toggle click
  musicToggle.addEventListener('click', () => {
    if (state.musicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });

  // --- FLOATING BACKGROUND PARTICLES (AMBIENT CANVAS) & MESH GRADIENTS ---
  const mouse = { x: null, y: null };
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
  });

  function resizeAmbientCanvas() {
    ambientCanvas.width = window.innerWidth;
    ambientCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeAmbientCanvas);
  resizeAmbientCanvas();

  class Particle {
    constructor() {
      this.reset();
      this.y = Math.random() * ambientCanvas.height;
    }

    reset() {
      this.x = Math.random() * ambientCanvas.width;
      this.y = ambientCanvas.height + 20;
      this.size = Math.random() * 12 + 6;
      this.speed = Math.random() * 0.8 + 0.4;
      this.opacity = Math.random() * 0.4 + 0.15;
      this.color = Math.random() > 0.5 ? '#d03cf5' : '#ff2a85'; // Purple or Pink
      this.type = Math.random() > 0.5 ? 'heart' : 'star';
      this.wiggle = Math.random() * 2;
      this.wiggleSpeed = Math.random() * 0.02 + 0.005;
      
      // Target velocities for mouse interaction damping
      this.vx = 0;
      this.vy = 0;
    }

    update() {
      this.y -= this.speed + this.vy;
      this.wiggle += this.wiggleSpeed;
      
      // Basic wiggle
      const baseWiggle = Math.sin(this.wiggle) * 0.4;
      this.x += baseWiggle + this.vx;

      // Mouse interactive displacement (push away)
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 180) {
          const force = (180 - dist) / 180;
          const angle = Math.atan2(dy, dx);
          
          // Add acceleration
          this.vx += Math.cos(angle) * force * 0.6;
          this.vy += Math.sin(angle) * force * 0.6;
        }
      }

      // Slowly damp the mouse velocities back to 0
      this.vx *= 0.92;
      this.vy *= 0.92;

      if (this.y < -20 || this.x < -20 || this.x > ambientCanvas.width + 20) {
        this.reset();
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = this.opacity;
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 8;

      if (this.type === 'heart') {
        // Draw Heart
        ctx.beginPath();
        const x = this.x;
        const y = this.y;
        const s = this.size;
        ctx.moveTo(x, y + s / 4);
        ctx.quadraticCurveTo(x, y, x + s / 4, y);
        ctx.quadraticCurveTo(x + s / 2, y, x + s / 2, y + s / 4);
        ctx.quadraticCurveTo(x + s / 2, y, x + s * 3/4, y);
        ctx.quadraticCurveTo(x + s, y, x + s, y + s / 4);
        ctx.quadraticCurveTo(x + s, y + s / 2, x + s * 3/4, y + s * 3/4);
        ctx.lineTo(x + s / 2, y + s);
        ctx.lineTo(x + s / 4, y + s * 3/4);
        ctx.quadraticCurveTo(x, y + s / 2, x, y + s / 4);
        ctx.closePath();
        ctx.fill();
      } else {
        // Draw Star
        ctx.beginPath();
        const cx = this.x;
        const cy = this.y;
        const spikes = 5;
        const outerRadius = this.size / 2;
        const innerRadius = this.size / 4;
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
          x = cx + Math.cos(rot) * outerRadius;
          y = cy + Math.sin(rot) * outerRadius;
          ctx.lineTo(x, y);
          rot += step;

          x = cx + Math.cos(rot) * innerRadius;
          y = cy + Math.sin(rot) * innerRadius;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Create particles
  const particles = [];
  const particleCount = 50;
  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }

  // Animation Loop: Mesh gradients + Floating particles
  const ambientCtx = ambientCanvas.getContext('2d');
  let meshTime = 0;
  function animateAmbient() {
    ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
    
    // Draw background base color
    ambientCtx.fillStyle = '#0a0316';
    ambientCtx.fillRect(0, 0, ambientCanvas.width, ambientCanvas.height);

    meshTime += 0.003;

    // Draw 3 animated glowing blobs
    const w = ambientCanvas.width;
    const h = ambientCanvas.height;
    const baseR = Math.min(w, h);
    
    const blobs = [
      {
        x: w * (0.5 + 0.3 * Math.sin(meshTime * 1.3)),
        y: h * (0.5 + 0.3 * Math.cos(meshTime * 0.7)),
        r: baseR * 0.65,
        colorL: 'rgba(208, 60, 245, 0.16)', // Neon purple
        colorR: 'rgba(208, 60, 245, 0)'
      },
      {
        x: w * (0.3 + 0.25 * Math.cos(meshTime * 1.1)),
        y: h * (0.3 + 0.2 * Math.sin(meshTime * 1.5)),
        r: baseR * 0.55,
        colorL: 'rgba(255, 42, 133, 0.13)', // Hot pink
        colorR: 'rgba(255, 42, 133, 0)'
      },
      {
        x: w * (0.7 + 0.2 * Math.sin(meshTime * 0.8)),
        y: h * (0.6 + 0.22 * Math.cos(meshTime * 1.2)),
        r: baseR * 0.6,
        colorL: 'rgba(52, 152, 219, 0.13)', // Royal blue
        colorR: 'rgba(52, 152, 219, 0)'
      }
    ];

    blobs.forEach(b => {
      const grad = ambientCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      grad.addColorStop(0, b.colorL);
      grad.addColorStop(1, b.colorR);
      ambientCtx.fillStyle = grad;
      ambientCtx.fillRect(0, 0, w, h);
    });

    particles.forEach(p => {
      p.update();
      p.draw(ambientCtx);
    });
    requestAnimationFrame(animateAmbient);
  }
  animateAmbient();

  // Makes the "NO" button run away from the cursor or finger touch anywhere on the screen (viewport)
  function makeButtonRunAway(button, clientX, clientY) {
    // Cache the original parent to restore it later
    if (!button.originalParent) {
      button.originalParent = button.parentElement;
    }
    
    // Reparent to body to escape parent transform/filter containing blocks
    if (button.parentElement !== document.body) {
      document.body.appendChild(button);
    }

    // Set position to fixed so it moves relative to the viewport
    button.style.position = 'fixed';
    button.style.zIndex = '9999';

    const pad = 30;
    const maxX = window.innerWidth - button.offsetWidth - pad;
    const maxY = window.innerHeight - button.offsetHeight - pad;

    let randomX, randomY;
    let attempts = 0;
    
    // Find a coordinate at least 150px away from the hover/tap point to prevent overlapping jumps
    do {
      randomX = Math.max(pad, Math.random() * maxX);
      randomY = Math.max(pad, Math.random() * maxY);
      attempts++;
    } while (
      clientX !== undefined && clientY !== undefined &&
      Math.sqrt(Math.pow(randomX + (button.offsetWidth/2) - clientX, 2) + Math.pow(randomY + (button.offsetHeight/2) - clientY, 2)) < 160 &&
      attempts < 12
    );

    button.style.left = `${randomX}px`;
    button.style.top = `${randomY}px`;
  }

  function registerRunawayEvents(buttonId) {
    const button = document.getElementById(buttonId);
    if (!button) return;

    const escapeHandler = (e) => {
      e.preventDefault();
      
      let clientX, clientY;
      if (e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      
      makeButtonRunAway(button, clientX, clientY);
    };

    button.addEventListener('mouseover', escapeHandler);
    button.addEventListener('touchstart', escapeHandler, { passive: false });
    button.addEventListener('click', escapeHandler);
  }

  // Set up runaway buttons
  registerRunawayEvents('btn-open-no');
  registerRunawayEvents('btn-quiz-no-1');
  registerRunawayEvents('btn-quiz-no-5');

  // YES button in opening
  btnOpenYes.addEventListener('click', () => {
    startMusic();
    navigateTo('sec-cake');
  });

  // --- 2. BIRTHDAY CAKE & BLOW CANDLE ---
  const cakeCountdown = document.getElementById('cake-countdown');
  const candleFlame = document.getElementById('candle-flame');
  const cakeStatusText = document.getElementById('cake-status-text');
  const micIndicator = document.getElementById('mic-indicator');

  function startCakeCountdown() {
    cakeCountdown.classList.remove('hidden');
    let count = 3;
    cakeCountdown.textContent = count;

    const interval = setInterval(() => {
      count--;
      if (count > 0) {
        cakeCountdown.textContent = count;
      } else {
        clearInterval(interval);
        cakeCountdown.classList.add('hidden');
        initCandleBlowing();
      }
    }, 1000);
  }

  function initCandleBlowing() {
    cakeStatusText.innerHTML = "Blow the candle 🕯️<br><small class='sub-msg'>Or tap/click the candle flame to blow!</small>";
    
    // Interactive fallback: click flame to blow out
    candleFlame.style.cursor = 'pointer';
    candleFlame.addEventListener('click', extinguishCandle);

    // Attempt microphone-based blow detection
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(stream => {
          state.micStream = stream;
          micIndicator.classList.remove('hidden');
          
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          state.micAudioCtx = new AudioContextClass();
          const source = state.micAudioCtx.createMediaStreamSource(stream);
          state.micAnalyser = state.micAudioCtx.createAnalyser();
          state.micAnalyser.fftSize = 512;
          
          source.connect(state.micAnalyser);
          detectBlow();
        })
        .catch(err => {
          console.warn("Microphone access denied or unsupported. Tap-to-blow enabled.");
        });
    }
  }

  function detectBlow() {
    if (state.candleBlown) return;

    const dataArray = new Uint8Array(state.micAnalyser.frequencyBinCount);
    state.micAnalyser.getByteFrequencyData(dataArray);

    // Blowing makes a high-frequency wind noise.
    // Calculate average amplitude in mid-to-high frequencies (e.g. indices 50 to 150)
    let sum = 0;
    const startBin = 40;
    const endBin = 150;
    for (let i = startBin; i < endBin; i++) {
      sum += dataArray[i];
    }
    const average = sum / (endBin - startBin);

    // Threshold for a solid puff of air (tweak value for sensitivity)
    const blowThreshold = 65; 
    if (average > blowThreshold) {
      extinguishCandle();
    } else {
      requestAnimationFrame(detectBlow);
    }
  }

  function extinguishCandle() {
    if (state.candleBlown) return;
    state.candleBlown = true;

    // Extinguish Flame
    candleFlame.style.animation = 'none';
    candleFlame.style.opacity = '0';
    
    // Stop Microphone listening
    if (state.micStream) {
      state.micStream.getTracks().forEach(track => track.stop());
    }
    if (state.micAudioCtx) {
      state.micAudioCtx.close();
    }
    micIndicator.classList.add('hidden');

    // Soft audio pluck as feedback
    playSparkleSound();

    // Trigger celebration effects
    cakeStatusText.innerHTML = "Confetti! 🎉 Make a wish ✨";
    startConfettiCelebration();

    // Show continue button
    btnCakeContinue.classList.remove('hidden');
    btnCakeContinue.classList.add('fade-in');
  }

  // Play a soft high sparkle chime when candle is blown
  function playSparkleSound() {
    if (!state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    
    // Arpeggio of sweet notes
    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    
    freqs.forEach((freq, idx) => {
      const time = now + idx * 0.08;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.05, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);
      
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start(time);
      osc.stop(time + 0.7);
    });
  }

  // Confetti particles logic
  const confettiParticles = [];
  const confettiCtx = confettiCanvas.getContext('2d');
  let confettiInterval = null;

  function resizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  class ConfettiParticle {
    constructor() {
      this.x = Math.random() * confettiCanvas.width;
      // Shoot up from the middle/bottom area
      this.y = confettiCanvas.height + 10;
      this.size = Math.random() * 8 + 6;
      this.color = `hsl(${Math.random() * 360}, 90%, 60%)`;
      this.speedX = (Math.random() - 0.5) * 12;
      this.speedY = -(Math.random() * 16 + 10);
      this.gravity = 0.38;
      this.rotation = Math.random() * 360;
      this.rotationSpeed = (Math.random() - 0.5) * 12;
      this.wobble = Math.random() * 10;
      this.wobbleSpeed = Math.random() * 0.05 + 0.02;
      
      // Shape type: 0 = rect, 1 = star, 2 = heart
      this.shapeType = Math.floor(Math.random() * 3);
    }

    update() {
      this.speedY += this.gravity;
      this.x += this.speedX + Math.sin(this.wobble) * 0.5;
      this.y += this.speedY;
      this.rotation += this.rotationSpeed;
      this.wobble += this.wobbleSpeed;
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation * Math.PI / 180);
      
      // 3D flip effect: stretch width using cosine of rotation
      const scaleX = Math.cos(this.rotation * 0.05);
      ctx.scale(scaleX, 1);
      
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 4;

      if (this.shapeType === 0) {
        // Draw 3D paper shred
        ctx.fillRect(-this.size/2, -this.size/2, this.size, this.size);
      } else if (this.shapeType === 1) {
        // Draw sparkle star
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.lineTo(0, -this.size / 2);
          ctx.rotate(Math.PI / 4);
          ctx.lineTo(0, -this.size / 6);
          ctx.rotate(Math.PI / 4);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // Draw small heart
        const s = this.size;
        ctx.beginPath();
        ctx.moveTo(0, -s / 4);
        ctx.quadraticCurveTo(0, -s / 2, s / 4, -s / 2);
        ctx.quadraticCurveTo(s / 2, -s / 2, s / 2, -s / 4);
        ctx.quadraticCurveTo(s / 2, s / 8, s / 4, s / 3);
        ctx.lineTo(0, s / 2);
        ctx.lineTo(-s / 4, s / 3);
        ctx.quadraticCurveTo(-s / 2, s / 8, -s / 2, -s / 4);
        ctx.quadraticCurveTo(-s / 2, -s / 2, -s / 4, -s / 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function startConfettiCelebration() {
    window.addEventListener('resize', resizeConfettiCanvas);
    resizeConfettiCanvas();

    // Burst initial load
    for (let i = 0; i < 100; i++) {
      confettiParticles.push(new ConfettiParticle());
    }

    // Keep adding more for a brief duration
    let additions = 0;
    confettiInterval = setInterval(() => {
      additions++;
      for (let i = 0; i < 15; i++) {
        confettiParticles.push(new ConfettiParticle());
      }
      if (additions > 12) {
        clearInterval(confettiInterval);
      }
    }, 150);

    animateConfetti();
  }

  let confettiAnimationId = null;
  function animateConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.update();
      p.draw(confettiCtx);

      // Remove off-screen particles
      if (p.y > confettiCanvas.height + 20) {
        confettiParticles.splice(i, 1);
      }
    }

    if (confettiParticles.length > 0) {
      confettiAnimationId = requestAnimationFrame(animateConfetti);
    } else {
      cancelAnimationFrame(confettiAnimationId);
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  btnCakeContinue.addEventListener('click', () => {
    navigateTo('sec-quiz');
  });

  // --- 3. FRIENDSHIP QUIZ SECTION ---
  const quizSlides = document.querySelectorAll('.quiz-slide');
  const quizProgress = document.getElementById('quiz-progress');
  const quizCurrentNum = document.getElementById('quiz-current-num');
  const quizCalculating = document.getElementById('quiz-calculating');
  const quizResult = document.getElementById('quiz-result');
  const resultScoreText = document.getElementById('result-score-text');

  // Register quiz options click
  document.querySelectorAll('.btn-quiz').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const slide = e.target.closest('.quiz-slide');
      const qNum = parseInt(slide.dataset.q);
      const answer = e.target.dataset.answer;

      // Filter out annoying runaway trigger clicks
      if (answer === 'no' || answer === 'no-chance') {
        return; // runaway logic handles this, user can't actually complete with this option
      }

      // Record selection / play cute feedback sound
      playShortPop();

      // Reset any runaway buttons so they return to their default layout flow
      const noButtons = ['btn-open-no', 'btn-quiz-no-1', 'btn-quiz-no-5'];
      noButtons.forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
          btn.style.position = '';
          btn.style.left = '';
          btn.style.top = '';
          btn.style.zIndex = '';
          if (btn.originalParent) {
            btn.originalParent.appendChild(btn);
            btn.originalParent = null;
          }
        }
      });

      if (qNum < 5) {
        // Go to next question slide
        const nextSlide = document.querySelector(`.quiz-slide[data-q="${qNum + 1}"]`);
        slide.classList.remove('active-slide');
        
        setTimeout(() => {
          nextSlide.classList.add('active-slide');
          state.quizCurrent = qNum + 1;
          quizCurrentNum.textContent = state.quizCurrent;
          quizProgress.style.width = `${(state.quizCurrent / 5) * 100}%`;
        }, 300);
      } else {
        // Complete Quiz -> Calculate Result
        slide.classList.remove('active-slide');
        showQuizCalculation();
      }
    });
  });

  function playShortPop() {
    if (!state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.1); // A5
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.03, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    
    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function showQuizCalculation() {
    quizProgress.style.width = '100%';
    quizCalculating.classList.remove('hidden');

    setTimeout(() => {
      quizCalculating.classList.add('hidden');
      quizResult.classList.remove('hidden');
      animateFriendshipScore();
    }, 2200); // Loader displays for 2.2 seconds
  }

  function animateFriendshipScore() {
    let score = 0;
    const target = 100;
    const duration = 1500;
    const intervalTime = 30;
    const step = target / (duration / intervalTime);

    const interval = setInterval(() => {
      score += step;
      if (score >= target) {
        clearInterval(interval);
        resultScoreText.innerHTML = "∞ / 100 💜";
        // Final heart burst sound
        playCelebrationSound();
      } else {
        resultScoreText.textContent = `${Math.floor(score)} / 100`;
      }
    }, intervalTime);
  }

  function playCelebrationSound() {
    if (!state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C major chords
    notes.forEach((freq, idx) => {
      const time = now + idx * 0.05;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.05, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.8);
      
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start(time);
      osc.stop(time + 0.9);
    });
  }

  btnQuizContinue.addEventListener('click', () => {
    navigateTo('sec-memory');
  });

  // --- 4. MEMORY TIMELINE SECTION ---
  function triggerTimelineAnimations() {
    const timelineItems = document.querySelectorAll('.timeline-item');
    timelineItems.forEach((item, idx) => {
      setTimeout(() => {
        item.classList.add('show-item');
      }, 300 + idx * 600); // staggered entrance
    });
  }

  btnMemoryContinue.addEventListener('click', () => {
    navigateTo('sec-wish');
  });

  // --- 5. MAIN BIRTHDAY WISH LETTER (TYPING EFFECT) ---
  const letterText = `Dear Monish eh, 💜

Happy Birthday! 🎉🎂

I just wanted to tell you something from my heart.

Thank you for always being there for me. No matter what I go through, you've always stood by my side. Because of you, I never really felt alone. Whenever I needed someone to talk to, you somehow made everything feel a little better. ✨

We've known each other since our school days, and I'm really grateful that life brought us this close. One thing I've realized is that whenever we don't talk for a day, it just doesn't feel complete.

I hope this bond never changes. No matter where life takes us, I want you to always be my best friend, and I'll always be the same friend for you. 💜

Happy Birthday once again, Monika! 🎂💜

With Love,
Your Erumaa :,
Josh 🐃`;

  const typedContentEl = document.getElementById('typed-letter-content');
  const letterFooter = document.getElementById('letter-footer');

  function startLetterTyping() {
    typedContentEl.textContent = '';
    letterFooter.classList.add('hidden');
    
    let charIndex = 0;
    
    function type() {
      if (charIndex < letterText.length) {
        typedContentEl.textContent += letterText.charAt(charIndex);
        charIndex++;
        
        // Slightly random delay to mimic human handwriting/typing rhythm
        let nextDelay = 40 + Math.random() * 30;
        
        // Pause slightly longer on punctuation for emotional pacing
        const lastChar = letterText.charAt(charIndex - 1);
        if (lastChar === '.' || lastChar === ',' || lastChar === '!') {
          nextDelay = 400;
        } else if (lastChar === '\n') {
          nextDelay = 300;
        }

        // Clicky synth sounds for typing letters
        if (Math.random() > 0.7) {
          playTypeSound();
        }

        setTimeout(type, nextDelay);
      } else {
        // Typing finished -> Show exit button
        letterFooter.classList.remove('hidden');
      }
    }

    // Delay start of typing slightly to let the card load
    setTimeout(type, 1000);
  }

  function playTypeSound() {
    if (!state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    
    // Create soft white noise buffer for realistic pencil scratching
    const bufferSize = state.audioCtx.sampleRate * 0.06; // 60ms scratch sound
    const buffer = state.audioCtx.createBuffer(1, bufferSize, state.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = state.audioCtx.createBufferSource();
    noise.buffer = buffer;
    
    // Bandpass filter to model acoustic resonance of pencil-on-paper
    const filter = state.audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600 + Math.random() * 800, now);
    filter.Q.setValueAtTime(4, now);
    
    const gain = state.audioCtx.createGain();
    gain.gain.setValueAtTime(0, now);
    // Extremely subtle gain so it's a soft background texture
    gain.gain.linearRampToValueAtTime(0.01 + Math.random() * 0.008, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(state.audioCtx.destination);
    
    noise.start(now);
  }

  btnWishExit.addEventListener('click', () => {
    navigateTo('sec-exit');
  });

  // --- 6. EXIT SURPRISE VIDEO & SURPRISES ---
  const funnyCanvas = document.getElementById('funny-video-placeholder');
  const surpriseVideo = document.getElementById('surprise-video');
  let canvasMemeInterval = null;

  // Graceful fallback if video fails to load/decode dynamically
  surpriseVideo.addEventListener('error', () => {
    console.warn("Video file error triggered. Fallback to cozy lofi canvas loop.");
    surpriseVideo.classList.add('hidden');
    funnyCanvas.classList.remove('hidden');
    startCanvasMemeLoop();
  });

  // Reveal final exit option once the video has finished playing in full
  surpriseVideo.addEventListener('ended', () => {
    btnFinalExit.classList.remove('hidden');
    btnFinalExit.classList.add('fade-in');
  });

  btnPlaySurprise.addEventListener('click', () => {
    exitWaitView.classList.add('hidden');
    exitVideoView.classList.remove('hidden');
    exitVideoView.classList.add('fade-in');

    // Temporarily stop the background music to avoid clashing with the video audio
    stopMusic();

    // Attempt video playback
    surpriseVideo.play()
      .then(() => {
        // If video successfully loaded, hide canvas and show video element
        funnyCanvas.classList.add('hidden');
        surpriseVideo.classList.remove('hidden');
      })
      .catch(err => {
        // Video file missing/failed, proceed with beautiful canvas backup lofi scene
        console.warn("Video play failed (likely assets/surprise.mp4 missing). Launching canvas meme animation loop.");
        startCanvasMemeLoop();
      });
  });

  // Fun fallback canvas animation: Drawing a cozy portrait lofi bedroom scene
  function startCanvasMemeLoop() {
    const ctx = funnyCanvas.getContext('2d');
    funnyCanvas.width = 270;
    funnyCanvas.height = 480;

    let frame = 0;

    function drawFrame() {
      // 1. Deep night sky background (window view)
      ctx.fillStyle = '#0b0b1a';
      ctx.fillRect(0, 0, funnyCanvas.width, funnyCanvas.height);

      // Twinkling stars outside window
      const stars = [
        { x: 30, y: 50, size: 2 },
        { x: 70, y: 90, size: 1.5 },
        { x: 120, y: 40, size: 2.5 },
        { x: 180, y: 80, size: 1 },
        { x: 220, y: 60, size: 2 }
      ];
      stars.forEach((s, idx) => {
        const alpha = 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.05 + idx));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Yellow crescent moon
      ctx.fillStyle = '#fcd043';
      ctx.shadowColor = '#fcd043';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(180, 70, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b0b1a';
      ctx.beginPath();
      ctx.arc(174, 67, 12, 0, Math.PI * 2);
      ctx.fill();

      // Tree silhouette
      ctx.fillStyle = '#05050e';
      ctx.beginPath();
      ctx.moveTo(15, 240);
      ctx.quadraticCurveTo(45, 120, 65, 100);
      ctx.quadraticCurveTo(80, 130, 110, 240);
      ctx.closePath();
      ctx.fill();

      // 2. Cozy Lofi Room interior walls (surrounding the window)
      ctx.fillStyle = '#1e162d'; // Dark violet walls
      ctx.fillRect(0, 0, funnyCanvas.width, funnyCanvas.height);
      
      // Cut out the window viewport (portrait shape)
      ctx.save();
      ctx.beginPath();
      ctx.rect(20, 20, 230, 200);
      ctx.clip();
      
      // Redraw sky & moon & stars again clipped inside window
      ctx.fillStyle = '#0b0b1a';
      ctx.fillRect(0, 0, funnyCanvas.width, funnyCanvas.height);
      stars.forEach((s, idx) => {
        const alpha = 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.04 + idx));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
      // Moon
      ctx.fillStyle = '#fcd043';
      ctx.shadowColor = '#fcd043';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(180, 70, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b0b1a';
      ctx.beginPath();
      ctx.arc(133, 47, 15, 0, Math.PI * 2);
      ctx.fill();
      // Tree
      ctx.fillStyle = '#05050e';
      ctx.beginPath();
      ctx.moveTo(15, 240);
      ctx.quadraticCurveTo(45, 120, 65, 100);
      ctx.quadraticCurveTo(80, 130, 110, 240);
      ctx.closePath();
      ctx.fill();
      
      ctx.restore();

      // Window Frame
      ctx.strokeStyle = '#2d2244';
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 230, 200);
      // Window panes divide
      ctx.beginPath();
      ctx.moveTo(20 + 115, 20);
      ctx.lineTo(20 + 115, 220);
      ctx.moveTo(20, 20 + 100);
      ctx.lineTo(250, 20 + 100);
      ctx.stroke();

      // Sleeping orange cat on sill
      ctx.fillStyle = '#e67e22'; // Orange cat
      ctx.beginPath();
      ctx.ellipse(90, 212, 18, 9, 0, 0, Math.PI * 2); // body
      ctx.arc(105, 207, 7, 0, Math.PI * 2); // head
      ctx.fill();
      // Cat ears
      ctx.beginPath();
      ctx.moveTo(101, 202); ctx.lineTo(103, 197); ctx.lineTo(105, 201);
      ctx.moveTo(107, 202); ctx.lineTo(109, 197); ctx.lineTo(111, 201);
      ctx.fillStyle = '#d35400';
      ctx.fill();
      // Cat tail wrapping
      ctx.strokeStyle = '#e67e22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(74, 212, 5, Math.PI, Math.PI*2);
      ctx.stroke();
      
      // Cat breathing rise & fall
      const breathe = Math.sin(frame * 0.08) * 0.7;
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.ellipse(90, 212, 18, 9 + breathe, 0, 0, Math.PI * 2);
      ctx.fill();

      // Desk at the bottom half (y: 240 to 480)
      ctx.fillStyle = '#2d1e3d'; // Desk wood
      ctx.fillRect(0, 240, funnyCanvas.width, 240);
      ctx.fillStyle = '#1f132b'; // Darker bevel
      ctx.fillRect(0, 240, funnyCanvas.width, 6);

      // Cozy desk lamp glowing
      ctx.fillStyle = '#f1c40f'; // Lamp base
      ctx.fillRect(200, 290, 25, 6);
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(212, 290);
      ctx.quadraticCurveTo(230, 260, 195, 245); // neck
      ctx.stroke();
      // Lamp head
      ctx.fillStyle = '#ff7675';
      ctx.beginPath();
      ctx.arc(195, 245, 12, Math.PI * 1.1, Math.PI * 2.1);
      ctx.fill();
      
      // Warm yellow lamp light cone
      ctx.fillStyle = 'rgba(241, 196, 15, 0.13)';
      ctx.beginPath();
      ctx.moveTo(195, 250);
      ctx.lineTo(20, 480);
      ctx.lineTo(260, 480);
      ctx.closePath();
      ctx.fill();

      // Laptop/Notebook open on desk
      ctx.fillStyle = '#7f8c8d'; // Grey laptop base
      ctx.beginPath();
      ctx.moveTo(60, 320);
      ctx.lineTo(150, 320);
      ctx.lineTo(170, 345);
      ctx.lineTo(40, 345);
      ctx.closePath();
      ctx.fill();
      // Laptop screen open
      ctx.fillStyle = '#95a5a6';
      ctx.beginPath();
      ctx.moveTo(60, 320);
      ctx.lineTo(150, 320);
      ctx.lineTo(140, 270);
      ctx.lineTo(70, 270);
      ctx.closePath();
      ctx.fill();
      // Glowing screen reflection
      ctx.fillStyle = 'rgba(208, 60, 245, 0.25)'; // Purple glow
      ctx.beginPath();
      ctx.moveTo(65, 315);
      ctx.lineTo(145, 315);
      ctx.lineTo(136, 275);
      ctx.lineTo(74, 275);
      ctx.closePath();
      ctx.fill();

      // Floating music notes rising from laptop
      ctx.fillStyle = 'rgba(208, 60, 245, 0.7)';
      ctx.font = '16px Arial';
      const noteY = 260 - (frame % 80) * 0.8;
      const noteX = 100 + Math.sin(frame * 0.05) * 15;
      const noteAlpha = 1 - (frame % 80) / 80;
      ctx.fillStyle = `rgba(208, 60, 245, ${noteAlpha})`;
      ctx.fillText(frame % 160 > 80 ? '♪' : '♫', noteX, noteY);

      // Cozy tea cup steaming
      ctx.fillStyle = '#ff7675'; // Pink cup
      ctx.fillRect(170, 310, 16, 14);
      // Steam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1.5;
      const steamWobble = Math.sin(frame * 0.1) * 2;
      ctx.beginPath();
      ctx.moveTo(178, 305);
      ctx.bezierCurveTo(178 + steamWobble, 298, 178 - steamWobble, 292, 178, 285);
      ctx.stroke();

      // Scanlines overlay
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      for (let y = 0; y < funnyCanvas.height; y += 4) {
        ctx.fillRect(0, y, funnyCanvas.width, 2);
      }

      // Title text (Cozy lofi style)
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(208, 60, 245, 0.8)';
      ctx.shadowBlur = 6;
      ctx.font = 'bold 12px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CRITICAL ERROR: BEST FRIEND TOO AWESOME 🚨', funnyCanvas.width / 2, funnyCanvas.height - 45);
      
      ctx.font = '11px Outfit, sans-serif';
      ctx.fillStyle = '#cfa9df';
      ctx.shadowBlur = 0;
      ctx.fillText('(Happy Birthday Monika! 💜 You are the best!)', funnyCanvas.width / 2, funnyCanvas.height - 20);

      frame++;
    }

    canvasMemeInterval = setInterval(drawFrame, 1000 / 30); // 30 FPS

    // Reveal final exit option after 6 seconds of fallback animation
    setTimeout(() => {
      btnFinalExit.classList.remove('hidden');
      btnFinalExit.classList.add('fade-in');
    }, 6000);

    funnyCanvas.addEventListener('dblclick', () => {
      alert("Hope you're smiling right now! 💜");
    });
  }

  btnFinalExit.addEventListener('click', () => {
    // Clear meme animation loop if running
    if (canvasMemeInterval) {
      clearInterval(canvasMemeInterval);
    }
    
    // Pause video
    surpriseVideo.pause();

    // Show fullscreen troll overlay
    const trollOverlay = document.getElementById('troll-overlay');
    trollOverlay.classList.remove('hidden');
    trollOverlay.offsetHeight; // force reflow
    trollOverlay.classList.add('active');

    // Play a silly sound plip for transition feedback
    playShortPop();

    // Hold troll screen for 4 seconds, then return home and reset all states
    setTimeout(() => {
      trollOverlay.classList.remove('active');
      setTimeout(() => {
        trollOverlay.classList.add('hidden');
      }, 500);

      // Reset state variables
      state.quizScore = 0;
      state.quizCurrent = 1;
      state.candleBlown = false;

      // Reset HTML element states
      candleFlame.style.animation = '';
      candleFlame.style.opacity = '1';
      cakeStatusText.innerHTML = "Wait for the countdown... 🕯️";
      btnCakeContinue.classList.add('hidden');

      quizProgress.style.width = '20%';
      quizCurrentNum.textContent = '1';
      document.querySelectorAll('.quiz-slide').forEach((s, idx) => {
        if (idx === 0) s.classList.add('active-slide');
        else s.classList.remove('active-slide');
      });
      quizCalculating.classList.add('hidden');
      quizResult.classList.add('hidden');

      document.querySelectorAll('.timeline-item').forEach(item => {
        item.classList.remove('show-item');
      });

      typedContentEl.textContent = '';
      letterFooter.classList.add('hidden');

      exitWaitView.classList.remove('hidden');
      exitVideoView.classList.add('hidden');
      exitGoodbyeView.classList.add('hidden');

      // Reset background music playhead
      bgMusic.currentTime = 0;

      // Navigate to opening page
      navigateTo('sec-opening');
    }, 4000); // 4 seconds reading window
  });

  // Replay from start resets the entire application state
  btnRestart.addEventListener('click', () => {
    // Reset background music playhead
    bgMusic.currentTime = 0;

    // Reset state
    state.quizScore = 0;
    state.quizCurrent = 1;
    state.candleBlown = false;

    // Reset HTML states
    candleFlame.style.animation = '';
    candleFlame.style.opacity = '1';
    cakeStatusText.innerHTML = "Wait for the countdown... 🕯️";
    btnCakeContinue.classList.add('hidden');

    quizProgress.style.width = '20%';
    quizCurrentNum.textContent = '1';
    document.querySelectorAll('.quiz-slide').forEach((s, idx) => {
      if (idx === 0) s.classList.add('active-slide');
      else s.classList.remove('active-slide');
    });
    quizCalculating.classList.add('hidden');
    quizResult.classList.add('hidden');

    document.querySelectorAll('.timeline-item').forEach(item => {
      item.classList.remove('show-item');
    });

    typedContentEl.textContent = '';
    letterFooter.classList.add('hidden');

    exitWaitView.classList.remove('hidden');
    exitVideoView.classList.add('hidden');
    exitGoodbyeView.classList.add('hidden');

    navigateTo('sec-opening');
  });
});
