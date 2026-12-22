// The vault on the home page. At the top it stands closed in the sun, and the
// pointer looks through its wall. Scrolling plays the film: the shell opens,
// every part is tested, the light misses where two parts meet, and it closes.
//
// The film is a run of WebP pictures packed into a few files. The first pack
// holds every eighth picture, so scrolling works after one download; the others
// fill in between, most densely where the most moves. Pictures are kept packed
// and only the ones around the current place are decoded. The screen shows one
// whole picture at a time: two laid over each other show every edge twice.
//
// With motion paused, without WebGL, or in a window too low for the first
// screen, the page shows its stills with the same words beside them (world.css,
// .vault).

import { glideTo, jumpTo, motionOn, painted } from './motion.mjs';

const VERTEX = `#version 300 es
out vec2 v;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  v = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v;
out vec4 colour;
uniform sampler2D day, inside, shot;
uniform vec2 view, picture, moving, drift;
uniform vec2 trail[8];
uniform float film, lens, radius, idle, speed, time;

vec3 mod289(vec3 x) { return x - floor(x / 289.0) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x / 289.0) * 289.0; }
vec3 permute(vec3 x) { return mod289((x * 34.0 + 1.0) * x); }
float noise(vec2 p) {
  const vec4 C = vec4(0.211324865, 0.366025404, -0.577350269, 0.024390244);
  vec2 i = floor(p + dot(p, C.yy)), a = p - i + dot(i, C.xx);
  vec2 s = a.x > a.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 b = a.xyxy + C.xxzz;
  b.xy -= s;
  i = mod289(i);
  vec3 q = permute(permute(i.y + vec3(0.0, s.y, 1.0)) + i.x + vec3(0.0, s.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(a, a), dot(b.xy, b.xy), dot(b.zw, b.zw)), 0.0);
  m = m * m * m * m;
  vec3 x = 2.0 * fract(q * C.www) - 1.0, h = abs(x) - 0.5, o = x - floor(x + 0.5);
  m *= 1.79284291 - 0.85373472 * (o * o + h * h);
  return 130.0 * dot(m, vec3(o.x * a.x + h.x * a.y, o.yz * b.xz + h.yz * b.yw));
}
float join(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
// The same crop as object-fit: cover, a little larger so the drift never shows an edge.
vec2 cover(vec2 at, vec2 move, vec2 size) {
  float wide = view.x / view.y, tall = size.x / size.y;
  vec2 scale = wide > tall ? vec2(1.0, tall / wide) : vec2(wide / tall, 1.0);
  return clamp((at - 0.5) * scale * 0.985 + 0.5 + move, 0.001, 0.999);
}
void main() {
  float wide = view.x / view.y;
  vec2 p = vec2((v.x - 0.5) * wide, v.y - 0.5);
  vec2 shape = mix(vec2(1.0), vec2(1.5, 0.78), idle);
  float edge = 10.0;
  for (int i = 0; i < 8; i++) {
    float f = float(i) / 7.0;
    vec2 c = vec2((trail[i].x - 0.5) * wide, trail[i].y - 0.5);
    float d = length((p - c) * shape) - radius * mix(1.0, 0.34, pow(f, 0.85)) * (1.0 + speed * 0.14 * (1.0 - f));
    edge = i == 0 ? d : join(edge, d, radius * 0.62);
  }
  float t = time * 0.48;
  float ripple = noise(p * 4.2 + vec2(t, -t * 0.72)) * 0.68 + noise(p * 8.6 - vec2(t * 0.6, t * 0.9)) * 0.32;
  edge += ripple * (mix(0.013, 0.0055, idle) + speed * 0.01);
  float open = (1.0 - smoothstep(-0.0045, 0.0055, edge)) * lens;
  float rim = exp(-pow(edge / 0.018, 2.0)) * lens;
  vec2 bend = normalize(p - vec2((trail[0].x - 0.5) * wide, trail[0].y - 0.5) + 1e-4) * rim * (0.0045 + speed * 0.003);

  vec3 sun = texture(day, cover(v, drift, picture)).rgb;
  vec2 deep = cover(v, drift * 1.18 + bend, picture);
  vec3 machine = vec3(texture(inside, deep + bend * 0.35).r, texture(inside, deep).g, texture(inside, deep - bend * 0.35).b);
  vec3 still = mix(sun, machine, open);
  still *= 1.0 - 0.11 * exp(-pow((edge - 0.0055) / 0.0055, 2.0)) * lens;
  still = mix(still, vec3(0.784, 1.0, 0.18), clamp(exp(-pow(edge / 0.0022, 2.0)) * lens * 0.42, 0.0, 0.7));

  vec2 reel = cover(v, drift * (1.0 - film * 0.5), moving);
  colour = vec4(mix(still, texture(shot, reel).rgb, film), 1.0);
}`;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const ease = (rate, seconds) => 1 - Math.exp(-rate * seconds);
/** How fast the film catches up with the page. */
const GLIDE = 14;
const picture = (src) => fetch(src).then((answer) => {
  if (!answer.ok) throw new Error(`${src}: ${answer.status}`);
  return answer.blob();
}).then((blob) => createImageBitmap(blob));

