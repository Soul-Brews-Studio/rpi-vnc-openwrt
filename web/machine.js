// Loads QEMU and the SD card, wakes the saved Pi up (or starts one from zero), and connects it with the page: picture, keys, mouse, serial
// port, network cable. The functions _page_... are in page.c of the bare-metal version, which this QEMU is made from.
import { Demo } from './demo.js';
import { Cable } from './cable.js';
import { command, more } from './command.js';
import { Unpack } from './unpack.js';

const $ = id => document.getElementById(id);
const screen = $('screen'), power = $('power'), state = $('state'), log = $('log'), bar = $('bar');
const measured = window.measured = { pictures: 0 };            // times in ms since the start; tests read this
const zero = new URLSearchParams(location.search).get('start') === 'zero';
const w = 1280, h = 720;                                       // the state is that of a Pi with this monitor
let started = false;
let desk = !zero;                                              // the desktop of the Pi is on its screen, and it has a keyboard and a mouse
let ready = false;                                             // it has the whole picture of the demo computer, and waits for a click on "Show it"
let over = false;                                              // the emulator has stopped or could not start, and does not come back

const CARD = 64 << 20;                                         // the size of the SD card. pi.gz has the card, and behind it the state
const FILES = ['qemu-system-aarch64.wasm.gz', ...zero ? ['card.gz', 'kernel8.img.gz', 'tree.dtb.gz', 'words.txt'] : ['pi.gz', 'start.txt']];

// One file as it comes in. When its connection breaks, or is silent for 15 seconds, it goes on from there: 25 MB are a lot for a bad line, and a
// large web host may stumble over the first visitor after a change. Five more tries without a new byte, and it gives up; the pauses between them
// grow, so that a line may be gone for half a minute.
// Two things that GitHub Pages does. It may need more than 15 seconds to answer when it has to fetch the file itself first, and that is so for the
// rest of a file, even when it has just sent the whole: so there is more time for an answer, and every second try asks for the whole file again.
// And it gives the same file two dates. That the parts belong together, gzip proves at the end
async function come(f) {
  let at = 0, left = 5, skip = 0, stop, reader;
  const wait = async (what, seconds) => {
    const t = setTimeout(() => stop.abort(new Error(`${f}: nothing comes any more`)), seconds * 1000);
    try { return await what; } finally { clearTimeout(t); }
  };
  const ask = async cache => {
    stop = new AbortController();
    const r = await wait(fetch(f, { cache, signal: stop.signal, headers: at && left % 2 === 0 ? { Range: `bytes=${at}-` } : {} }), 30);
    const whole = r.status === 416 && at > 0;                  // "there is no more": it was all there, only its end was missing
    if (!r.ok && !whole) {
      if (r.status < 500) left = 0;                            // that does not get better
      throw new Error(`${f}: ${r.status}`);
    }
    skip = r.status === 206 ? 0 : at;                          // this is there already. A server that does not know ranges sends it once more, too
    reader = (whole ? new Response('') : r).body.getReader();
    return r;
  };
  const again = async e => {                                   // after a trouble: the next answer, or the trouble itself
    for (;;) {
      if (--left < 0) throw e;
      await new Promise(r => setTimeout(r, 1000 * 2 ** (4 - left)));
      try { return await ask('no-store'); } catch (next) { e = next; }     // in the cache it would wait behind the one that hangs
    }
  };
  const { headers } = await ask('default').catch(again);
  return { headers, body: new ReadableStream({
    async pull(to) {
      for (;;) {
        let part;
        try { part = await wait(reader.read(), 15); } catch (e) { await again(e); continue; }
        if (part.done) return to.close();
        const news = part.value.subarray(Math.min(skip, part.value.length));
        skip -= part.value.length - news.length;
        if (!news.length) continue;
        at += news.length;
        left = 5;
        return to.enqueue(news);
      }
    },
  }) };
}

