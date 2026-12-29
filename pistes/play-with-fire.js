// Piste « Play with Fire » : flammes sur le décor (WebGL, sans bibliothèque), menu et lames

const toile = document.getElementById('flammes');
const gl = toile.getContext('webgl', { antialias: false });
const fixe = matchMedia('(prefers-reduced-motion: reduce)').matches;

const SOMMETS = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

const COULEURS = `
precision highp float;
uniform vec2 taille;
uniform float temps, vent, sol;

float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x),
               mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y);
}

// Une langue de feu posée en c, de largeur et hauteur d
float flamme(vec2 uv, vec2 c, vec2 d, float graine) {
    vec2 p = (uv - c) / d;
    float y = clamp(p.y, 0., 1.);
    p.x += ((bruit(vec2(p.y * 2.2 - temps * 1.1, graine)) - .5) * 1.3 + vent * 1.2) * y;
    p.x += (bruit(vec2(p.y * 5. - temps * 2., graine + 9.)) - .5) * .7 * y;
    float haut = .8 + .35 * bruit(vec2(temps * .9, graine + 4.));
    y = p.y / haut;
    float largeur = pow(max(y, 0.), .42) * pow(max(1. - y, 0.), .8) * 1.25;
    // Le cœur vacille : des creux sombres remontent dans la flamme
    float creux = .55 + .75 * bruit(vec2(p.x * 2.6 + graine, p.y * 3. - temps * 1.7));
    return smoothstep(0., .8, largeur - abs(p.x)) * smoothstep(0., .3, y) * creux;
}

// Trois langues de feu : à droite en paysage, au centre en portrait
vec3 scene(vec2 uv, float ratio) {
    float l = 1., x = ratio > 1. ? ratio * .93 : ratio * .5;
    float f = flamme(uv, vec2(x, sol - .03), vec2(.17, .50) * l, 1.)
            + flamme(uv, vec2(x + .085 * l, sol - .03), vec2(.12, .36) * l, 5.) * .95
            + flamme(uv, vec2(x - .09 * l, sol - .03), vec2(.15, .40) * l, 11.) * .8;
    f = min(f, 1.25);
    return vec3(1., .22, .03) * smoothstep(0., .5, f) * .75
         + vec3(.6, .50, .10) * smoothstep(.3, .9, f) * .85
         + vec3(.2, .28, .26) * smoothstep(.7, 1.2, f);
}

void main() {
    vec2 uv = gl_FragCoord.xy / taille.y;
    float ratio = taille.x / taille.y;
    // Le sol laqué renvoie les flammes, assombries
    vec3 c = uv.y < sol
        ? scene(vec2(uv.x + (bruit(vec2(uv.y * 90., temps * .3)) - .5) * .006, 2. * sol - uv.y), ratio) * mix(.05, .34, uv.y / sol)
        : scene(uv, ratio);
    // Braises
    for (float i = 0.; i < 14.; i++) {
        float v = fract(temps * (.035 + .03 * hasard(vec2(i, 2.))) + hasard(vec2(i, 3.)));
        vec2 b = vec2(ratio * (ratio > 1. ? .5 + .48 * hasard(vec2(i, 1.)) : hasard(vec2(i, 1.))) + sin(temps * .6 + i * 2.) * .03 + vent * v * .3, sol + v * .7);
        c += vec3(1., .5, .12) * smoothstep(.004, .0, length(uv - b)) * sin(v * 3.14);
    }
    gl_FragColor = vec4(c, 1.);
}`;

if (gl) {
    const programme = gl.createProgram();
    [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, COULEURS]].forEach(([type, code]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        gl.attachShader(programme, s);
    });
    gl.linkProgram(programme);

    if (gl.getProgramParameter(programme, gl.LINK_STATUS)) {
        gl.useProgram(programme);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.bindAttribLocation(programme, 0, 'p');
        gl.vertexAttribPointer(gl.getAttribLocation(programme, 'p'), 2, gl.FLOAT, false, 0, 0);
        const u = (nom) => gl.getUniformLocation(programme, nom);
        const uTaille = u('taille'), uTemps = u('temps'), uVent = u('vent'), uSol = u('sol');

        let visible = true, image = 0, cible = 0, vent = 0;

        function dessiner(t) {
            image = 0;
            vent += (cible - vent) * 0.04;
            gl.uniform2f(uTaille, toile.width, toile.height);
            gl.uniform1f(uTemps, fixe ? 3 : t / 1000);
            gl.uniform1f(uVent, vent);
            // Hauteur de l'horizon dans l'image du décor (paysage ou portrait)
            gl.uniform1f(uSol, toile.width > toile.height ? 0.225 : 0.295);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (visible && !document.hidden && !fixe) image = requestAnimationFrame(dessiner);
        }

        function relancer() {
            if (!image) image = requestAnimationFrame(dessiner);
        }

        new ResizeObserver(() => {
            // Image volontairement petite : tout est flou, et c'est plus léger à calculer
            const e = Math.min(1, 900 / toile.clientWidth);
            toile.width = toile.clientWidth * e;
            toile.height = toile.clientHeight * e;
            gl.viewport(0, 0, toile.width, toile.height);
            relancer();
        }).observe(toile);
        new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) relancer(); }).observe(toile);
        document.addEventListener('visibilitychange', relancer);

        // La souris fait pencher les flammes
        document.querySelector('.ouverture').addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse') cible = e.clientX / innerWidth - 0.6;
        });
    }
}

// Lames : une seule ouverte, au survol ou au clavier
const lames = [...document.querySelectorAll('.loisir')];
const ouvrir = (l) => lames.forEach((x) => x.classList.toggle('ouvert', x === l));
lames.forEach((l) => ['pointerenter', 'focus'].forEach((e) => l.addEventListener(e, () => ouvrir(l))));
ouvrir(lames[0]);

// Menu : section en cours et progression de la mèche
const liens = [...document.querySelectorAll('.nav a[href^="#"]')];
const sections = liens.map((a) => document.querySelector(a.hash));
function suivre() {
    const i = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.5);
    liens.forEach((a, n) => a.classList.toggle('ici', n === i));
    document.querySelector('.nav').style.setProperty('--lu', scrollY / (document.documentElement.scrollHeight - innerHeight));
}
addEventListener('scroll', suivre, { passive: true });
addEventListener('resize', suivre);
suivre();
