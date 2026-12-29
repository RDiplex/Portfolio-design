// Piste « Play with Fire » : flammes floues, halo ambré et reflet au sol (WebGL, sans bibliothèque)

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
    d.x *= clamp(taille.x / taille.y / 1.3, .5, 1.); // plus fines sur mobile
    vec2 p = (uv - c) / d;
    float y = clamp(p.y, 0., 1.);
    p.x += ((bruit(vec2(p.y * 2.2 - temps * 1.1, graine)) - .5) * 1.3 + vent * 1.2) * y;
    p.x += (bruit(vec2(p.y * 5. - temps * 2., graine + 9.)) - .5) * .35 * y;
    float haut = .8 + .35 * bruit(vec2(temps * .9, graine + 4.));
    y = p.y / haut;
    float largeur = pow(max(y, 0.), .42) * pow(max(1. - y, 0.), .8) * 1.25;
    return smoothstep(0., .55, largeur - abs(p.x)) * smoothstep(0., .1, y);
}

vec3 scene(vec2 uv, float ratio) {
    // Halo ambré venu d'en haut à droite, sur un fond brun
    float h = length((uv - vec2(ratio * 1.02, 1.05)) * vec2(.75, .95) / max(ratio * .62, .42));
    vec3 c = mix(vec3(.99, .84, .54), vec3(.90, .52, .15), smoothstep(0., .32, h));
    c = mix(c, vec3(.47, .23, .06), smoothstep(.25, .72, h));
    c = mix(c, vec3(.075, .032, .016), smoothstep(.6, 1.25, h));
    float x = min(ratio, 1.9);
    float f = flamme(uv, vec2(x * .07, sol - .02), vec2(.12, .42), 1.)
            + flamme(uv, vec2(x * .15, sol - .02), vec2(.09, .30), 5.) * .95
            + flamme(uv, vec2(x * -.01, sol - .02), vec2(.11, .32), 11.) * .8;
    f = min(f, 1.25);
    c += vec3(1., .20, .03) * smoothstep(0., .5, f) * .62;
    c += vec3(.75, .48, .08) * smoothstep(.3, .9, f) * .85;
    c += vec3(.25, .30, .28) * smoothstep(.7, 1.2, f);
    // Lueur autour du feu
    c += vec3(.30, .09, .015) * exp(-length((uv - vec2(x * .09, sol + .18)) * vec2(1.6, 1.2)) * 3.2);
    return c;
}

void main() {
    vec2 uv = gl_FragCoord.xy / taille.y;
    float ratio = taille.x / taille.y;
    vec3 c;
    if (uv.y < sol) {
        // Le sol noir laqué renvoie la scène, assombrie
        vec2 r = vec2(uv.x + (bruit(vec2(uv.y * 90., temps * .3)) - .5) * .006, 2. * sol - uv.y);
        c = scene(r, ratio) * mix(.16, .52, uv.y / sol);
    } else {
        c = scene(uv, ratio);
        c *= mix(.72, 1., smoothstep(0., .02, uv.y - sol));
    }
    // Braises
    for (float i = 0.; i < 14.; i++) {
        float v = fract(temps * (.035 + .03 * hasard(vec2(i, 2.))) + hasard(vec2(i, 3.)));
        vec2 b = vec2(ratio * .5 * hasard(vec2(i, 1.)) + sin(temps * .6 + i * 2.) * .03 + vent * v * .4, sol + v * .85);
        c += vec3(1., .5, .12) * smoothstep(.0045, .0, length(uv - b)) * sin(v * 3.14);
    }
    c += (hasard(gl_FragCoord.xy) - .5) * .02;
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
            // Hauteur du sol : la même que dans le CSS (--sol)
            gl.uniform1f(uSol, parseFloat(getComputedStyle(toile).getPropertyValue('--sol')) / 100);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            toile.classList.add('prete');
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
        document.querySelector('.intro').addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse') cible = e.clientX / innerWidth - 0.4;
        });
    }
}