/** The pictures of the film, packed: which are here, and the decoded few around one place. */
export class Reel {
  constructor({ url, packs, keep = 14 }) {
    Object.assign(this, { url, packs, keep, over: false });
    this.packed = new Map();
    this.places = [];
    this.open = new Map();
    this.coming = new Set();
  }

  /**
   * A pack is a count, then a place and a length for each picture, then the
   * pictures. All little-endian Uint32, the place in thousandths of a frame.
   * Each picture is handed on as soon as all of it is here, so a slow line
   * shows a film long before the pack is complete. `onPicture` ends the
   * download by returning false.
   */
  static async read(body, onPicture) {
    const reader = body.getReader();
    const held = [];
    let size = 0;
    const take = async (length) => {
      while (size < length) {
        const { done, value } = await reader.read();
        if (done) throw new Error('The film pack was cut short');
        held.push(value);
        size += value.length;
      }
      const out = new Uint8Array(length);
      for (let filled = 0; filled < length;) {
        const part = held[0].subarray(0, length - filled);
        out.set(part, filled);
        filled += part.length;
        if (part.length === held[0].length) held.shift();
        else held[0] = held[0].subarray(part.length);
      }
      size -= length;
      return out;
    };
    const number = (bytes, at) => new DataView(bytes.buffer).getUint32(at, true);
    const count = number(await take(4), 0);
    const list = await take(count * 8);
    for (let index = 0; index < count; index += 1) {
      const picture = new Blob([await take(number(list, index * 8 + 4))], { type: 'image/webp' });
      if (onPicture(number(list, index * 8) / 1000, picture) === false) {
        await reader.cancel().catch(() => { /* It has ended by itself. */ });
        return;
      }
    }
  }

  async pack(index, onPicture) {
    const answer = await fetch(`${this.url}-${index}.bin?v=${this.packs[index]}`);
    if (!answer.ok) throw new Error(`Film pack ${index}: ${answer.status}`);
    await Reel.read(answer.body, (place, picture) => {
      if (this.over) return false;
      this.packed.set(place, picture);
      this.places = [...this.packed.keys()].sort((one, other) => one - other);
      onPicture(place);
      return true;
    });
  }

  /** One pack after the other, each when `turn` lets it. A lost one is asked for once more; only the first is needed. */
  async load(turn, onPicture) {
    for (const index of this.packs.keys()) {
      await turn(index);
      if (this.over) return;
      try {
        await this.pack(index, onPicture).catch(async () => {
          await new Promise((resolve) => { setTimeout(resolve, 1500); });
          await this.pack(index, onPicture);
        });
      } catch (error) {
        if (!index) throw error;
      }
    }
  }

  /** Let go of the decoded pictures. The packed ones stay. */
  rest() {
    for (const bitmap of this.open.values()) bitmap.close();
    this.open.clear();
  }

  end() {
    this.over = true;
    this.rest();
    this.packed.clear();
    this.places = [];
  }

