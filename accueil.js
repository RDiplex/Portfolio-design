// Page d'accueil : scène 3D de l'intro et cartes qui s'inclinent sous la souris

const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Cartes Projets et Centres d'intérêt ---------- */

if (!reduit && matchMedia('(hover: hover)').matches) {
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

/* ---------- Scène 3D : une balle grimpe les positions, de la 4e à la 1re ---------- */

// Les marches, de gauche à droite
const MARCHES = [
    { numero: '4', couleur: '#FEB68F', texte: '#211A17', hauteur: 1.1 },
    { numero: '3', couleur: '#4071F4', texte: '#FAF0E6', hauteur: 1.7 },
    { numero: '2', couleur: '#B22222', texte: '#FAF0E6', hauteur: 2.4 },
    { numero: '1', couleur: '#F4CA16', texte: '#211A17', hauteur: 3.2 }
];
const LARGEUR = 1.5;
const RAYON = 0.34;    // de la balle
const SAUT = 0.62;     // durée d'un saut, en secondes
const PAUSE = 2.8;     // temps passé sur la première marche

async function lancerScene() {
    const canvas = document.getElementById('scene');
    // three.js n'est téléchargé qu'une fois la page affichée. En cas d'échec, la photo reste seule
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');
    await document.fonts.load('100px "Bebas Neue"');

    const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 1, 60);

    // Lumières
    scene.add(new THREE.HemisphereLight('#ffffff', '#f3c9ae', 2.1));
    const soleil = new THREE.DirectionalLight('#fff3e2', 2.2);
    soleil.position.set(-5, 9, 7);
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048);
    soleil.shadow.radius = 6;
    soleil.shadow.normalBias = 0.03;
    Object.assign(soleil.shadow.camera, { left: -7, right: 7, top: 7, bottom: -4, far: 30 });
    scene.add(soleil);

    const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.16 }));
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    scene.add(sol);

    const matiere = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...options });

    function ajouter(parent, geometrie, materiau) {
        const objet = new THREE.Mesh(geometrie, materiau);
        objet.castShadow = objet.receiveShadow = true;
        parent.add(objet);
        return objet;
    }

    // Bloc aux arêtes arrondies, posé sur y = 0
    function bloc(l, h, p) {
        const b = 0.09;
        const forme = new THREE.Shape();
        const x = l / 2 - b, r = 0.08;
        forme.moveTo(-x + r, b);
        forme.lineTo(x - r, b);
        forme.quadraticCurveTo(x, b, x, b + r);
        forme.lineTo(x, h - b - r);
        forme.quadraticCurveTo(x, h - b, x - r, h - b);
        forme.lineTo(-x + r, h - b);
        forme.quadraticCurveTo(-x, h - b, -x, h - b - r);
        forme.lineTo(-x, b + r);
        forme.quadraticCurveTo(-x, b, -x + r, b);
        const g = new THREE.ExtrudeGeometry(forme, { depth: p - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 6, curveSegments: 6 });
        return g.translate(0, 0, -p / 2 + b);
    }

    function chiffre(texte, couleur) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const ctx = c.getContext('2d');
        ctx.font = '250px "Bebas Neue"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = couleur;
        ctx.fillText(texte, 128, 215);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
    }

    const marches = MARCHES.map((m, i) => {
        const groupe = new THREE.Group();
        groupe.position.x = (i - 1.5) * (LARGEUR + 0.04);
        ajouter(groupe, bloc(LARGEUR, m.hauteur, LARGEUR), matiere(m.couleur));
        const face = new THREE.Mesh(
            new THREE.PlaneGeometry(1.05, 1.05),
            new THREE.MeshBasicMaterial({ map: chiffre(m.numero, m.texte), transparent: true })
        );
        face.position.set(0, m.hauteur - 0.6, LARGEUR / 2 + 0.005);
        groupe.add(face);
        scene.add(groupe);
        return groupe;
    });

    const balle = ajouter(scene, new THREE.SphereGeometry(RAYON, 48, 32), matiere('#FAF0E6', { roughness: 0.3 }));

    // Loupe
    const loupe = new THREE.Group();
    ajouter(loupe, new THREE.TorusGeometry(0.62, 0.1, 24, 64), matiere('#211A17', { roughness: 0.35 }));
    const verre = new THREE.Mesh(
        new THREE.CircleGeometry(0.58, 48),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    loupe.add(verre);
    const manche = ajouter(loupe, new THREE.CapsuleGeometry(0.12, 0.75, 8, 24), matiere('#B22222'));
    manche.position.y = -1.2;
    scene.add(loupe);

    // Étapes de la balle : le sol, puis chaque marche
    const etapes = [
        { x: -4.1, y: RAYON },
        ...MARCHES.map((m, i) => ({ x: marches[i].position.x, y: m.hauteur + RAYON }))
    ];
    const CYCLE = SAUT * 4 + PAUSE + 0.9;

    function placerBalle(t) {
        const n = Math.floor(t / SAUT);
        let ecrase = 1, taille = 1, tour = 0;
        if (n < 4) {
            const p = t / SAUT - n;
            const a = etapes[n], b = etapes[n + 1];
            balle.position.set(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p + Math.sin(p * Math.PI) * 0.95, 0);
            ecrase = 1 - 0.25 * Math.max(0, 1 - Math.min(p, 1 - p) * 9);
            taille = n === 0 ? Math.min(1, p * 4) : 1;
        } else {
            const p = t - SAUT * 4;
            const haut = etapes[4];
            let y = haut.y;
            if (p < PAUSE) {
                // Petits rebonds de joie, de plus en plus bas
                const q = p % 0.7, k = Math.floor(p / 0.7);
                if (k < 3) y += Math.sin(q / 0.7 * Math.PI) * [0.7, 0.4, 0.15][k];
            } else {
                // Grand saut, puis elle repart du sol
                const q = (p - PAUSE) / 0.9;
                y += q * 1.6;
                taille = Math.max(0.001, 1 - q * 1.3);
            }
            balle.position.set(haut.x, y, 0);
        }
        balle.scale.set(taille * (2 - ecrase), taille * ecrase, taille * (2 - ecrase));
        balle.position.y -= RAYON * taille * (1 - ecrase);
        // La marche s'enfonce un peu quand la balle atterrit
        marches.forEach((m, i) => {
            const d = t - SAUT * (i + 1);
            m.position.y = d > 0 ? -0.12 * Math.exp(-d * 7) * Math.cos(d * 16) * Math.min(1, d * 30) : 0;
        });
    }

    const souris = { x: 0, y: 0 }, vue = { x: 0, y: 0 };
    if (!reduit) {
        addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            souris.x = e.clientX / innerWidth - 0.5;
            souris.y = e.clientY / innerHeight - 0.5;
        });
    }

    let distance = 18, centreY = 2.4;

    function dessiner(t) {
        placerBalle(reduit ? SAUT * 4 + PAUSE - 0.1 : t % CYCLE);
        loupe.position.set(-2.95, 4.75 + Math.sin(t * 1.1) * 0.12, 0.8);
        loupe.rotation.set(0.1, -0.35 + Math.sin(t * 0.7) * 0.25, -0.6);
        vue.x += (souris.x - vue.x) * 0.06;
        vue.y += (souris.y - vue.y) * 0.06;
        const angle = -0.32 + vue.x * 0.5;
        camera.position.set(Math.sin(angle) * distance, centreY + distance * (0.24 - vue.y * 0.16), Math.cos(angle) * distance);
        camera.lookAt(0, centreY, 0);
        rendu.render(scene, camera);
    }

    function dimensionner() {
        const { clientWidth: l, clientHeight: h } = canvas;
        rendu.setSize(l, h, false);
        camera.aspect = l / h;
        // Recule la caméra pour que les marches tiennent en largeur (8 unités) et en hauteur (7,2)
        const tan = Math.tan(camera.fov * Math.PI / 360);
        const largeurVue = Math.max(8, 7.2 * camera.aspect);
        distance = largeurVue / camera.aspect / 2 / tan;
        // Les marches restent posées en bas de la scène
        centreY = largeurVue / camera.aspect / 2 - 0.9;
        camera.updateProjectionMatrix();
    }

    let visible = true, image = 0, temps = reduit ? 0 : -0.4, avant = 0;

    function boucle(maintenant) {
        image = 0;
        temps += Math.min(0.05, (maintenant - avant) / 1000);
        avant = maintenant;
        dessiner(Math.max(0, temps));
        if (visible && !document.hidden && !reduit) image = requestAnimationFrame(boucle);
    }

    function relancer() {
        if (!image) image = requestAnimationFrame(boucle);
    }

    new ResizeObserver(() => { dimensionner(); relancer(); }).observe(canvas);
    // La scène s'arrête quand elle n'est plus à l'écran
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) relancer(); }).observe(canvas);
    document.addEventListener('visibilitychange', relancer);

    dimensionner();
    dessiner(0);
    canvas.classList.add('prete');
}

function demarrer() {
    lancerScene().catch((erreur) => console.warn('Scène 3D non affichée :', erreur));
}
if (document.readyState === 'complete') demarrer();
else addEventListener('load', demarrer);