// All files at the same time. Each is unpacked while it comes in
async function load() {
  const answers = await Promise.all(FILES.map(come));
  const sizes = answers.map(r => Number(r.headers.get('Content-Length')));
  const all = sizes.includes(0) ? 0 : sizes.reduce((n, size) => n + size);     // 0: nobody knows, a server need not say it
  let done = 0;
  const streams = answers.map((r, i) => {
    const counted = r.body.pipeThrough(new TransformStream({
      transform(part, to) {
        done += part.length;
        to.enqueue(part);
        if (over) return;                                      // another file did not come: the page says why, and that stays
        progress(all ? done / all : null);
        state.textContent = `Loading a whole Raspberry Pi: ${(done / 1e6).toFixed(0)}${all ? ` of ${(all / 1e6).toFixed(0)}` : ''} MB`;
      },
    }));
    return FILES[i].endsWith('.gz') ? counted.pipeThrough(new DecompressionStream('gzip')) : counted;
  });
  const whole = async stream => new Uint8Array(await new Response(stream).arrayBuffer());
  const [program, pi, ...rest] = await Promise.all([
    WebAssembly.compileStreaming(new Response(streams[0], { headers: { 'Content-Type': 'application/wasm' } })), unpack(streams[1]), ...streams.slice(2).map(whole)]);
  return { program, card: sparse(pi, CARD), state: pi.subarray(CARD), rest };
}

async function unpack(stream) {
  const file = new Unpack();
  for (const reader = stream.getReader();;) {
    const { value, done } = await reader.read();
    if (done) return file.whole;
    file.give(value);
  }
}

function sparse(from, size) {                                  // a copy of its own: most of the card is empty, and what nobody writes costs no memory
  const to = new Uint8Array(size), there = new Uint32Array(from.buffer, 0, size / 4);
  for (let i = 0; i < there.length; i += 1024) {
    let k = i;
    while (k < i + 1024 && !there[k]) k++;
    if (k < i + 1024) to.set(from.subarray(i * 4, i * 4 + 4096), i * 4);
  }
  return to;
}

const progress = part => { $('first').firstElementChild.style.setProperty('--done', part === null ? '' : `${Math.round(part * 100)}%`); };

function write(line, own) {
  const at_end = log.scrollTop + log.clientHeight > log.scrollHeight - 20;
  const e = document.createElement(own ? 'i' : 'span');
  e.textContent = line + '\n';
  log.append(e);
  while (log.childElementCount > 500) log.firstChild.remove();
  if (at_end) log.scrollTop = log.scrollHeight;
}