  /** Which of the pictures here lies closest to a place. */
  closest(place) {
    let low = 0;
    let high = this.places.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.places[middle] < place) low = middle + 1;
      else high = middle;
    }
    return low > 0 && place - this.places[low - 1] < this.places[low] - place ? low - 1 : low;
  }

  /**
   * Decode what is about to be on screen: the pictures the film passes on its
   * way to `goal`, one for each time the screen draws, then the ones after it in
   * the direction of travel and a few behind. Let go of the rest.
   */
  prepare(place, goal, direction, onOpen) {
    if (!this.places.length) return;
    const wanted = new Set();
    const want = (index) => {
      if (wanted.size < this.keep && index >= 0 && index < this.places.length) wanted.add(this.places[index]);
    };
    for (let draws = 1; draws <= 20 && Math.abs(goal - place) > 0.02; draws += 1) want(this.closest(goal + (place - goal) * Math.exp(-GLIDE * draws / 60)));
    const end = this.closest(goal);
    for (let far = 0; far < this.keep; far += 1) {
      want(end + direction * far);
      if (far % 3 === 2) want(end - direction * ((far + 1) / 3));
    }
    const spare = [...this.open.keys()].filter((at) => !wanted.has(at)).sort((one, other) => Math.abs(one - place) - Math.abs(other - place));
    for (const at of spare.slice(4)) {
      this.open.get(at).close();
      this.open.delete(at);
    }
    for (const at of wanted) {
      if (this.open.has(at) || this.coming.has(at) || this.coming.size > 5) continue;
      this.coming.add(at);
      createImageBitmap(this.packed.get(at)).then((bitmap) => {
        if (this.over) {
          bitmap.close();
          return;
        }
        this.open.set(at, bitmap);
        onOpen(at);
      }, () => {
        this.packed.delete(at);
        this.places = this.places.filter((each) => each !== at);
      }).finally(() => this.coming.delete(at));
    }
  }

  /** The decoded picture closest to a place, or null when there is none yet. */
  pick(place) {
    let best = null;
    for (const at of this.open.keys()) if (best === null || Math.abs(at - place) < Math.abs(best - place)) best = at;
    return best;
  }
}

/**
 * How the scroll plays the film: slower while a line is on screen, quicker
 * between two lines. `text` holds pairs of a share of the scroll in percent and
 * a frame, and the curve through them never turns back (Fritsch and Carlson).
 */
export function pace(text) {
  const points = text.split(',').map((pair) => pair.trim().split(' ').map(Number)).map(([share, frame]) => [share / 100, frame]);
  const steep = points.slice(1).map(([share, frame], index) => (frame - points[index][1]) / (share - points[index][0]));
  const lean = points.map((_, index) => {
    const [before, after] = [steep[index - 1], steep[index]];
    if (before === undefined || after === undefined) return before ?? after;
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  });
  const frame = (share) => {
    const to = Math.max(1, points.findIndex(([end]) => share <= end));
    const [[left, low], [right, high]] = [points[to - 1], points[to]];
    const wide = right - left;
    const t = clamp((share - left) / wide, 0, 1);
    return low * (1 + 2 * t) * (1 - t) ** 2 + lean[to - 1] * wide * t * (1 - t) ** 2 + high * t * t * (3 - 2 * t) + lean[to] * wide * t * t * (t - 1);
  };
  /** The other way round: how far to scroll for a frame. */
  const share = (goal) => {
    let [low, high] = [0, 1];
    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2;
      if (frame(middle) < goal) low = middle;
      else high = middle;
    }
    return high;
  };
  return { frame, share };
}

/** Built in the background where the browser can: asking how it went before it is done holds the page still. */
async function program(gl) {
  const background = gl.getExtension('KHR_parallel_shader_compile');
  const made = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].map(([kind, source]) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
    return shader;
  });
  gl.linkProgram(made);
  while (background && !gl.isContextLost() && !gl.getProgramParameter(made, background.COMPLETION_STATUS_KHR)) {
    await new Promise((resolve) => { setTimeout(resolve, 16); });
  }
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(shaders.map((shader) => gl.getShaderInfoLog(shader)).find(Boolean) || gl.getProgramInfoLog(made));
  return made;
}

/** Where each group of words comes and goes, in frames, from data-from and data-to. */
function readBeats(section) {
  return [...section.querySelectorAll('[data-beat]')].map((element) => ({
    element,
    from: Number(element.dataset.from),
    to: Number(element.dataset.to),
    state: '',
  }));
}

/** A window this narrow for its height gets the tall pictures. scenes.mjs asks the same. */
const TALL = '(max-aspect-ratio: 7/10)';
/** Here the words lie under the vault, not beside it. world.css asks the same. */
const UNDER = '(max-width: 59.99em) and (min-height: 30.01em), (max-aspect-ratio: 1/1)';
/** Below this the first screen does not fit on a stage that stays, for example at 400% zoom. */
const LOW = '(max-height: 22em)';

