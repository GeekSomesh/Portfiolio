// True while the visitor's system asks for less motion
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Resolves once the browser has had a chance to put the page's text on screen.
export const painted = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); setTimeout(done, 250); });
