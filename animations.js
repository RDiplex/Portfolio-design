// Animations au scroll (bibliothèque AOS), communes à toutes les pages

AOS.init({
    duration: 600, // durée en millisecondes
    offset: 60,    // l'élément apparaît quand il dépasse de 60 px du bas de l'écran
    once: true,    // l'animation n'est jouée qu'une fois
    // Pas d'animation si le visiteur l'a demandé dans les réglages de son appareil
    disable: () => matchMedia('(prefers-reduced-motion: reduce)').matches
});

// Les polices et les images changent la hauteur de la page : on recalcule les positions une fois tout chargé
window.addEventListener('load', AOS.refresh);

// Une fois l'élément apparu, on retire data-aos : sinon AOS bloque ou retarde les effets au survol
document.addEventListener('transitionend', (e) => {
    if (e.target.classList.contains('aos-animate')) e.target.removeAttribute('data-aos');
});