/** Settles once the vault runs, or to null when it cannot. */
export async function startVault(section) {
  const canvas = section.querySelector('[data-vault-canvas]');
  const hero = section.querySelector('[data-vault-hero]');
  const list = section.querySelector('[data-vault-lines]');
  const beats = readBeats(section);
  const film = pace(section.dataset.pace);
  const shape = window.matchMedia(TALL);
  const under = window.matchMedia(UNDER);
  const low = window.matchMedia(LOW);
  const lean = window.matchMedia('(pointer: fine)').matches ? 0.012 : 0;
  if (low.matches) return null;

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const run = await program(gl);
  const at = Object.fromEntries(['day', 'inside', 'shot', 'view', 'picture', 'moving', 'drift', 'trail', 'film', 'lens', 'radius', 'idle', 'speed', 'time'].map((name) => [name, gl.getUniformLocation(run, name)]));
  gl.useProgram(run);
  gl.bindVertexArray(gl.createVertexArray());
  const [day, inside, shot] = ['day', 'inside', 'shot'].map((name, unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([18, 20, 17, 255]));
    gl.uniform1i(at[name], unit);
    return { unit, at: null, size: [1, 1] };
  });
  const upload = (slot, bitmap) => {
    gl.activeTexture(gl.TEXTURE0 + slot.unit);
    if (slot.size[0] === bitmap.width && slot.size[1] === bitmap.height) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    slot.size = [bitmap.width, bitmap.height];
  };

  let reel = null;
  let tall = shape.matches;
  let ready = false;
  let stopped = false;
  const trail = Float32Array.from({ length: 16 }, (_, index) => (index % 2 && under.matches ? 0.31 : 0.5));
  // `place` is where the film is, and `told` where the words are: they wait until a picture is there to stand on.
  const state = { place: 0, told: 0, direction: 1, film: 0, lens: 0, idle: 1, speed: 0, time: 0, last: 0, frame: 0, size: [16, 9], onScreen: false, moved: false };
  const pointer = { x: 0.5, y: 0.45, seen: -1e9 };
  const drift = { x: 0, y: 0 };

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dense = Math.min(window.devicePixelRatio || 1, tall ? 2 : 1.75);
    const width = Math.max(1, Math.round(box.width * dense));
    const height = Math.max(1, Math.round(box.height * dense));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  /** How far the film has been scrolled, as a whole frame: it comes to rest on one of those, which are packed the finest. */
  function scrolled() {
    const box = section.getBoundingClientRect();
    return Math.round(film.frame(clamp(-box.top / Math.max(1, box.height - window.innerHeight), 0, 1)));
  }

  function setHero(away) {
    if (hero.getAttribute('data-vault-hero') !== away) hero.setAttribute('data-vault-hero', away);
    hero.inert = away === 'after';
  }

  /** The header has no ground of its own over the sunlit first screen, and has one over the moving film. */
  function setBand(band) {
    if (section.getAttribute('data-nav-band') === band) return;
    section.setAttribute('data-nav-band', band);
    section.toggleAttribute('data-nav-bare', band === 'light');
    document.dispatchEvent(new CustomEvent('bandchange'));
  }

  /** Words are here, gone up or still below. The state is an attribute, and world.css moves them. */
  function setBeats() {
    for (const beat of beats) {
      const now = state.told < beat.from ? 'before' : state.told > beat.to ? 'after' : 'now';
      if (now === beat.state) continue;
      beat.state = now;
      beat.element.setAttribute('data-beat', now);
    }
    setHero(state.told > 9 ? 'after' : 'now');
    setBand(state.told > 17 ? 'dark' : 'light');
  }

  function draw(now) {
    state.frame = 0;
    if (stopped || !motionOn() || !state.onScreen || document.hidden) return;
    const seconds = state.last ? clamp((now - state.last) / 1000, 0.001, 0.05) : 0.016;
    state.last = now;
    state.time += seconds;
    resize();

    const goal = scrolled();
    const before = state.place;
    state.place += (goal - state.place) * ease(GLIDE, seconds);
    if (Math.abs(goal - state.place) < 0.02) state.place = goal;
    if (Math.abs(state.place - before) > 0.01) state.direction = state.place > before ? 1 : -1;

    const over = now - pointer.seen < 5200 && state.place < 6;
    state.idle += ((over ? 0 : 1) - state.idle) * ease(6.5, seconds);
    state.lens += ((state.place < 3 && ready ? 1 : 0) - state.lens) * ease(state.place < 3 ? 3.2 : 11, seconds);
    if (state.place >= 3 && state.lens < 0.002) state.lens = 0;
    // Left alone, the lens drifts along the vault: over its upper half where the words lie on the lower one.
    const lead = over ? [pointer.x, pointer.y] : [0.5 + Math.sin(state.time * 0.44) * 0.004, under.matches ? 0.31 + Math.sin(state.time * 0.58 - 0.5) * 0.045 : 0.46 + Math.sin(state.time * 0.58 - 0.5) * 0.1];
    const old = [trail[0], trail[1]];
    trail[0] += (lead[0] - trail[0]) * ease(over ? 12.5 : 4.2, seconds);
    trail[1] += (lead[1] - trail[1]) * ease(over ? 12.5 : 4.2, seconds);
    state.speed += (clamp((Math.hypot(trail[0] - old[0], trail[1] - old[1]) / Math.max(seconds, 0.008)) * 0.45, 0, 1) - state.speed) * ease(8.5, seconds);
    for (let index = 1; index < 8; index += 1) {
      const follow = ease(Math.max(5.5, 16 - index * 1.35), seconds);
      for (const axis of [0, 1]) {
        const here = index * 2 + axis;
        trail[here] += (trail[here - 2] - trail[here]) * follow;
        trail[here] = trail[here - 2] + clamp(trail[here] - trail[here - 2], -0.024, 0.024);
      }
    }
    const away = [(0.5 - pointer.x) * lean - drift.x, (0.5 - pointer.y) * lean - drift.y];
    const leaning = Math.abs(away[0]) + Math.abs(away[1]) > 0.0001;
    if (leaning) {
      drift.x += away[0] * ease(3.4, seconds);
      drift.y += away[1] * ease(3.4, seconds);
    }

    // The film takes over from the still as soon as the page moves, and keeps its last picture until the next one is here.
    reel.prepare(state.place, goal, state.direction, wake);
    const next = reel.pick(state.place);
    if (next !== null) {
      // One that was decoded late lies behind the one on screen: the film never steps back while it runs on.
      const late = state.place !== goal && (next - shot.at) * state.direction < 0;
      if (next !== shot.at && !late) {
        upload(shot, reel.open.get(next));
        shot.at = next;
      }
      state.told = state.place;
    }
    setBeats();
    const shown = shot.at !== null && state.place > 0.6 ? 1 : 0;
    state.film += (shown - state.film) * ease(16, seconds);
    if (Math.abs(shown - state.film) < 0.005) state.film = shown;

    gl.uniform2f(at.view, canvas.width, canvas.height);
    gl.uniform2f(at.picture, ...state.size);
    gl.uniform2f(at.moving, ...shot.size);
    gl.uniform2f(at.drift, drift.x, drift.y);
    gl.uniform2fv(at.trail, trail);
    gl.uniform1f(at.film, state.film);
    gl.uniform1f(at.lens, state.lens);
    gl.uniform1f(at.radius, (0.155 - 0.033 * state.idle) * (under.matches ? 0.86 : 1));
    gl.uniform1f(at.idle, state.idle);
    gl.uniform1f(at.speed, state.speed);
    gl.uniform1f(at.time, state.time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Draw again only while something moves. A decoded picture, a scroll and the pointer wake it.
    if (state.place !== goal || state.place < 6 || state.lens || leaning || state.film !== shown) wake();
  }

  function wake() {
    if (!stopped && ready && !state.frame && state.onScreen && motionOn() && !document.hidden) state.frame = requestAnimationFrame(draw);
  }

  // The packs come one after the other while the vault is on screen. On a slow line the later ones wait for the first scroll.
  const waiting = [];
  const slow = navigator.connection && navigator.connection.effectiveType !== '4g' && navigator.connection.effectiveType !== undefined;
  const mayLoad = (index) => stopped || (state.onScreen && motionOn() && !document.hidden && (index < 2 || !slow || state.moved));
  const turn = (index) => (mayLoad(index) ? Promise.resolve() : new Promise((resolve) => { waiting.push([index, resolve]); }));
  const letIn = () => {
    for (const entry of waiting.splice(0)) {
      if (mayLoad(entry[0])) entry[1]();
      else waiting.push(entry);
    }
  };

  /** The pictures for the shape of the window. The ones on screen stay until the first new one is here. */
  async function choose() {
    reel?.end();
    const size = tall ? 'Tall' : 'Wide';
    const packs = section.dataset[`packs${size}`].split(' ');
    const mine = new Reel({ url: `/film/vault-${size.toLowerCase()}`, packs: navigator.connection?.saveData ? packs.slice(0, 1) : packs, keep: tall ? 10 : 14 });
    reel = mine;
    await turn(0);
    const stills = await Promise.all(section.dataset[`stills${size}`].split(' ').map(picture));
    if (!mine.over) {
      upload(day, stills[0]);
      upload(inside, stills[1]);
      state.size = day.size;
      // The place of the old picture means nothing in the new film.
      if (shot.at !== null) shot.at = NaN;
      ready = true;
      section.setAttribute('data-vault', 'live');
      wake();
    }
    for (const still of stills) still.close();
    await mine.load(turn, wake);
  }

  /** Without its pictures the section is its stills and words, and the reader keeps their place. */
  function fallBack() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(state.frame);
    reel?.end();
    const box = section.getBoundingClientRect();
    const height = section.offsetHeight;
    const line = beats.findLast((beat) => state.told >= beat.from);
    section.setAttribute('data-vault', 'still');
    setHero('now');
    setBand('light');
    document.dispatchEvent(new CustomEvent('bandchange'));
    letIn();
    if (box.bottom <= 0) jumpTo(window.scrollY + section.offsetHeight - height);
    else if (line && box.top < 0) jumpTo(window.scrollY + line.element.getBoundingClientRect().top - window.innerHeight * 0.2);
  }

  section.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX / window.innerWidth;
    pointer.y = event.clientY / window.innerHeight;
    pointer.seen = performance.now();
    wake();
  }, { passive: true });
  // The link leads to the first still. With the film running it plays the opening instead.
  section.querySelector('[data-vault-open]')?.addEventListener('click', (event) => {
    if (stopped || !ready || !motionOn()) return;
    event.preventDefault();
    list.focus({ preventScroll: true });
    const top = window.scrollY + section.getBoundingClientRect().top;
    glideTo(top + (section.offsetHeight - window.innerHeight) * film.share(Number(section.dataset.openAt)), 2.6);
  });
  new IntersectionObserver((entries) => {
    state.onScreen = entries.at(-1).isIntersecting;
    state.last = 0;
    if (!state.onScreen) reel?.rest();
    letIn();
    wake();
  }).observe(section);
  document.addEventListener('visibilitychange', () => { state.last = 0; letIn(); wake(); });
  document.addEventListener('motionchange', () => {
    if (stopped) return;
    if (!motionOn()) {
      setHero('now');
      setBand('light');
      reel?.rest();
    }
    state.last = 0;
    letIn();
    wake();
  });
  window.addEventListener('scroll', () => {
    state.moved = true;
    if (waiting.length) letIn();
    wake();
  }, { passive: true });
  window.addEventListener('resize', wake, { passive: true });
  low.addEventListener('change', () => { if (low.matches) fallBack(); });
  shape.addEventListener('change', () => {
    if (stopped || tall === shape.matches) return;
    tall = shape.matches;
    begin();
  });
  canvas.addEventListener('webglcontextlost', fallBack);

  function begin() {
    const first = !ready;
    choose().catch(() => { if (first || !reel.packed.size) fallBack(); });
  }
  begin();
  return { state, get reel() { return reel; } };
}

if (typeof document !== 'undefined') {
  for (const section of document.querySelectorAll('[data-vault]')) {
    const still = () => {
      section.setAttribute('data-vault', 'still');
      document.dispatchEvent(new CustomEvent('bandchange'));
    };
    const begin = async () => {
      try {
        await painted;
        if (!await startVault(section)) still();
      } catch (error) {
        still();
        console.warn('The vault film did not start.', error);
      }
    };
    if (motionOn()) begin();
    else document.addEventListener('motionchange', begin, { once: true });
  }
}
