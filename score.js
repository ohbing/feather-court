const score = (() => {
  'use strict';

  const TRACKS = [
    '01-unpainted-feather.mp3',
    '02-dream-of-daylight.mp3',
    '03-everrain.mp3',
    '04-countertide.mp3',
    '05-drowned-divinity.mp3',
    '06-after-rain.mp3'
  ];

  const STORAGE_KEY = 'feathercourt_ost_muted';
  const PEAK_VOLUME = 0.20;
  const PAUSE_DUCK = 0.42;
  const DUCK_TIME = 0.22;
  const NORMAL_FADE = 0.28;
  const FAST_FADE = 0.16;
  const INITIAL_FADE = 0.12;
  const RESUME_FADE = 0.10;

  let targetIndex = 0;
  let hasResolved = false;
  let muted = loadMuted();
  let started = false;
  let duck = 1;

  let decks = null;
  let active = null;
  let outgoing = null;
  let pending = null;

  let blocked = false;
  let failedTrack = -1;
  let endingFinished = false;

  function loadMuted() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function saveMuted(value) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
      }
    } catch (_) {}
  }

  function clamp01(v) {
    return v <= 0 ? 0 : v >= 1 ? 1 : v;
  }

  function smoothGain(g) {
    const t = clamp01(g);
    return t * t * (3 - 2 * t);
  }

  function isHidden() {
    return typeof document !== 'undefined' && Boolean(document.hidden);
  }

  function resolveUrl(idx) {
    const file = TRACKS[idx];
    return typeof src === 'function' ? src(file) : 'assets/' + file;
  }

  function fadeDuration(fromIdx, toIdx) {
    if (toIdx === 3 || toIdx === 4 || toIdx === 5 || fromIdx === 3 || fromIdx === 4) {
      return FAST_FADE;
    }
    return NORMAL_FADE;
  }

  // On a death the arena checkpoint can spend one frame without an active boss.
  function resolveTarget() {
    if (mode === 'cover') return 0;
    if (mode === 'pause' && hasResolved) return targetIndex;
    if (mode === 'won' || crowned || (boss && boss.active && boss.state === 'end')) return 5;
    if (boss && boss.active) return boss.phase === 2 ? 4 : 3;
    if (mode === 'play' && hasResolved && (retry > 0 ||
        (save === 47 && (targetIndex === 3 || targetIndex === 4)))) return targetIndex;
    return zone >= 3 ? 2 : 1;
  }

  function updateTarget() {
    const next = resolveTarget();
    hasResolved = true;
    if (next !== 5) endingFinished = false;
    if (next !== targetIndex) {
      targetIndex = next;
      if (failedTrack !== targetIndex) failedTrack = -1;
    }
    return targetIndex;
  }

  function createDeck() {
    const audio = new Audio();
    audio.preload = 'auto';
    const deck = {
      audio,
      track: -1,
      cued: false,
      gain: 0,
      fadeRate: 0,
      loading: false,
      ready: false,
      playResolved: false,
      token: 0
    };

    audio.addEventListener('playing', () => {
      if (deck.loading && !audio.paused && audio.readyState >= 2) markDeckReady(deck, deck.token);
    });

    audio.addEventListener('canplay', () => {
      if (deck.loading && deck.playResolved) markDeckReady(deck, deck.token);
    });

    audio.addEventListener('ended', () => {
      if (deck === active && deck.track === 5 && targetIndex === 5) {
        endingFinished = true;
        deck.fadeRate = 0;
        deck.gain = 0;
        try { audio.volume = 0; } catch (_) {}
      } else if (deck === outgoing) {
        stopDeck(deck, false);
        outgoing = null;
      }
    });

    audio.addEventListener('error', () => {
      // Speculative loads get another chance when the track is actually requested.
      if (audio.error && (deck === pending || deck === active)) {
        handleDeckFailure(deck, deck.token, null, true);
      }
    });

    return deck;
  }

  function ensureDecks() {
    if (!decks) decks = [createDeck(), createDeck()];
  }

  function applyDeckVolume(deck) {
    if (!deck) return;
    const v = muted || isHidden() ? 0 : PEAK_VOLUME * duck * smoothGain(deck.gain);
    try {
      if (deck.audio.volume !== v) deck.audio.volume = clamp01(v);
    } catch (_) {}
  }

  function applyVolumes() {
    applyDeckVolume(active);
    applyDeckVolume(outgoing);
    if (pending) {
      try { pending.audio.volume = 0; } catch (_) {}
    }
  }

  function stopDeck(deck, resetSource) {
    if (!deck) return;
    deck.token++;
    deck.loading = false;
    deck.ready = false;
    deck.playResolved = false;
    deck.fadeRate = 0;
    deck.gain = 0;
    try {
      deck.audio.volume = 0;
      deck.audio.pause();
    } catch (_) {}
    if (resetSource) {
      deck.track = -1;
      deck.cued = false;
    }
  }

  function pauseAll() {
    if (outgoing) {
      stopDeck(outgoing, false);
      outgoing = null;
    }
    if (pending) {
      stopDeck(pending, false);
      pending = null;
    }
    if (active) {
      active.token++;
      active.loading = false;
      active.playResolved = false;
      active.fadeRate = 0;
      active.gain = 0;
      try {
        active.audio.volume = 0;
        active.audio.pause();
      } catch (_) {}
    }
  }

  function promotePending(deck) {
    if (deck !== pending) return;
    pending = null;

    if (active && active !== deck && active.gain > 0 && !active.audio.paused) {
      if (outgoing && outgoing !== active) stopDeck(outgoing, false);
      const dur = fadeDuration(active.track, deck.track);
      outgoing = active;
      outgoing.fadeRate = -1 / dur;
      active = deck;
      active.gain = 0;
      active.fadeRate = 1 / dur;
    } else {
      if (active && active !== deck) stopDeck(active, false);
      if (outgoing && outgoing !== deck) {
        stopDeck(outgoing, false);
        outgoing = null;
      }
      active = deck;
      active.gain = 0;
      active.fadeRate = 1 / INITIAL_FADE;
    }
    applyVolumes();
  }

  function markDeckReady(deck, token) {
    if (token !== deck.token || muted || isHidden()) {
      try { deck.audio.pause(); } catch (_) {}
      return;
    }
    if (deck !== pending || deck.ready) return;
    deck.loading = false;
    deck.ready = true;
    promotePending(deck);
  }

  function handleDeckFailure(deck, token, err, mediaError) {
    if (token !== deck.token || muted || isHidden()) return;
    const isAutoplay = Boolean(err && err.name === 'NotAllowedError');
    const track = deck.track;

    if (isAutoplay) {
      blocked = true;
    } else if (track >= 0) {
      failedTrack = track;
    }

    if (deck === pending) {
      stopDeck(deck, !isAutoplay || mediaError);
      pending = null;
      return;
    }

    if (deck === active) {
      if (mediaError || !isAutoplay) {
        stopDeck(deck, true);
        active = null;
      } else {
        deck.loading = false;
        deck.fadeRate = 0;
        deck.gain = 0;
        try {
          deck.audio.volume = 0;
          deck.audio.pause();
        } catch (_) {}
      }
    }
  }

  function playDeck(deck, asPending) {
    const token = ++deck.token;
    deck.playResolved = false;
    let promise;
    try {
      promise = deck.audio.play();
    } catch (err) {
      handleDeckFailure(deck, token, err, false);
      return;
    }

    const onResolved = () => {
      // A resolved promise can belong to an older use of this same player.
      if (token !== deck.token) return;
      if (muted || isHidden()) {
        deck.audio.pause();
        return;
      }
      deck.playResolved = true;
      if (asPending) {
        const rs = deck.audio.readyState;
        if (typeof rs !== 'number' || rs >= 2 || deck.audio.currentTime > 0) {
          markDeckReady(deck, token);
        }
      } else {
        deck.loading = false;
        deck.ready = true;
        applyVolumes();
      }
    };

    if (promise && typeof promise.then === 'function') {
      promise.then(onResolved, err => handleDeckFailure(deck, token, err, false));
    } else {
      onResolved();
    }
  }

  // Only the unused player may buffer a prediction. Keep the old track audible
  // until play() succeeds, even if the browser ignored the preload hint.
  function preloadNext() {
    if (!active || active.track !== targetIndex || !active.ready || active.audio.paused ||
        outgoing || pending || mode === 'pause' || blocked) return;

    let idx = -1;
    switch (targetIndex) {
      case 0: idx = 1; break;
      case 1: if (zone >= 2) idx = 2; break;
      case 2: idx = zone >= 4 ? 3 : 1; break;
      case 3: idx = 4; break;
      case 4: idx = retry > 0 ? 3 : 5; break;
    }
    if (idx < 0) return;
    const free = decks[0] === active ? decks[1] : decks[0];
    if (!free.cued || free.track !== idx) cue(free, idx);
  }

  function cue(deck, idx) {
    const audio = deck.audio;
    deck.token++;
    deck.cued = true;
    deck.ready = false;
    deck.playResolved = false;
    deck.fadeRate = 0;
    deck.gain = 0;
    audio.loop = idx !== 5;
    try { audio.volume = 0; } catch (_) {}

    if (deck.track !== idx || audio.error) {
      deck.track = idx;
      audio.src = resolveUrl(idx);
    } else {
      try {
        if (audio.currentTime > 0) audio.currentTime = 0;
      } catch (_) {}
    }
  }

  function startPending(deck, idx) {
    if (!deck.cued || deck.track !== idx || deck.audio.error) cue(deck, idx);
    deck.cued = false;
    deck.loading = true;
    pending = deck;
    playDeck(deck, true);
  }

  function resumeActive() {
    if (!active) return;
    if (active.track === 5 && (endingFinished || active.audio.ended)) {
      endingFinished = true;
      return;
    }
    active.audio.loop = active.track !== 5;
    active.loading = true;
    active.fadeRate = 1 / RESUME_FADE;
    applyVolumes();
    playDeck(active, false);
  }

  function ensurePlayback(fromGesture) {
    if (!started || muted || isHidden()) return;
    if (targetIndex === 5 && endingFinished) {
      if (pending) {
        stopDeck(pending, false);
        pending = null;
      }
      return;
    }

    if (fromGesture) {
      blocked = false;
      failedTrack = -1;
    } else if (blocked || failedTrack === targetIndex) {
      return;
    }

    ensureDecks();

    if (active && active.track === targetIndex) {
      if (pending) {
        stopDeck(pending, false);
        pending = null;
      }
      if (active.audio.paused && !active.loading) {
        resumeActive();
      } else if (active.fadeRate < 0) {
        active.fadeRate = 1 / RESUME_FADE;
      }
      return;
    }

    if (outgoing && outgoing.track === targetIndex && !outgoing.audio.paused) {
      if (pending) {
        stopDeck(pending, false);
        pending = null;
      }
      const prevActive = active;
      active = outgoing;
      outgoing = prevActive;
      const dur = fadeDuration(outgoing ? outgoing.track : -1, active.track);
      active.fadeRate = 1 / dur;
      if (outgoing) outgoing.fadeRate = -1 / dur;
      return;
    }

    if (pending && pending.track === targetIndex) {
      if (fromGesture && pending.audio.paused) {
        playDeck(pending, true);
      }
      return;
    }

    if (active && active.audio.paused && active.gain <= 0) {
      stopDeck(active, false);
      active = null;
    }

    let free;
    if (!active && !outgoing) {
      free = pending || decks[0];
    } else if (active && !outgoing) {
      free = decks[0] === active ? decks[1] : decks[0];
    } else {
      if (outgoing.gain > active.gain) {
        const tmp = active;
        active = outgoing;
        outgoing = tmp;
      }
      free = outgoing;
      stopDeck(free, false);
      outgoing = null;
      if (active.gain < 1) active.fadeRate = 1 / INITIAL_FADE;
    }

    if (pending && pending !== free) {
      stopDeck(pending, false);
      pending = null;
    }

    startPending(free, targetIndex);
  }

  return {
    get index() {
      return targetIndex;
    },

    get muted() {
      return muted;
    },

    get started() {
      return started;
    },

    unlock() {
      started = true;
      updateTarget();
      if (muted || isHidden()) return;
      ensurePlayback(true);
    },

    toggle() {
      muted = !muted;
      saveMuted(muted);
      if (muted) {
        pauseAll();
      } else {
        started = true;
        updateTarget();
        if (!isHidden()) ensurePlayback(true);
      }
      return muted;
    },

    visibility() {
      if (isHidden()) {
        pauseAll();
        return;
      }
      if (!started || muted) return;
      updateTarget();
      ensurePlayback(false);
    },

    tick(elapsed) {
      const dtSec = typeof elapsed === 'number' && Number.isFinite(elapsed) && elapsed > 0
        ? Math.min(elapsed, 0.25)
        : 0;

      updateTarget();

      const wantDuck = mode === 'pause' ? PAUSE_DUCK : 1;
      if (duck !== wantDuck) {
        const step = dtSec / DUCK_TIME;
        duck = duck < wantDuck ? Math.min(wantDuck, duck + step) : Math.max(wantDuck, duck - step);
      }

      if (!started || muted) return;

      if (isHidden()) {
        if ((active && !active.audio.paused) || outgoing || pending) pauseAll();
        return;
      }

      if (pending && pending.loading && pending.playResolved && !pending.audio.paused && pending.audio.readyState >= 2) {
        markDeckReady(pending, pending.token);
      }

      ensurePlayback(false);

      if (active && active.fadeRate !== 0 && dtSec > 0) {
        active.gain = clamp01(active.gain + active.fadeRate * dtSec);
        if (active.gain >= 1 && active.fadeRate > 0) active.fadeRate = 0;
      }

      if (outgoing && dtSec > 0) {
        outgoing.gain = clamp01(outgoing.gain + outgoing.fadeRate * dtSec);
        if (outgoing.gain <= 0) {
          stopDeck(outgoing, false);
          outgoing = null;
        }
      }

      applyVolumes();
      preloadNext();
    }
  };
})();