async function start() {
  const clicked = performance.now(), since = () => Math.round(performance.now() - clicked);
  const time = name => { measured[name] ??= since(); };
  power.hidden = started = true;
  state.textContent = 'Loading a whole Raspberry Pi';
  let [{ program, card, state: saved, rest }, { default: qemu }] = await Promise.all([load(), import('./qemu-system-aarch64.js')]);
  time('loaded');
  progress(null);                                              // from now on the bar only moves: nobody knows how long it takes here
  state.textContent = zero ? 'The Pi starts from zero. That takes about two minutes; below you can read what it does.' : 'The Pi wakes up, with its desktop.';
  const text = new TextDecoder().decode(rest.at(-1)).trimEnd(), words = `${text} ${more(w, h)}`;
  if (!zero) for (const line of [...text.split('\n'), '---- here it was saved, and here it goes on ----']) write(line, true);
  const pi = await qemu({
    arguments: [...command({ w, h, card: '/card.img', ...zero && { kernel: '/kernel8.img', tree: '/tree.dtb', words } }),
      '-serial', 'file:/dev/stdout', ...zero ? [] : ['-incoming', 'file:/state']],
    instantiateWasm: (imports, take) => { WebAssembly.instantiate(program, imports).then(it => take(it, program)); return {}; },
    print: line => {
      time('serial');
      if (line.includes('] on the screen: ')) time('desktop'), desk = true;
      if (line.includes('PICTURE on the screen')) { time('shown'); screen.classList.add('picture'); }
      if (line.includes('] the picture of ')) { time('ready'); ready = true; }
      if (line.includes('back to the desktop')) screen.classList.remove('picture');
      if (line.includes(' ended after ')) { ready = false; screen.classList.remove('picture'); }
      write(line.replace(/\r/g, ''));
    },
    printErr: line => {                                        // our end of the cable gets its plug right after this warning
      if (line.includes('hub 0 is not connected')) return;
      write('emulator: ' + line, true);
      if (line.startsWith('worker sent an error')) stopped();  // one of its threads has crashed
    },
    onAbort: stopped,
    preRun: [m => {
      m.FS.writeFile('/card.img', card, { canOwn: true });
      if (zero) { m.FS.writeFile('/kernel8.img', rest[0]); m.FS.writeFile('/tree.dtb', rest[1]); }
      else m.FS.writeFile('/state', saved, { canOwn: true });
    }],
  });
  saved = null;
  time('emulator');
  window.pi = pi;
  if (over) return;
  picture(pi, time);
  network(pi);
  hands(pi);
  let ticks = 0, silent = 0;
  setInterval(() => {                                          // QEMU can also end by itself, as with a command line that it does not like
    const now = pi._page_ticks();
    silent = now === ticks ? silent + 1 : 0;
    measured.silent = Math.max(measured.silent ?? 0, silent);
    ticks = now;
    if (silent >= 30) stopped();                               // not by the clock: a computer that slept has not lost its Pi
  }, 1000);
}

function stopped() {
  if (over) return;
  over = true;
  $('off').textContent = 'The emulator has stopped';
  $('off').hidden = false;
  $('typing').hidden = bar.hidden = true;
  state.textContent = 'The emulator has stopped. If it said why, that is below, at the serial port.';
  power.textContent = 'Load the page again';
  power.hidden = false;
}

function picture(pi, time) {
  const context = screen.getContext('2d', { alpha: false }), recent = [];
  let image, most = 0;
  const look = () => {
    if (over) return;
    requestAnimationFrame(look);
    const news = pi._page_look();
    if (news < 1 || news === 1 && !measured.picture) return;   // a new Pi begins with a black picture, for seconds: that is not yet one
    const width = pi._page_width(), height = pi._page_height(), at = Number(pi._page_picture());
    if (image?.width !== width || image.height !== height) {
      screen.width = width;
      screen.height = height;
      image = context.createImageData(width, height);
    }
    image.data.set(pi.HEAPU8.subarray(at, at + width * height * 4));     // a canvas does not take memory that is shared with other threads
    context.putImageData(image, 0, 0);
    $('first').hidden = true;
    time('picture');
    if (!zero && !measured.pictures) {                         // that is its desktop
      time('desktop');
      pi.FS.unlink('/state');                                  // it is in the memory of the Pi now
    }
    measured.pictures++;
    recent.push(performance.now());
  };
  look();
  setInterval(() => {
    if (over) return;
    while (recent.length && recent[0] < performance.now() - 5000) recent.shift();
    measured.rate = recent.length / 5;
    if (!measured.picture || !desk) return;
    const there = screen.classList.contains('picture'), left = window.cable.waiting;
    most = there || ready || !left ? 0 : Math.max(most, left);     // when it is ready, that is only what has changed since
    bar.hidden = most < 1e5;                                   // less than that is only the greeting
    bar.value = most ? 1 - left / most : 0;
    state.textContent = there ? `The screen of the demo computer. Click it and type. New pictures: ${measured.rate.toFixed(1)} each second.`
      : !bar.hidden ? `The first picture of the demo computer: ${((most - left) / 1e3).toFixed(0)} of ${(most / 1e3).toFixed(0)} kB have reached the Pi.`
      : ready ? 'Click the icons, drag the windows. "Show it" opens the screen of the demo computer. The Pi follows your hand a little late.'
      : 'The desktop of the Pi. It looks for other computers on its network.';
  }, 1000);
}

