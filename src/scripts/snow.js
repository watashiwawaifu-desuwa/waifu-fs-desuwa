const SNOW_ENABLED = true; // true = เปิดหิมะ  |  false = ปิดหิมะทั้งเว็บ

if (SNOW_ENABLED && typeof Element.prototype.animate === "function") {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 760px)");
  const layer = document.createElement("div");
  layer.id = "waifu-snow";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;overflow:hidden;pointer-events:none;user-select:none;z-index:10;";

  // เกล็ดหกแฉก วาดด้วย SVG เพื่อให้แสดงผลเหมือนกันทั้งบนคอมและมือถือ
  const crystal = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  crystal.setAttribute("viewBox", "-12 -12 24 24");
  crystal.setAttribute("fill", "none");
  crystal.setAttribute("stroke", "#f3f8ff");
  crystal.setAttribute("stroke-linecap", "round");
  crystal.setAttribute("stroke-width", "1.45");
  for (let i = 0; i < 6; i++) {
    const branch = document.createElementNS(crystal.namespaceURI, "path");
    branch.setAttribute("transform", `rotate(${60 * i})`);
    branch.setAttribute("d", "M0 0V-11 M-3 -8.5L0 -5.5L3 -8.5 M-1.75 -3L0 -2L1.75 -3");
    crystal.append(branch);
  }

  const random = (min, max) => min + Math.random() * (max - min);

  function drawSnow() {
    layer.replaceChildren();
    if (reducedMotion.matches) {
      layer.remove();
      return;
    }

    // จอเล็กใช้เกล็ดน้อยลง ปรับจำนวนได้ที่นี่
    const count = mobile.matches ? 18 : Math.min(88, Math.round(window.innerWidth / 22));
    const height = window.innerHeight;
    document.body.append(layer);
    for (let i = 0; i < count; i++) {
      const star = i % 9 === 0;
      const soft = i % 9 === 4;
      const depth = Math.random();
      const size = star ? random(12, 19) : soft ? random(14, 25) : 3 + depth * 5;
      const alpha = star ? 0.77 : soft ? 0.39 : 0.28 + depth * 0.44;
      const flake = document.createElement("span");
      flake.style.cssText = `
        position:absolute;top:0;left:${(i + Math.random()) * 100 / count}%;
        width:${size}px;height:${size}px;opacity:${alpha};
      `;
      if (star) {
        flake.append(crystal.cloneNode(true));
      } else {
        flake.style.background = soft
          ? "radial-gradient(circle, #f2f7ff 4%, #e0ebff88 34%, transparent 70%)"
          : "radial-gradient(circle, #fff 6%, #edf5ffc9 24%, transparent 71%)";
      }
      layer.append(flake);

      // เริ่มกระจายทั่วจอ แล้วค่อย ๆ ลอยลงตามลมคนละจังหวะ
      const speed = soft ? random(58, 77) : star ? random(36, 51) : 23 + depth * 34;
      const duration = 1000 * (height + 60) / speed;
      const breeze = random(9, mobile.matches ? 22 : 42);
      const phase = random(0, Math.PI * 2);
      const spin = random(-135, 135);
      const frames = Array.from({ length: 17 }, (_, step) => {
        const t = step / 16;
        const x = breeze * Math.sin(phase + 3 * Math.PI * t);
        return { transform: `translate3d(${x}px, calc(${100 * t}vh + ${60 * t - 30}px), 0) rotate(${spin * t}deg)` };
      });
      flake.animate(frames, { duration, delay: -Math.random() * duration, iterations: Infinity });
    }
    syncVisibility();
  }

  function syncVisibility() {
    for (const animation of layer.getAnimations({ subtree: true })) {
      if (document.hidden) animation.pause();
      else if (animation.playState === "paused") animation.play();
    }
  }

  drawSnow();
  mobile.addEventListener("change", drawSnow);
  reducedMotion.addEventListener("change", drawSnow);
  document.addEventListener("visibilitychange", syncVisibility);
}
