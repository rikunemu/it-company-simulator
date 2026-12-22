import Phaser from "phaser";
export function backdrop(scene: Phaser.Scene) {
  const texture = scene.textures.createCanvas("sky", 360, 640)!;
  const c = texture.context;
  const sky = c.createLinearGradient(0, 0, 0, 640);
  ["#090f39", "#352069", "#a04b91", "#ff9584", "#522775"].forEach((v, i) =>
    sky.addColorStop(i / 4, v),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 360, 640);
  let seed = 39;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 200; i++) {
    const x = rand() * 360,
      y = rand() * 525,
      r = rand() ** 4 * 2 + 0.7;
    c.fillStyle = i % 3 ? "#ffffff96" : "#93edff";
    c.fillRect(x, y, r, r);
    if (i % 19 === 0) {
      c.fillRect(x - 3, y, 7, 1);
      c.fillRect(x, y - 3, 1, 7);
    }
  }
  c.save();
  c.translate(274, 302);
  c.rotate(-0.35);
  const ring = () => {
    c.beginPath();
    c.ellipse(0, 0, 103, 17, 0, 0, Math.PI * 2);
    c.strokeStyle = "#ffdfa5";
    c.lineWidth = 5;
    c.stroke();
  };
  ring();
  c.save();
  c.beginPath();
  c.arc(0, 0, 60, 0, Math.PI * 2);
  c.clip();
  const planet = c.createLinearGradient(0, -60, 0, 60);
  planet.addColorStop(0, "#ffe0a0");
  planet.addColorStop(0.48, "#fd8f79");
  planet.addColorStop(1, "#8b396e");
  c.fillStyle = planet;
  c.fillRect(-60, -60, 120, 120);
  c.fillStyle = "#ffa486";
  for (const y of [-28, -19, 8, 31]) c.fillRect(-60, y, 120, 5);
  c.restore();
  c.beginPath();
  c.rect(-110, 0, 220, 29);
  c.clip();
  ring();
  c.restore();
  for (const [i, col] of [
    "#8c467d",
    "#552865",
    "#231545",
    "#110e32",
  ].entries()) {
    c.fillStyle = col;
    for (let x = 0; x < 360; x += 4) {
      const y =
        440 +
        i * 52 -
        115 * Math.pow(Math.abs(x - 180) / 180, 2) +
        15 * Math.sin(x * 0.052 + i) +
        rand() * 10;
      c.fillRect(x, Math.floor(y / 4) * 4, 4, 640);
    }
  }
  texture.refresh();
  scene.add.image(0, 0, "sky").setOrigin(0);
}
export function sprites(scene: Phaser.Scene) {
  const palette = {
    a: "#161435",
    b: "#e55b74",
    c: "#ffd388",
    d: "#fffce6",
    e: "#6c7cbe",
    f: "#50f2ff",
    g: "#178ace",
    h: "#87538f",
    i: "#cf8ba8",
    j: "#563566",
  };
  const kinds = {
    ship: [
      ".....a.....",
      "....aba....",
      "....aba....",
      "...addda...",
      "...afgga...",
      "..adfffda..",
      "..adgggda..",
      ".abddeddba.",
      ".abdeeedba.",
      "abbdeeedbba",
      "abaaeaeaaba",
      "a..aaaaa..a",
    ],
    gem: [
      "...aa...",
      "..affa..",
      ".adfffa.",
      "adfffgga",
      "afffggga",
      ".afggga.",
      "..agga..",
      "...aa...",
    ],
    rock: [
      "..aaaaa..",
      ".aiiihha.",
      "aiihhhjja",
      "ahhjjhhja",
      "ahjjjhhja",
      "ahhhhjhja",
      ".ahhjjja.",
      "..aaaaa..",
    ],
  };
  for (const [key, rows] of Object.entries(kinds)) {
    const data = rows.map((row) =>
      row.replace(/[a-j]/g, (ch) => String(ch.charCodeAt(0) - 97)),
    );
    scene.textures.generate(key, {
      data,
      pixelWidth: 3,
      palette: { ...Phaser.Create.Palettes.ARNE16, ...Object.values(palette) },
    });
  }
}