function network(pi) {
  const u8 = pi.HEAPU8, length = at => new DataView(u8.buffer, at, 4);
  const cable = new Cable(new Demo(), frame => {
    const at = Number(pi._page_frame_to_pi());
    if (!at) return false;
    length(at).setUint32(0, frame.length, true);
    u8.set(frame, at + 4);
    pi._page_frame_send();
    return true;
  });
  window.cable = cable;
  const ticker = new Worker('ticker.js');
  ticker.onmessage = () => {
    if (over) return;
    ticker.postMessage(0);
    for (let at; (at = Number(pi._page_frame_from_pi()));) {
      const frame = u8.slice(at + 4, at + 4 + length(at).getUint32(0, true));
      pi._page_frame_done();
      cable.take(frame);
    }
    if (cable.waiting < 1e5) cable.demo.tick();
    cable.run();
  };
  ticker.postMessage(0);
}

// The numbers that Linux gives to keys, by the place on the keyboard: rows of neighbours
const CODES = {};
const row = (from, keys) => keys.split(' ').forEach((k, i) => { if (k !== '-') CODES[k] = from + i; });
const letters = s => [...s].map(c => 'Key' + c).join(' ');
row(1, 'Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace Tab');
row(16, letters('QWERTYUIOP') + ' BracketLeft BracketRight Enter ControlLeft ' + letters('ASDFGHJKL') + ' Semicolon Quote Backquote ShiftLeft Backslash');
row(44, letters('ZXCVBNM') + ' Comma Period Slash ShiftRight NumpadMultiply AltLeft Space CapsLock F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 NumLock ScrollLock');
row(71, 'Numpad7 Numpad8 Numpad9 NumpadSubtract Numpad4 Numpad5 Numpad6 NumpadAdd Numpad1 Numpad2 Numpad3 Numpad0 NumpadDecimal - - IntlBackslash F11 F12');
row(96, 'NumpadEnter ControlRight NumpadDivide - AltRight - Home ArrowUp PageUp ArrowLeft ArrowRight End ArrowDown PageDown Insert Delete');
row(125, 'MetaLeft MetaRight ContextMenu');

