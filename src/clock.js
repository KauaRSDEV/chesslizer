/* Cronômetro da partida. Quem passa a vez é o movimento lido no tabuleiro, nunca a voz. */
(function (root) {
  class Clock {
    constructor(min, inc) {
      this.base = min * 60000;
      this.inc = inc * 1000;
      this.left = { w: this.base, b: this.base };
      this.turn = 'w';
      this.since = null;
      this.snaps = [];
      this.stop = null;
      this.flag = null;
    }

    remaining(c, now) {
      const run = c === this.turn && this.since !== null;
      return this.left[c] - (run ? Math.max(0, (this.stop ?? now) - this.since) : 0);
    }

    // lance feito no instante t (quando a peça parou, não quando o app terminou de conferir)
    pass(c, t, moreTurns) {
      this.snaps.push({ left: { ...this.left }, turn: this.turn, since: this.since });
      if (this.stop !== null) t = Math.min(t, this.stop);
      if (this.since !== null) {
        t = Math.max(t, this.since);
        if (c === this.turn) this.left[c] = Math.max(0, this.left[c] - (t - this.since)) + this.inc;
      }
      // o primeiro lance das brancas dá a partida no relógio
      this.turn = c === 'w' ? 'b' : 'w';
      this.since = t;
    }

    undo() {
      const s = this.snaps.pop();
      if (s) {
        this.left = s.left;
        this.turn = s.turn;
        this.since = s.since;
      }
    }

    pause(now) {
      if (this.stop === null) this.stop = now;
    }

    resume(now) {
      if (this.stop === null) return;
      const d = now - this.stop;
      this.stop = null;
      if (this.since !== null) this.since += d;
      for (const s of this.snaps) {
        if (s.since !== null) s.since += d;
      }
    }

    static text(ms) {
      ms = Math.max(0, ms);
      if (ms < 20000) return (Math.floor(ms / 100) / 10).toFixed(1).replace('.', ',');
      const s = Math.ceil(ms / 1000);
      const z = n => String(n).padStart(2, '0');
      return s >= 3600
        ? `${Math.floor(s / 3600)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`
        : `${Math.floor(s / 60)}:${z(s % 60)}`;
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Clock;
  } else {
    root.Clock = Clock;
  }
})(typeof self !== 'undefined' ? self : this);
