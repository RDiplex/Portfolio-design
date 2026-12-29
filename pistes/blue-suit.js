// Piste « Blue Suit »

// Menu : section en cours
const liens = [...document.querySelectorAll('.nav a[href^="#"]')];
const sections = liens.map((a) => document.querySelector(a.hash));
function suivre() {
    const i = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.5);
    liens.forEach((a, n) => a.classList.toggle('ici', n === i));
}
addEventListener('scroll', suivre, { passive: true });
addEventListener('resize', suivre);
suivre();