// Letters without keys, from the keyboard on a phone: the keys that somebody with a US keyboard would press
const TYPED = {};
const typed = (codes, plain, shifted) => codes.split(' ').forEach((c, i) => { TYPED[plain[i]] = [c]; if (shifted) TYPED[shifted[i]] = ['ShiftLeft', c]; });
typed(letters('ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 'abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
typed('Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal BracketLeft BracketRight Backslash Semicolon Quote Backquote Comma Period Slash',
  "1234567890-=[]\\;'`,./", '!@#$%^&*()_+{}|:"~<>?');
typed('Space Enter Backspace Tab', ' \n\b\t');

function hands(pi) {
  const KEY = 0, POINT = 1, BUTTON = 2;                        // as in page.c
  const waiting = [], held = new Set(), soft = $('soft');
  // The Pi takes them as fast as it can, and nothing may get lost: a key that never goes up is typed for ever
  const give = () => { while (waiting.length && !over && pi._page_event(...waiting[0])) waiting.shift(); };
  const put = (what, a, b, c = 0, d = 0) => {
    if (!desk) return;                                         // nobody has seen it yet
    if (what === POINT && waiting.at(-1)?.[0] === POINT) waiting.pop();
    waiting.push([what, a, b, c, d]);
    give();
  };
  setInterval(give, 20);
  const key = (code, down) => {
    if (!CODES[code]) return false;
    down ? held.add(code) : held.delete(code);
    put(KEY, CODES[code], down ? 1 : 0);
    return true;
  };
  screen.addEventListener('keydown', e => {
    if (e.code === 'Escape') return screen.blur();
    if (e.repeat || key(e.code, true)) e.preventDefault();
  });
  screen.addEventListener('keyup', e => { if (key(e.code, false)) e.preventDefault(); });
  const release = () => { for (const code of [...held]) key(code, false); };
  screen.addEventListener('blur', release);

  // A phone opens its keyboard only for a text field
  $('typing').hidden = false;
  $('typing').onclick = () => soft.focus({ preventScroll: true });
  const type = text => {
    for (const c of text) {
      const codes = TYPED[c] ?? [];
      for (const code of codes) key(code, true);
      for (const code of codes.toReversed()) key(code, false);
    }
  };
  for (const down of [true, false]) {
    soft.addEventListener(down ? 'keydown' : 'keyup', e => {   // it may be a real keyboard; 229: "the text comes by itself"
      if (e.keyCode !== 229 && (e.repeat || key(e.code, down))) e.preventDefault();
    });
  }
  soft.addEventListener('beforeinput', e => {
    type(e.inputType === 'deleteContentBackward' ? '\b' : e.inputType === 'insertLineBreak' ? '\n' : e.data ?? '');
    e.preventDefault();
  });
  soft.addEventListener('blur', release);
  const point = e => {
    const r = screen.getBoundingClientRect(), at = (v, from, size) => Math.max(0, Math.min(32767, Math.round((v - from) / size * 32767)));
    put(POINT, at(e.clientX, r.left, r.width), at(e.clientY, r.top, r.height), 32767, 32767);
  };
  screen.addEventListener('pointermove', point);
  screen.addEventListener('pointerdown', e => { if (document.activeElement !== soft) screen.focus(); screen.setPointerCapture(e.pointerId); point(e); put(BUTTON, e.button, 1); e.preventDefault(); });
  screen.addEventListener('pointerup', e => { point(e); put(BUTTON, e.button, 0); });
  screen.addEventListener('pointercancel', () => put(BUTTON, 0, 0));
  screen.addEventListener('contextmenu', e => e.preventDefault());
  screen.addEventListener('wheel', e => {
    const button = e.deltaY < 0 ? 3 : 4;
    put(BUTTON, button, 1);
    put(BUTTON, button, 0);
    e.preventDefault();
  }, { passive: false });
}

const go = () => start().catch(e => {
  over = bar.hidden = true;
  $('off').textContent = 'The Pi is off';
  $('off').hidden = false;
  state.textContent = `This did not work: ${e.message ?? e}`;
  power.textContent = 'Load the page again';
  power.hidden = false;
  console.error(e);
});
power.addEventListener('click', () => started ? location.reload() : go());
if (zero) {
  $('how').textContent = 'Started from zero';
  $('how-long').innerHTML = 'This Pi starts like a real one: first Linux, then OpenWrt, then the viewer. In here that takes about two minutes. The page can also <a href="./">wake a Pi up that was started before</a>, which is much faster.';
}
async function threads() {                                      // a browser gives them only to a page with two headers from its server
  if (crossOriginIsolated) return delete sessionStorage.headers;
  if (!navigator.serviceWorker || sessionStorage.headers) return false;
  sessionStorage.headers = 'asked for';                        // once, not for ever
  await navigator.serviceWorker.register('headers.js');        // its server does not send them: from the next load on, this adds them
  await navigator.serviceWorker.ready;
  location.reload();
  return new Promise(() => {});
}

if (!await threads().catch(() => false)) {
  state.textContent = 'The browser gives this page no threads. Open it over https, or with serve.py on the computer it lies on. If it is open that way already, its server has to send the headers Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy itself.';
} else if (!matchMedia('(pointer: coarse)').matches) {
  go();
} else {                                                       // a phone or a tablet: it may be too small, and pay for each MB
  progress(0);
  state.textContent = `This loads about ${zero ? 16 : 25} MB and needs up to 1.4 GB of address space: better on a computer than on a phone.`;
  power.hidden = false;
}
