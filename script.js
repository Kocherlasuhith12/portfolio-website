(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('.site-header');
  const navToggle = document.querySelector('.nav-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const navLinks = [...document.querySelectorAll('.nav-menu a')];
  const toast = document.getElementById('toast');
  let toastTimer;

  const showToast = (message) => {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 4500);
  };

  const closeMenu = () => {
    if (!navMenu || !navToggle) return;
    navMenu.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  };

  navToggle?.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!open));
    navMenu?.classList.toggle('open', !open);
    document.body.classList.toggle('menu-open', !open);
  });

  navLinks.forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  const updateHeader = () => header?.classList.toggle('scrolled', window.scrollY > 16);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const portrait = document.getElementById('portrait-stage');
  if (portrait && !reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    portrait.addEventListener('pointermove', (event) => {
      const bounds = portrait.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 12;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 10;
      portrait.style.setProperty('--portrait-x', `${x.toFixed(2)}px`);
      portrait.style.setProperty('--portrait-y', `${y.toFixed(2)}px`);
    });
    portrait.addEventListener('pointerleave', () => {
      portrait.style.setProperty('--portrait-x', '0px');
      portrait.style.setProperty('--portrait-y', '0px');
    });
  }

  // Re-align deep links after local webfonts finish loading and the page height settles.
  if (window.location.hash) {
    const alignDeepLink = () => document.querySelector(window.location.hash)?.scrollIntoView();
    if (document.fonts?.ready) document.fonts.ready.then(alignDeepLink);
    else window.addEventListener('load', alignDeepLink, { once: true });
  }

  let lenis = null;
  if (!reducedMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = href === '#top' ? document.body : document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        lenis.scrollTo(target, { offset: href === '#top' ? 0 : -72 });
      });
    });
  }

  const reveals = document.querySelectorAll('.reveal');
  if (reducedMotion) {
    reveals.forEach((element) => element.classList.add('visible'));
  } else if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // Top scroll progress bar
    const progressBar = document.getElementById('scroll-progress');
    if (progressBar) {
      gsap.to(progressBar, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25
        }
      });
    }

    // Subtle parallax on ambient blobs & side rails
    document.querySelectorAll('.bg-blobs .blob').forEach((blob, index) => {
      gsap.to(blob, {
        y: (index % 2 === 0 ? -1 : 1) * 90,
        x: (index % 2 === 0 ? 1 : -1) * 35,
        ease: 'none',
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.2
        }
      });
    });

    gsap.to('.side-text-left', {
      y: -60,
      ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 }
    });
    gsap.to('.side-text-right', {
      y: 60,
      ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 }
    });

    // Hero entrance choreography
    const heroCopyReveals = [...document.querySelectorAll('.hero-copy .reveal')];
    const heroAside = document.querySelector('.hero-aside.reveal');
    const batchTargets = new Set([
      ...heroCopyReveals,
      ...(heroAside ? [heroAside] : []),
      ...document.querySelectorAll('.overview-card.reveal, .project-card.reveal, .skill-card.reveal, .achievement-list li.reveal')
    ]);
    const genericReveals = [...reveals].filter((el) => !batchTargets.has(el));

    gsap.set([...heroCopyReveals, ...genericReveals], { opacity: 0, y: 28 });
    if (heroAside) gsap.set(heroAside, { opacity: 0, x: 32, scale: 0.98 });

    if (heroCopyReveals.length) {
      gsap.to(heroCopyReveals, {
        opacity: 1,
        y: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform',
        onComplete: () => heroCopyReveals.forEach((el) => el.classList.add('visible'))
      });
    }

    if (heroAside) {
      gsap.to(heroAside, {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.95,
        delay: 0.2,
        ease: 'power3.out',
        clearProps: 'transform',
        onComplete: () => heroAside.classList.add('visible')
      });
    }

    // Staggered grid batches (overview, projects, skills, achievements)
    const setupBatch = (selector, fromVars, stagger = 0.09) => {
      const items = document.querySelectorAll(selector);
      if (!items.length) return;
      gsap.set(items, fromVars);
      ScrollTrigger.batch(items, {
        start: 'top 87%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.72,
            stagger,
            ease: 'power3.out',
            clearProps: 'transform',
            onComplete: () => batch.forEach((el) => el.classList.add('visible'))
          });
        }
      });
    };

    setupBatch('.overview-card.reveal', { opacity: 0, y: 36, scale: 0.97 }, 0.11);
    setupBatch('.project-card.reveal', { opacity: 0, y: 36, scale: 0.98 }, 0.1);
    setupBatch('.skill-card.reveal', { opacity: 0, y: 28, scale: 0.97 }, 0.07);
    setupBatch('.achievement-list li.reveal', { opacity: 0, y: 24 }, 0.1);

    // Remaining individual reveal blocks
    genericReveals.forEach((el) => {
      gsap.to(el, {
        opacity: 1,
        y: 0,
        duration: 0.72,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true
        },
        onComplete: () => el.classList.add('visible')
      });
    });

    // Experience metrics count-up (800+, 450+, 6)
    document.querySelectorAll('.experience-metrics strong').forEach((stat) => {
      const raw = stat.textContent.trim();
      const match = raw.match(/^(\d+)(.*)$/);
      if (!match) return;
      const target = Number(match[1]);
      const suffix = match[2] || '';
      const counter = { val: 0 };
      gsap.to(counter, {
        val: target,
        duration: 1.4,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: stat,
          start: 'top 88%',
          once: true
        },
        onUpdate: () => {
          stat.textContent = `${Math.round(counter.val)}${suffix}`;
        }
      });
    });

    // Staggered experience responsibility items
    const responsibilities = document.querySelectorAll('.responsibility-list li');
    if (responsibilities.length) {
      gsap.set(responsibilities, { opacity: 0, x: -16 });
      ScrollTrigger.batch(responsibilities, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            x: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform'
          });
        }
      });
    }
  } else {
    if (lenis) {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }

    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach((element) => revealObserver.observe(element));
    } else {
      reveals.forEach((element) => element.classList.add('visible'));
    }
  }

  const sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-25% 0px -65% 0px', threshold: 0 });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  document.querySelectorAll('[data-resume]').forEach((link) => {
    link.addEventListener('click', async (event) => {
      if (window.location.protocol === 'file:') return;
      event.preventDefault();
      const resumeUrl = link.getAttribute('href');
      try {
        const response = await fetch(resumeUrl, { method: 'HEAD' });
        if (response.ok) {
          const download = document.createElement('a');
          download.href = resumeUrl;
          download.download = '';
          document.body.appendChild(download);
          download.click();
          download.remove();
          return;
        }
      } catch (_) {
        // The user-facing notice below handles missing or unreachable files.
      }
      showToast('The final resume PDF has not been added yet. Add it to the resumes folder and this download will activate automatically.');
    });
  });

  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const submitButton = form?.querySelector('button[type="submit"]');
  let lastSubmission = 0;

  const messages = {
    name: 'Please enter at least 2 characters.',
    email: 'Please enter a valid email address.',
    subject: 'Please enter a subject of at least 3 characters.',
    message: 'Please enter a message of at least 10 characters.'
  };

  const validateField = (field) => {
    const wrapper = field.closest('.field');
    const error = wrapper?.querySelector('.field-error');
    const valid = field.checkValidity();
    wrapper?.classList.toggle('invalid', !valid);
    field.setAttribute('aria-invalid', String(!valid));
    if (error) error.textContent = valid ? '' : messages[field.name];
    return valid;
  };

  form?.querySelectorAll('input:not(.honeypot), textarea').forEach((field) => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.closest('.field')?.classList.contains('invalid')) validateField(field);
    });
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (form.elements.company.value) return;

    const fields = [...form.querySelectorAll('input:not(.honeypot), textarea')];
    const valid = fields.map(validateField).every(Boolean);
    if (!valid) {
      status.textContent = 'Please correct the highlighted fields.';
      status.className = 'form-status error';
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const now = Date.now();
    if (now - lastSubmission < 30000) {
      status.textContent = 'Please wait a moment before sending another message.';
      status.className = 'form-status error';
      return;
    }

    lastSubmission = now;
    submitButton.disabled = true;
    submitButton.textContent = 'Opening email…';
    const data = new FormData(form);
    const subject = encodeURIComponent(data.get('subject'));
    const body = encodeURIComponent(`Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`);
    window.location.href = `mailto:kocherlasravan@gmail.com?subject=${subject}&body=${body}`;
    status.textContent = 'Your email app has been opened with the message ready to send.';
    status.className = 'form-status success';
    window.setTimeout(() => {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Send Message <span aria-hidden="true">↗</span>';
    }, 2500);
  });

  document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
    link.addEventListener('click', () => {
      const email = link.getAttribute('href').replace(/^mailto:/i, '').split('?')[0];
      if (!email) return;
      navigator.clipboard?.writeText(email).catch(() => {});
      showToast(`Email copied: ${email}`);
    });
  });

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Vanta.js 3D Interactive Background (with Canvas Particle Fallback)
  const vantaEl = document.getElementById('vanta-bg');
  let vantaActive = false;
  if (vantaEl && !reducedMotion && typeof window.VANTA?.NET === 'function') {
    try {
      window.VANTA.NET({
        el: vantaEl,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.0,
        minWidth: 200.0,
        scale: 1.0,
        scaleMobile: 1.0,
        color: 0xe44628,
        backgroundColor: 0xf3efe7,
        points: 11.0,
        maxDistance: 23.0,
        spacing: 16.0,
        showDots: true
      });
      vantaActive = true;
    } catch (_) {
      vantaActive = false;
    }
  }

  const canvas = document.getElementById('bg-canvas');
  if (canvas && vantaActive) {
    canvas.style.display = 'none';
  } else if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    const maxParticles = 65;
    
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();
    
    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 0.35;
        this.vy = (Math.random() - 0.5) * 0.35;
        this.r = Math.random() * 2 + 0.8;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(228, 70, 40, 0.16)';
        ctx.fill();
      }
    }
    
    for (let i = 0; i < maxParticles; i++) {
      particles.push(new Particle());
    }
    
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.update();
        p.draw();
        
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(23, 21, 18, ${0.06 * (1 - dist / 110)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(animate);
    };
    animate();
  }
})();
