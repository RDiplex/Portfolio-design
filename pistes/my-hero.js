// Piste « My Hero » : la bande bleue affiche en doré le titre de la section en cours

const bande = document.querySelector('.tranche');
const titres = ['.poste', ...[...document.querySelectorAll('section h2')]].map((e) => {
    const mots = (e.textContent ?? document.querySelector(e).textContent).split(' ');
    const t = document.createElement('span'), gras = document.createElement('b');
    gras.textContent = mots.pop();
    t.append(mots.length ? mots.join(' ') + ' ' : '', gras);
    // La taille suit la longueur du titre pour remplir la hauteur
    t.style.fontSize = `min(${Math.min(15, 88 / (t.textContent.length * 0.68)).toFixed(1)}vh, 11vw)`;
    bande.append(t);
    return t;
});

// Menu : section en cours et titre de la bande
const liens = [...document.querySelectorAll('.nav a[href^="#"]')];
const sections = liens.map((a) => document.querySelector(a.hash));
function suivre() {
    const i = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.5);
    liens.forEach((a, n) => a.classList.toggle('ici', n === i));
    // Un titre reste en place, puis cède la place quand la section suivante arrive
    let face = 0;
    sections.forEach((s) => {
        const t = Math.min(1, Math.max(0, (innerHeight * 0.6 - s.getBoundingClientRect().top) / (innerHeight * 0.35)));
        face += t * t * (3 - 2 * t);
    });
    titres.forEach((t, n) => t.style.setProperty('--x', (n - face) * 2.4));
    document.body.style.setProperty('--tour', face);
}
addEventListener('scroll', suivre, { passive: true });
addEventListener('resize', suivre);
suivre();
