// Piste « My Hero » : le flacon tourne avec la page (48 images, une face de l'étiquette toutes les 8 images)

const N = 48;
const toile = document.querySelector('.flacon canvas');
const ctx = toile.getContext('2d');
const images = [];
let voulue = 0, affichee = -1;

function dessiner() {
    // L'image demandée, sinon la plus proche déjà chargée
    let k = -1;
    for (let d = 0; d <= N / 2 && k < 0; d++) {
        k = [(voulue + d) % N, (voulue - d + N) % N].find((n) => images[n]?.naturalWidth) ?? -1;
    }
    if (k < 0 || k === affichee) return;
    affichee = k;
    ctx.clearRect(0, 0, toile.width, toile.height);
    ctx.drawImage(images[k], 0, 0, toile.width, toile.height);
}

function charger(n) {
    if (images[n]) return;
    images[n] = new Image();
    images[n].onload = dessiner;
    images[n].src = `img/flacon/${String(n).padStart(2, '0')}.webp`;
}
charger(0);
addEventListener('load', () => { for (let n = 1; n < N; n++) charger(n); });

// Menu : section en cours et face du flacon
const liens = [...document.querySelectorAll('.nav a[href^="#"]')];
const sections = liens.map((a) => document.querySelector(a.hash));
function suivre() {
    const i = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.5);
    liens.forEach((a, n) => a.classList.toggle('ici', n === i));
    // Le flacon reste sur une face, puis tourne quand la section suivante arrive
    let face = 0;
    sections.forEach((s) => {
        const t = Math.min(1, Math.max(0, (innerHeight * 0.85 - s.getBoundingClientRect().top) / (innerHeight * 0.6)));
        face += t * t * (3 - 2 * t);
    });
    voulue = Math.round(face * 8) % N;
    dessiner();
    document.body.style.setProperty('--tour', face);
}
addEventListener('scroll', suivre, { passive: true });
addEventListener('resize', suivre);
suivre();
