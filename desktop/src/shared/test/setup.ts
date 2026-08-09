import "@testing-library/svelte";

// jsdom lacks the Web Animations API, which Svelte transitions (fade, fly, etc.) use.
// Without this stub, tests throw "element.animate is not a function".
if (typeof Element !== "undefined" && !Element.prototype.animate) {
  Element.prototype.animate = () => ({
    finished: Promise.resolve(),
    play: () => {},
    pause: () => {},
    cancel: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    currentTime: 0,
    playbackRate: 1,
    startTime: null,
    timeline: null,
  }) as unknown as Animation;
}

// jsdom lacks scrollIntoView / scrollTo.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
if (typeof Element !== "undefined" && !Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {};
}
