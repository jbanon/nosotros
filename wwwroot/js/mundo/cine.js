// El corto de la portada de China: la tarjeta enseña el cartel y, al tocarlo, el vídeo se abre a pantalla entera
// (dentro de la tarjeta los rótulos no se leerían). Una capa propia, sin la API de pantalla completa: va igual en iPhone.
(function () {
    var abre = document.getElementById('mu-cine-abre'), sala = document.getElementById('mu-sala');
    if (!abre || !sala) return;
    var video = sala.querySelector('video'), cierra = sala.querySelector('.mu-sala-cierra');

    function abrir() {
        if (!video.getAttribute('src')) video.setAttribute('src', video.dataset.src);   // no se pide el vídeo hasta que se quiere ver
        sala.hidden = false;
        history.pushState({sala: 1}, '');   // para que «atrás» cierre el vídeo en vez de irse de la página
        document.documentElement.classList.add('mu-en-sala');
        var p = video.play();
        if (p && p.catch) p.catch(function () { });   // si el navegador no deja arrancar solo, quedan los mandos
        cierra.focus();
    }
    function cerrar(porAtras) {
        if (sala.hidden) return;
        video.pause();
        sala.hidden = true;
        document.documentElement.classList.remove('mu-en-sala');
        abre.focus();
        if (porAtras !== true && history.state && history.state.sala) history.back();   // quita la entrada que se puso al abrir
    }
    window.addEventListener('popstate', function () { cerrar(true); });
    abre.addEventListener('click', abrir);
    cierra.addEventListener('click', function () { cerrar(); });
    sala.addEventListener('click', function (e) { if (e.target === sala) cerrar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    video.addEventListener('ended', function () { video.currentTime = 0; cerrar(); });
})();
