/* 温泉关 · 界面音效（与第二篇第一关同一套音色）
 * 对外：window.ZJBSFX = { unlock, click, win, fail, setMuted }
 */
(function(){
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, muted = false, running = false;

  function hz(m){ return 440 * Math.pow(2, (m - 69) / 12); }

  function ensure(){
    if(ctx) return ctx;
    try{
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 1.0;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -9; comp.ratio.value = 4;
      comp.attack.value = 0.003; comp.release.value = 0.25;
      master.connect(comp); comp.connect(ctx.destination);
    }catch(e){ ctx = null; }
    return ctx;
  }

  function unlock(){
    ensure();
    if(ctx && ctx.state === 'suspended'){ ctx.resume().catch(function(){}); }
    running = !!ctx;
  }

  function tone(o){
    if(!ctx) return;
    var t = ctx.currentTime + (o.t || 0);
    var dur = o.dur || 0.1;
    var osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if(o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    var g = ctx.createGain();
    var peak = (o.gain || 0.1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var node = osc;
    if(o.lp){
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.lp;
      node.connect(f); node = f;
    }
    node.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function noiseBurst(opts){
    if(!ctx) return;
    var t = ctx.currentTime + (opts.t || 0);
    var dur = opts.dur || 0.06;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for(var i = 0; i < len; i++){ d[i] = Math.random() * 2 - 1; }
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = opts.hp || 2600;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(opts.gain || 0.06, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  /* 按键：1320Hz 三角 + 660Hz 正弦 + 一点高频噪声（同第一关） */
  function click(){
    if(!running || muted) return;
    unlock();
    tone({ type: 'triangle', f: 1320, dur: 0.05, gain: 0.60, attack: 0.001 });
    tone({ type: 'sine',     f: 660,  dur: 0.075, gain: 0.32, attack: 0.001 });
    noiseBurst({ dur: 0.055, hp: 2600, gain: 0.11 });
  }

  /* 通关：上升号角（同第一关的 8 个音） */
  function win(){
    if(!muted) unlock();
    if(!ctx || muted) return;
    var notes = [72, 76, 79, 84, 79, 84, 88, 91];
    var step = 0.128;
    notes.forEach(function(m, i){
      var t = 0.05 + i * step;
      tone({ type: 'triangle', f: hz(m),     t: t, dur: 0.32, gain: 0.130 });
      tone({ type: 'triangle', f: hz(m) * 2, t: t, dur: 0.30, gain: 0.050 });
      tone({ type: 'sawtooth', f: hz(m - 12), t: t, dur: 0.22, gain: 0.040, lp: 2200, attack: 0.008 });
    });
    for(var d = 0; d < 10; d++){
      noiseBurst({ t: 0.05 + d * 0.075, dur: 0.06, hp: 3600, gain: 0.055 });
    }
  }

  /* 失败：下行小调 + 一记低闷响 */
  function fail(){
    if(!muted) unlock();
    if(!ctx || muted) return;
    [67, 63, 58, 51].forEach(function(m, i){
      tone({ type: 'triangle', f: hz(m), t: 0.02 + i * 0.16, dur: 0.46, gain: 0.165 });
      tone({ type: 'sine', f: hz(m) / 2, t: 0.02 + i * 0.16, dur: 0.5, gain: 0.070 });
    });
    tone({ type: 'sine', f: 98, f2: 48, t: 0.66, dur: 0.55, gain: 0.24, attack: 0.004 });
    noiseBurst({ t: 0.66, dur: 0.25, hp: 600, gain: 0.07 });
  }

  function setMuted(v){ muted = !!v; }

  window.ZJBSFX = { unlock: unlock, click: click, win: win, fail: fail, setMuted: setMuted };
})();
