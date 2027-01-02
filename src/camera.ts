type Point = { x: number; y: number };
type Frame = Point & { scale: number };
const initial = { x: 0, y: 0, scale: 1 };
const limit = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

// 指の中心の下にある箱庭の点を、新しい指の中心に合わせる。
export function project(
  frame: Frame,
  from: Point,
  to: Point,
  ratio: number,
  width: number,
  height: number,
): Frame {
  const scale = limit(frame.scale * ratio, 1, 3);
  const k = scale / frame.scale;
  return {
    scale,
    x: limit(to.x - (from.x - frame.x) * k, width * (1 - scale), 0),
    y: limit(to.y - (from.y - frame.y) * k, height * (1 - scale), 0),
  };
}

function gesture(points: Map<number, Point>) {
  const [a, b] = points.values();
  if (!b) return { center: a, distance: 0 };
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.hypot(b.x - a.x, b.y - a.y),
  };
}

export function camera(map: HTMLElement) {
  const viewport = map.parentElement!;
  const controls = document.createElement("div");
  controls.id = "camera";
  controls.setAttribute("role", "group");
  controls.ariaLabel = "箱庭の表示";
  controls.innerHTML =
    '<button aria-label="拡大">＋</button><button aria-label="縮小">−</button><button aria-label="全体表示に戻す">全体</button>';
  map.after(controls);
  const [plus, minus, reset] = controls.querySelectorAll("button");
  let frame = initial;
  const points = new Map<number, Point>();
  let moved = false;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  function render(next: Frame) {
    frame = next;
    map.style.transform = `translate(${frame.x}px,${frame.y}px) scale(${frame.scale})`;
    plus.disabled = frame.scale === 3;
    minus.disabled = reset.disabled = frame.scale === 1;
  }
  function zoom(delta: number) {
    const { clientWidth: w, clientHeight: h } = viewport;
    const center = { x: w / 2, y: h / 2 };
    render(project(frame, center, center, 1 + delta / frame.scale, w, h));
  }
  plus.onclick = () => zoom(0.5);
  minus.onclick = () => zoom(-0.5);
  reset.onclick = () => render(initial);
  function point(e: PointerEvent) {
    const rect = viewport.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  // タッチはpointerupで一度だけ確定し、ブラウザの合成クリックを抑える。
  map.addEventListener(
    "touchstart",
    (e) => {
      if (e.cancelable) e.preventDefault();
    },
    { ...options, passive: false },
  );
  map.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      moved = points.size > 0;
      points.set(e.pointerId, point(e));
      // タップ時は元のボタンにclickを届ける。
      (e.target as Element).setPointerCapture(e.pointerId);
    },
    options,
  );
  function move(e: PointerEvent) {
    const old = points.get(e.pointerId);
    if (!old) return;
    const pos = point(e);
    if (!moved && Math.hypot(old.x - pos.x, old.y - pos.y) < 8) return;
    moved = true;
    const before = gesture(points);
    points.set(e.pointerId, pos);
    const after = gesture(points);
    const ratio = before.distance > 0 ? after.distance / before.distance : 1;
    render(
      project(
        frame,
        before.center,
        after.center,
        ratio,
        viewport.clientWidth,
        viewport.clientHeight,
      ),
    );
  }
  map.addEventListener("pointermove", move, options);
  map.addEventListener(
    "pointerup",
    (e) => {
      move(e);
      if (points.delete(e.pointerId) && !moved && e.pointerType === "touch") {
        moved = true;
        (e.target as Element).closest("button")?.click();
      }
    },
    options,
  );
  for (const type of ["pointercancel", "lostpointercapture"] as const) {
    map.addEventListener(
      type,
      (e) => {
        if (points.delete(e.pointerId)) moved = true;
      },
      options,
    );
  }
  map.addEventListener(
    "click",
    (e) => {
      if (moved && e.detail > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    { ...options, capture: true },
  );
  function clear() {
    points.clear();
    moved = true;
  }
  window.addEventListener("blur", clear, options);
  const resize = new ResizeObserver(() => {
    clear();
    zoom(0);
  });
  resize.observe(viewport);
  // 相談が始まったときだけ担当者を画面内に戻す。
  map.addEventListener(
    "consultation",
    () => {
      clear();
      const actor = map.querySelector<HTMLElement>(
        ".actor:has([data-kind=ask])",
      );
      if (!actor || frame.scale === 1) return;
      const rect = actor.getBoundingClientRect(),
        box = viewport.getBoundingClientRect();
      render(
        project(
          frame,
          {
            x: rect.left + rect.width / 2 - box.left,
            y: rect.top + rect.height / 2 - box.top,
          },
          { x: box.width / 2, y: box.height / 2 },
          1,
          box.width,
          box.height,
        ),
      );
    },
    options,
  );
  render(initial);
  return () => {
    abort.abort();
    resize.disconnect();
    controls.remove();
    map.style.removeProperty("transform");
  };
}
