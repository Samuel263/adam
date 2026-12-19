// Hover del logo (home, sidebar, login): latido en cascada continuo.
// Mientras el cursor está encima, las manchas laten de izquierda a derecha, una tras otra, y el trazo respira con ellas.
// Al salir, cada pieza termina su latido en curso y vuelve a reposo sin saltos.
// Las keyframes viven en cascade.css (clase `lg-on`); aquí solo se activan y se apagan.
type LogoState = {
  els: Element[]
  leaving: boolean
  timer: ReturnType<typeof setTimeout>
  hs: [Element, EventListener][]
}

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const active = new Map<Element, LogoState>();

const logoOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest(".logo") : null;

function start(logo: Element) {
  const state = active.get(logo);
  if (state) {
    state.leaving = false;
    clearTimeout(state.timer);
    state.hs.forEach(([element, handler]) =>
      element.removeEventListener("animationiteration", handler),
    );
    state.hs = [];
    state.els.forEach((element) => element.classList.add("lg-on"));
    return;
  }

  const blobs = [...logo.querySelectorAll<SVGElement>("path:not([stroke])")];
  const line = [...logo.querySelectorAll<SVGElement>("path[stroke]")];
  blobs.forEach((blob, index) => blob.style.setProperty("--i", String(index)));
  const els: Element[] = [...blobs, ...line];
  els.forEach((element) => element.classList.add("lg-on"));
  active.set(logo, {
    els,
    leaving: false,
    timer: setTimeout(() => undefined, 0),
    hs: [],
  });
}

function stop(logo: Element) {
  const state = active.get(logo);
  if (!state || state.leaving) return;
  state.leaving = true;
  const off = (element: Element) => element.classList.remove("lg-on");
  state.els.forEach((element) => {
    const animation = element.getAnimations()[0];
    const delay = animation?.effect?.getTiming().delay || 0;
    const currentTime =
      typeof animation?.currentTime === "number" ? animation.currentTime : null;
    if (!animation || currentTime === null || currentTime < delay)
      return off(element);
    const handler: EventListener = () => {
      element.removeEventListener("animationiteration", handler);
      off(element);
    };
    element.addEventListener("animationiteration", handler);
    state.hs.push([element, handler]);
  });
  clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    state.els.forEach(off);
    state.hs = [];
    active.delete(logo);
  }, 2200);
  const check = () => {
    if (state.els.every((element) => !element.classList.contains("lg-on"))) {
      clearTimeout(state.timer);
      active.delete(logo);
    } else if (active.get(logo) === state) requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}

document.addEventListener("pointerover", (event) => {
  if (reduce.matches) return;
  const logo = logoOf(event.target);
  if (logo) start(logo);
});
document.addEventListener("pointerout", (event) => {
  const logo = logoOf(event.target);
  if (!logo || logoOf(event.relatedTarget) === logo) return;
  stop(logo);
});

export {};
