// Two film strips rolling in opposite directions.
// A row pauses on hover, focus, or touch; the button pauses both.

(() => {
  const button = document.querySelector(".reel-toggle");
  const tracks = Array.from(document.querySelectorAll(".reel-track"));
  if (!button || !tracks.length) return;

  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const label = () => {
    button.textContent = paused ? "Play reels" : "Pause reels";
    button.setAttribute("aria-pressed", String(paused));
  };
  button.addEventListener("click", () => { paused = !paused; label(); });
  label();

  tracks.forEach((track) => {
    const frames = Array.from(track.children);
    for (let i = 0; i < 3; i += 1) { // extra sets keep the loop seamless
      frames.forEach((frame) => {
        const copy = frame.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.removeAttribute("tabindex");
        track.append(copy);
      });
    }

    const direction = track.hasAttribute("data-reverse") ? -1 : 1;
    let held = false;
    ["pointerenter", "pointerdown", "focusin"].forEach((e) => track.addEventListener(e, () => { held = true; }));
    ["pointerleave", "pointercancel", "focusout"].forEach((e) => track.addEventListener(e, () => { held = false; }));

    let last = 0;
    let position = 0;
    const step = (now) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const loop = track.children[frames.length].offsetLeft - track.children[0].offsetLeft;
      if (loop > 0) {
        if (!paused && !held) {
          position = (position + direction * dt * 0.035 + loop) % loop;
          track.scrollLeft = position;
        } else {
          position = track.scrollLeft % loop;
        }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  // Posters may be .jpg, .png or .webp; with none, the title card stays.
  const nextPoster = (img) => {
    const next = { jpg: "png", png: "webp" }[img.src.split(".").pop()];
    if (next) img.src = img.src.replace(/\w+$/, next);
    else img.remove();
  };
  document.querySelectorAll(".reel-poster img").forEach((img) => {
    img.addEventListener("error", () => nextPoster(img));
    if (img.complete && !img.naturalWidth) nextPoster(img);
  });
})();
