import Phaser from "phaser";
import { initial, step, goal, result, WIDTH, HEIGHT, shipY } from "./model";
import { backdrop, sprites } from "./art";
const $ = (id: string) => document.getElementById(id)!;
const button = (id: string) => $(id) as HTMLButtonElement;
const key = "luna-drift:v1";
let best = 0,
  sound = false,
  audio: AudioContext | undefined;
try {
  const data = JSON.parse(localStorage.getItem(key) ?? "{}");
  best =
    Number.isInteger(data.best) && data.best >= 0 && data.best <= goal
      ? data.best
      : 0;
  sound = data.sound === true;
} catch {}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ best, sound }));
  } catch {}
}
function tone(hz: number) {
  if (!audio || !sound) return;
  const wave = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  wave.frequency.value = hz;
  gain.gain.value = 0.08;
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  wave.connect(gain).connect(audio.destination);
  wave.start();
  wave.stop(now + 0.24);
}
function unlock() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
}
function soundLabel() {
  button("sound").textContent = sound ? "音 ON" : "音 OFF";
  button("sound").setAttribute("aria-pressed", String(sound));
}
soundLabel();
button("sound").onclick = () => {
  sound = !sound;
  save();
  unlock();
  tone(680);
  soundLabel();
};
class Flight extends Phaser.Scene {
  state = initial();
  mode: "ready" | "play" | "pause" | "end" = "ready";
  target = 180;
  ship!: Phaser.GameObjects.Image;
  jet!: Phaser.GameObjects.Rectangle;
  keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  pool: Phaser.GameObjects.Image[] = [];
  create() {
    backdrop(this);
    sprites(this);
    this.jet = this.add.rectangle(180, 0, 10, 34, 0x4affff).setOrigin(0.5, 0);
    this.ship = this.add.image(180, 350, "ship").setScale(1.65);
    this.keys = this.input.keyboard!.createCursorKeys();
    const steer = (p: Phaser.Input.Pointer) => {
      if (this.mode === "play") this.target = p.x;
    };
    this.input.on("pointerdown", steer);
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (p.isDown) steer(p);
    });
    button("go").disabled = false;
    button("go").onclick = () => {
      button("go").blur();
      this.startRound();
    };
    button("pause").onclick = () => {
      button("pause").blur();
      this.pauseRound();
    };
    this.input.keyboard!.on("keydown-ESC", () => this.pauseRound());
    this.input.keyboard!.on("keydown-ENTER", (e: KeyboardEvent) => {
      if (
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement) &&
        this.mode !== "play"
      )
        this.startRound();
    });
    this.game.events.on(Phaser.Core.Events.BLUR, () => this.pauseRound());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.pauseRound();
    });
    this.hud();
  }
  hud() {
    $("score").textContent = this.state.score + " / " + goal;
    $("life").textContent =
      "♥".repeat(this.state.hp) + "♡".repeat(3 - this.state.hp);
    $("record").textContent = "BEST  " + best + " / " + goal;
  }
  startRound() {
    unlock();
    if (this.mode !== "pause") {
      this.state = initial();
      this.pool.forEach((o) => o.setVisible(false));
    }
    this.mode = "play";
    this.target = this.state.x;
    this.ship.setScale(1);
    document.querySelector("section")!.hidden = true;
    button("pause").disabled = false;
    this.hud();
  }
  pauseRound() {
    if (this.mode === "play") {
      this.mode = "pause";
      this.menu("PAUSE", "つづける");
    }
  }
  menu(title: string, label: string) {
    this.ship.alpha = 1;
    this.jet.visible = false;
    $("title").querySelector("h1")!.textContent = title;
    $("title").querySelector("h1")!.style.fontSize = "19cqw";
    $("hint").textContent = "水晶 " + this.state.score + " / " + goal;
    button("go").textContent = label + "　▶";
    button("pause").disabled = true;
    document.querySelector("section")!.hidden = false;
    this.hud();
  }
  update(time: number, delta: number) {
    if (this.mode === "ready") this.ship.y = 345 + Math.sin(time / 420) * 6;
    if (this.mode === "play") {
      const dt = Math.min(delta, 50) / 1000,
        s = this.state;
      const dir =
        Number(this.keys.right.isDown) - Number(this.keys.left.isDown);
      if (dir) this.target = s.x + dir * dt * 330;
      const hp = s.hp,
        score = s.score;
      step(s, this.target, dt);
      if (s.hp < hp) {
        tone(130);
        this.cameras.main.shake(100, 0.005);
      }
      if (s.score > score) {
        tone(650 + s.score * 40);
        if (s.score > best) {
          best = s.score;
          save();
        }
      }
      this.ship
        .setPosition(s.x, shipY)
        .setAlpha(s.cooldown && Math.floor(time / 90) % 2 ? 0.35 : 1);
      while (this.pool.length < s.drops.length)
        this.pool.push(this.add.image(0, 0, "gem"));
      this.pool.forEach((o, i) => {
        const d = s.drops[i];
        o.visible = !!d;
        if (d)
          o.setTexture(d.gem ? "gem" : "rock")
            .setPosition(d.x, d.y)
            .setRotation(d.gem ? 0 : d.y * 0.012);
      });
      if (hp !== s.hp || score !== s.score) this.hud();
      const end = result(s);
      if (end) {
        this.mode = "end";
        this.menu(end === "win" ? "CLEAR" : "OVER", "もう一度");
      }
    }
    this.jet
      .setVisible(this.mode === "ready" || this.mode === "play")
      .setPosition(this.ship.x, this.ship.y + this.ship.displayHeight * 0.45)
      .setScale(1, 0.55 + 0.24 * Math.sin(time / 42));
  }
}
new Phaser.Game({
  type: Phaser.AUTO,
  width: WIDTH,
  height: HEIGHT,
  parent: "game",
  pixelArt: true,
  scene: Flight,
  backgroundColor: "#100b33",
});
