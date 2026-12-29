// Galerie plein écran : prend en compte toutes les .gallery-item img de la page, dans l'ordre du HTML

// La fenêtre est créée ici pour ne pas la recopier dans chaque page
document.body.insertAdjacentHTML('beforeend', `
    <div id="lightbox" class="lightbox-overlay">
        <div class="lightbox-content">
            <div id="lightbox-image"></div>
            <div class="lightbox-counter"></div>
            <button class="lightbox-close">✕</button>
            <button class="lightbox-prev">‹</button>
            <button class="lightbox-next">›</button>
        </div>
    </div>
`);

const lightbox = document.getElementById('lightbox');
const images = document.querySelectorAll('.gallery-item img');
let position = 0; // numéro de l'image affichée, en partant de 0

function afficherImage(numero) {
    // Après la dernière image on revient à la première, et inversement
    position = (numero + images.length) % images.length;
    document.getElementById('lightbox-image').replaceChildren(images[position].cloneNode());
    lightbox.querySelector('.lightbox-counter').textContent = `${position + 1} / ${images.length}`;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden'; // Bloque le scroll de la page
}

function fermer() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
}

// Souris et tactile
images.forEach((image, numero) => {
    image.parentElement.addEventListener('click', () => afficherImage(numero));
});
lightbox.querySelector('.lightbox-prev').addEventListener('click', () => afficherImage(position - 1));
lightbox.querySelector('.lightbox-next').addEventListener('click', () => afficherImage(position + 1));
lightbox.querySelector('.lightbox-close').addEventListener('click', fermer);
lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) fermer(); // Clic sur le fond, pas sur l'image
});

// Clavier
document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') fermer();
    if (e.key === 'ArrowLeft') afficherImage(position - 1);
    if (e.key === 'ArrowRight') afficherImage(position + 1);
});
