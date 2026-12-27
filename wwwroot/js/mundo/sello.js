// El sello de China cae una sola vez (Pages/Mundo/China.cshtml, visita en la que se estampa): se lleva la página hasta él
// y la animación espera a que esté entero a la vista, para que nadie se la pierda en un móvil bajo.
(() => {
  const s = document.querySelector('.mu-sellado.recien'), sello = s && s.querySelector('.mu-sellazo');
  if (!sello) return;
  s.classList.add('espera');
  let hecho = false;
  const cae = () => { if (hecho) return; hecho = true; clearInterval(mira); s.classList.remove('espera'); s.classList.add('cae'); };
  const aLaVista = () => { const r = sello.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 70; };   // 70: la barra de abajo
  const mira = setInterval(() => { if (aLaVista()) setTimeout(cae, 250); }, 200);
  setTimeout(cae, 8000);   // por si acaso: nunca se queda escondido
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => s.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }), 500);
})();
