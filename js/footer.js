// The animated name at the bottom of every page. Without 3D, plain text shows instead.
const canvas = document.getElementById('sign');
new IntersectionObserver(async ([entry], watch) => {
  if (!entry.isIntersecting) return;
  watch.disconnect();
  try {
    const { sign } = await import('./scene.js');
    await Promise.all([document.fonts.load('600 40px Poppins'), document.fonts.load('italic 500 40px "Libre Caslon Text"')]);
    sign(canvas);
    canvas.parentElement.classList.add('ready');
  } catch { /* the text stays */ }
}, { rootMargin: '600px' }).observe(canvas);
