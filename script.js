// Photo placeholders: if a photo is missing, show a soft placeholder instead.
document.querySelectorAll(".photo img").forEach((img) => {
  const fig = img.closest(".photo");
  const empty = () => {
    fig.classList.add("empty");
    fig.dataset.file = img.getAttribute("src");
    img.remove();
  };
  if (img.complete && !img.naturalWidth) empty();
  else img.addEventListener("error", empty);
});

// Internship carousel: one photo at a time, arrows wrap around.
document.querySelectorAll(".carousel").forEach((box) => {
  const track = box.querySelector(".slides");
  const slides = [...track.children];
  const count = box.querySelector(".count");
  let i = 0;
  const show = (n) => {
    i = (n + slides.length) % slides.length;
    track.style.transform = `translateX(-${i * 100}%)`;
    slides.forEach((s, k) => s.setAttribute("aria-hidden", k !== i));
    count.textContent = `${i + 1} / ${slides.length}`;
  };
  box.querySelector(".prev").addEventListener("click", () => show(i - 1));
  box.querySelector(".next").addEventListener("click", () => show(i + 1));
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(i - 1);
    if (e.key === "ArrowRight") show(i + 1);
  });
  show(0);
});

// Gentle reveal as sections scroll into view.
(() => {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  items.forEach((el) => io.observe(el));
})();

document.getElementById("year").textContent = new Date().getFullYear();

// EventBn seat-lock demo: one hold per seat, and holds expire.
(() => {
  const COLS = 8, ROWS = "ABCD", HOLD = 30, MAX = 4;
  const box = document.getElementById("seats");
  const status = document.getElementById("seat-status");
  const sold = new Set([2, 3, 11, 12, 13, 22]);
  const firstOther = new Set([9, 20]);
  const seats = [];

  for (let i = 0; i < ROWS.length * COLS; i++) {
    const el = document.createElement("button");
    el.type = "button";
    const seat = { el, id: ROWS[Math.floor(i / COLS)] + (i % COLS + 1), state: "free", left: 0 };
    if (sold.has(i)) seat.state = "sold";
    if (firstOther.has(i)) { seat.state = "other"; seat.left = 12; }
    el.tabIndex = i === 0 ? 0 : -1;
    el.addEventListener("focus", () => {
      seats.forEach((s) => { s.el.tabIndex = -1; });
      el.tabIndex = 0;
    });
    el.addEventListener("click", () => pick(seat));
    el.addEventListener("keydown", (e) => move(e, i));
    seats.push(seat);
    box.append(el);
    draw(seat);
  }

  function draw(s) {
    s.el.className = "seat " + s.state;
    s.el.textContent = s.state === "mine" ? s.left : s.id;
    const words = { free: "free", mine: "held by you", other: "held by someone else", sold: "sold" };
    s.el.setAttribute("aria-label", `Seat ${s.id}, ${words[s.state]}`);
  }

  function pick(s) {
    if (s.state === "free") {
      if (seats.filter((x) => x.state === "mine").length >= MAX) {
        status.textContent = `You can hold ${MAX} seats at once. Release one first.`;
        return;
      }
      s.state = "mine";
      s.left = HOLD;
      status.textContent = `${s.id} is locked to you for ${HOLD} seconds. Select it again to release it.`;
    } else if (s.state === "mine") {
      s.state = "free";
      s.left = 0;
      status.textContent = `${s.id} released. Anyone can take it now.`;
    } else if (s.state === "other") {
      status.textContent = `${s.id} is locked by another buyer. It frees up if they don't pay in time.`;
    } else {
      status.textContent = `${s.id} is already sold.`;
    }
    draw(s);
  }

  function move(e, i) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (!step) return;
    e.preventDefault();
    const j = i + step;
    if (j < 0 || j >= seats.length) return;
    if (Math.abs(step) === 1 && Math.floor(i / COLS) !== Math.floor(j / COLS)) return;
    seats[j].el.focus();
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let tick = 0;
  setInterval(() => {
    tick++;
    for (const s of seats) {
      if (!s.left) continue;
      s.left--;
      if (s.left === 0) {
        if (s.state === "mine") status.textContent = `Your hold on ${s.id} expired, so the seat is free again.`;
        s.state = "free";
      }
      draw(s);
    }
    // Other buyers come and go, unless the visitor prefers less motion.
    if (!calm.matches && tick % 4 === 0 && seats.filter((s) => s.state === "other").length < 4) {
      const free = seats.filter((s) => s.state === "free" && s.el !== document.activeElement);
      const s = free[Math.floor(Math.random() * free.length)];
      if (s) { s.state = "other"; s.left = 12; draw(s); }
    }
  }, 1000);
})();
