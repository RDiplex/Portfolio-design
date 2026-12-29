// Page d'accueil : effets qui suivent la souris

// Rien sur écran tactile, ni si le visiteur a demandé moins d'animations
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    // Intro : le décor suit la souris (--mx et --my, utilisés dans le CSS)
    const intro = document.querySelector('.intro');
    const visuel = document.querySelector('.intro-visuel') || intro;
    intro.addEventListener('pointermove', (e) => {
        visuel.style.setProperty('--mx', e.clientX / innerWidth - 0.5);
        visuel.style.setProperty('--my', e.clientY / innerHeight - 0.5);
    });

    // Projets et Centres d'intérêt : les cartes s'inclinent
    document.querySelectorAll('.projet, .loisir').forEach((carte) => {
        carte.addEventListener('pointermove', (e) => {
            const r = carte.getBoundingClientRect();
            carte.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
            carte.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 10}deg`);
        });
        carte.addEventListener('pointerleave', () => {
            carte.style.removeProperty('--ry');
            carte.style.removeProperty('--rx');
        });
    });
}
