'use strict';

// Source filters remain optional: every skill is visible without JavaScript.
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const skillCards = [...document.querySelectorAll('.skill-card')];
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let count = 0;
    skillCards.forEach(card => {
      card.hidden = filter !== 'all' && card.dataset.source !== filter;
      if (card.hidden) card.querySelector('video').pause();
      else count += 1;
    });
    document.getElementById('skill-count').textContent = `${count} ${count === 1 ? 'skill' : 'skills'}`;
  });
});

const comparisonVideos = [...document.querySelectorAll('#comparison-videos video')];
const playButton = document.getElementById('play-comparison');
const restartButton = document.getElementById('restart-comparison');
const comparisonStatus = document.getElementById('comparison-status');
let playbackRequest = 0;
let comparisonPlaying = false;

function pauseComparison(message = 'Comparison paused.') {
  playbackRequest += 1;
  comparisonPlaying = false;
  comparisonVideos.forEach(video => video.pause());
  playButton.disabled = false;
  restartButton.disabled = false;
  comparisonStatus.textContent = message;
}

function waitForMedia(video) {
  if (video.readyState >= 3) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      video.removeEventListener('canplay', ready);
      video.removeEventListener('error', failed);
    };
    const ready = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error('Video could not be loaded.')); };
    const timeout = setTimeout(failed, 30000);
    video.addEventListener('canplay', ready, { once: true });
    video.addEventListener('error', failed, { once: true });
    video.preload = 'auto';
    video.load();
  });
}

function rewind(video) {
  if (video.currentTime === 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => { clearTimeout(timeout); resolve(); };
    const timeout = setTimeout(() => {
      video.removeEventListener('seeked', done);
      reject(new Error('Video seek timed out.'));
    }, 10000);
    video.addEventListener('seeked', done, { once: true });
    video.currentTime = 0;
  });
}

async function playComparison() {
  pauseComparison('Loading the four videos…');
  const request = playbackRequest;
  playButton.disabled = true;
  restartButton.disabled = true;
  try {
    await Promise.all(comparisonVideos.map(waitForMedia));
    if (request !== playbackRequest) return;
    await Promise.all(comparisonVideos.map(rewind));
    if (request !== playbackRequest) return;
    // The source clips already contain 2× playback; do not double it again.
    await Promise.all(comparisonVideos.map(video => video.play()));
    if (request !== playbackRequest) {
      comparisonVideos.forEach(video => video.pause());
      return;
    }
    comparisonPlaying = true;
    comparisonStatus.textContent = 'Playing together · recordings rendered at 2× speed.';
  } catch (error) {
    if (request !== playbackRequest) return;
    pauseComparison('Unable to start all videos. Try again, or use each video’s controls.');
  } finally {
    if (request === playbackRequest) {
      playButton.disabled = false;
      restartButton.disabled = false;
    }
  }
}
playButton.addEventListener('click', playComparison);
restartButton.addEventListener('click', playComparison);
document.getElementById('pause-comparison').addEventListener('click', () => pauseComparison());
comparisonVideos.forEach(video => video.addEventListener('ended', () => {
  if (comparisonVideos.every(item => item.ended)) {
    comparisonPlaying = false;
    comparisonStatus.textContent = 'Comparison finished. Play together to watch again.';
  }
}));

// Stop playback when a clip leaves the viewport; never autoplay a wall of videos.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) entry.target.pause();
    });
  }, { threshold: 0 });
  document.querySelectorAll('video').forEach(video => {
    // The hero background manages its own playback (see the end of this file).
    if (!comparisonVideos.includes(video) && !video.closest('.hero-mosaic')) observer.observe(video);
  });
  const comparisonObserver = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting && comparisonPlaying) pauseComparison();
  }, { threshold: 0 });
  comparisonObserver.observe(document.getElementById('comparison-videos'));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    document.querySelectorAll('video').forEach(video => video.pause());
    pauseComparison();
  }
});

function legacyCopy(text) {
  const input = document.createElement('textarea');
  input.value = text;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand('copy');
  input.remove();
  if (!copied) throw new Error('Clipboard unavailable');
}
document.getElementById('copy-bibtex').addEventListener('click', async () => {
  const button = document.getElementById('copy-bibtex');
  const text = document.getElementById('bibtex-code').textContent;
  const status = document.getElementById('copy-status');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); }
      catch { legacyCopy(text); }
    } else legacyCopy(text);
    button.textContent = 'Copied';
    status.textContent = 'BibTeX copied to clipboard.';
    setTimeout(() => { button.textContent = 'Copy BibTeX'; }, 2000);
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('bibtex-code'));
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Select and copy the highlighted citation.';
  }
});

// Highlight the section-nav link for the section in the middle of the viewport.
const navBar = document.querySelector('.section-nav .container');
const navLinks = [...document.querySelectorAll('.section-nav a[href^="#"]')];
const navSections = navLinks.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (navBar && navSections.length && 'IntersectionObserver' in window) {
  const inBand = new Set();
  let activeId = null;
  const setActive = id => {
    if (id === activeId) return;
    activeId = id;
    navLinks.forEach(link => {
      const active = link.hash === `#${id}`;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
        // On narrow screens the nav scrolls sideways; keep the active link in view.
        if (navBar.scrollWidth > navBar.clientWidth) {
          const left = link.offsetLeft - (navBar.clientWidth - link.offsetWidth) / 2;
          navBar.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => (entry.isIntersecting ? inBand.add(entry.target) : inBand.delete(entry.target)));
    const current = navSections.find(section => inBand.has(section));
    setActive(current ? current.id : null);
  }, { rootMargin: '-45% 0px -50% 0px' });
  navSections.forEach(section => spy.observe(section));
}

// Show the back-to-top button once the reader is past the full-screen hero.
const toTop = document.querySelector('.scroll-to-top');
if (toTop) {
  let ticking = false;
  const updateToTop = () => {
    ticking = false;
    toTop.classList.toggle('is-visible', window.scrollY > window.innerHeight);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateToTop);
    }
  }, { passive: true });
  updateToTop();
}

// Full-screen hero: muted real-robot loops behind the title that play only while on screen.
// Reduced-motion and data-saver visitors see the poster frames until they press "Play".
const hero = document.querySelector('.hero-stage');
if (hero) {
  const clips = [...hero.querySelectorAll('.hero-mosaic video')];
  const toggle = hero.querySelector('.hero-toggle');
  const label = toggle.querySelector('span');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  let wanted = !reduceMotion && !saveData;
  let inView = true;
  const render = () => {
    const action = wanted ? 'Pause' : 'Play';
    toggle.dataset.playing = String(wanted);
    label.textContent = action;
    toggle.setAttribute('aria-label', `${action} background videos`);
  };
  const sync = () => {
    const play = wanted && inView && !document.hidden;
    clips.forEach(clip => {
      if (!play) {
        clip.pause();
        return;
      }
      clip.muted = true;
      clip.preload = 'auto';
      const started = clip.play();
      // Autoplay can be refused (for example in iOS Low Power Mode); offer the button instead.
      if (started) {
        started.catch(error => {
          if (error && error.name === 'NotAllowedError') {
            wanted = false;
            render();
          }
        });
      }
    });
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    wanted = !wanted;
    render();
    sync();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.1 }).observe(hero);
  }
  document.addEventListener('visibilitychange', sync);
  render();
  sync();
}
