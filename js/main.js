/* =========================================================
   LITO · Portfolio de Maxime Bernier
   1. Les formes : dessin et orbite autour du centre
   2. Le fond animé et les fils entre le centre et les formes
   3. Le centre : titre qui s'affine, photo qui s'incline
   4. Le zoom : une forme s'agrandit en plein écran
   5. Dans les panneaux : téléphones, compteurs, reflets, formulaire
   ========================================================= */

const EMAIL = "litobernier@gmail.com";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

const pointer = { x: -9999, y: -9999, active: false };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const scene = document.getElementById("scene");
const core = document.getElementById("core");
const zoom = document.getElementById("zoom");
const zoomScroll = document.getElementById("zoom-scroll");
const closeButton = document.getElementById("zoom-close");


/* =========================================================
   1. LES FORMES
   Chaque forme est décrite par 8 points (de 0 à 1), dans le
   sens des aiguilles d'une montre, en partant du haut à gauche.
   Le plein écran a aussi 8 points : c'est ce qui permet à la
   forme de « grandir » proprement jusqu'à remplir l'écran.
   ========================================================= */

const SHAPES = {
    square: [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]],
    grid: [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]],
    hexagon: [[.25, .06], [.5, .06], [.75, .06], [1, .5], [.75, .94], [.5, .94], [.25, .94], [0, .5]],
    diamond: [[.25, .25], [.5, 0], [.75, .25], [1, .5], [.75, .75], [.5, 1], [.25, .75], [0, .5]],
    triangle: [[0, 0], [.5, .25], [.85, .425], [1, .5], [.85, .575], [.5, .75], [0, 1], [0, .5]],
    doc: [[0, 0], [.36, 0], [.72, 0], [1, .26], [1, 1], [.5, 1], [0, 1], [0, .5]]
};

const FULL_SCREEN = "polygon(0% 0%, 50% 0%, 100% 0%, 100% 50%, 100% 100%, 50% 100%, 0% 100%, 0% 50%)";

const sats = [...document.querySelectorAll(".sat")].map((el, index) => ({
    el,
    index,
    id: el.getAttribute("href").startsWith("#") ? el.getAttribute("href").slice(1) : null,
    shape: el.dataset.shape,
    baseSize: parseFloat(el.dataset.size),
    ratio: parseFloat(el.dataset.ratio || "1"),
    round: parseFloat(el.dataset.round || "0"),
    zoomable: el.dataset.zoom !== "false",
    w: 0, h: 0, x: 0, y: 0,
    pullX: 0, pullY: 0
}));

const satById = Object.fromEntries(sats.filter((s) => s.id).map((s) => [s.id, s]));

/* Dessine le contour de chaque forme en SVG, à sa taille réelle */
function drawShape(sat) {
    const { w, h } = sat;
    const pts = SHAPES[sat.shape].map(([px, py]) => `${(px * w).toFixed(1)},${(py * h).toFixed(1)}`).join(" ");
    let body = `<polygon class="body" points="${pts}"/>`;
    let defs = "";
    let detail = "";

    if (sat.round) {
        body = `<rect class="body" x="0" y="0" width="${w}" height="${h}" rx="${sat.round * w / sat.baseSize}"/>`;
    }

    if (sat.el.classList.contains("sat-melodrop")) {
        defs = `<defs><linearGradient id="melodrop-stroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#ffa3c8"/><stop offset=".35" stop-color="#ffb48c"/>
            <stop offset=".6" stop-color="#ffe28f"/><stop offset=".8" stop-color="#92e6c4"/>
            <stop offset="1" stop-color="#b9a6ff"/></linearGradient></defs>`;
    }

    if (sat.shape === "grid") {
        // « Stack » : deux carrés empilés derrière le carré principal
        const o = w * 0.07;
        detail = `<rect class="detail" x="${-o * 2}" y="${-o * 2}" width="${w}" height="${h}"/>
                  <rect class="detail" x="${-o}" y="${-o}" width="${w}" height="${h}"/>`;
        body = detail + body;
        detail = "";
    }

    if (sat.shape === "doc") {
        // Le coin plié et deux lignes de texte
        detail = `<polyline class="detail" points="${w * .72},0 ${w * .72},${h * .26} ${w},${h * .26}"/>
                  <line class="detail" x1="${w * .18}" y1="${h * .78}" x2="${w * .82}" y2="${h * .78}"/>
                  <line class="detail" x1="${w * .18}" y1="${h * .86}" x2="${w * .6}" y2="${h * .86}"/>`;
    }

    sat.el.querySelector(".sat-shape").innerHTML =
        `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs}${body}${detail}</svg>`;
}

/* Le chemin de l'orbite : un rectangle aux coins arrondis, comme le O du logo */
const orbit = { cx: 0, cy: 0, a: 0, b: 0, r: 0, length: 0, offset: 0, speed: 1 };

function pointOnOrbit(distance) {
    const { a, b, r } = orbit;
    const straightX = 2 * (a - r);
    const straightY = 2 * (b - r);
    const arc = Math.PI * r / 2;
    const segments = [straightX, arc, straightY, arc, straightX, arc, straightY, arc];
    let d = ((distance % orbit.length) + orbit.length) % orbit.length;
    let i = 0;
    while (d > segments[i]) {
        d -= segments[i];
        i++;
    }
    const t = segments[i] ? d / segments[i] : 0;
    const angle = (start) => start + t * Math.PI / 2;

    switch (i) {
        case 0: return [-a + r + d, -b];
        case 1: return [a - r + Math.cos(angle(-Math.PI / 2)) * r, -b + r + Math.sin(angle(-Math.PI / 2)) * r];
        case 2: return [a, -b + r + d];
        case 3: return [a - r + Math.cos(angle(0)) * r, b - r + Math.sin(angle(0)) * r];
        case 4: return [a - r - d, b];
        case 5: return [-a + r + Math.cos(angle(Math.PI / 2)) * r, b - r + Math.sin(angle(Math.PI / 2)) * r];
        case 6: return [-a, b - r - d];
        default: return [-a + r + Math.cos(angle(Math.PI)) * r, -b + r + Math.sin(angle(Math.PI)) * r];
    }
}

/* Zone occupée par le centre (les fils partent de son bord) */
const coreBox = { cx: 0, cy: 0, hw: 0, hh: 0 };

function measureCore() {
    const r = core.getBoundingClientRect();
    coreBox.cx = r.left + r.width / 2;
    coreBox.cy = r.top + r.height / 2;
    coreBox.hw = r.width / 2 + 24;
    coreBox.hh = r.height / 2 + 24;
}

/* Calcule les tailles et l'orbite selon l'écran */
function layout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const portrait = vw / vh < 0.8 || vw <= 640;
    const short = !portrait && vh < 560;   // téléphone tenu à l'horizontale
    const k = portrait ? clamp(vw / 700, 0.5, 0.85) : clamp(Math.min(vh / 880, vw / 760), short ? 0.42 : 0.62, 1.1);

    sats.forEach((sat) => {
        const size = Math.max(sat.baseSize * k, 46);
        sat.w = size * (sat.ratio < 1 ? sat.ratio : 1);
        sat.h = size;
        sat.el.style.width = sat.w + "px";
        sat.el.style.height = sat.h + "px";
        sat.el.style.setProperty("--k", Math.max(k, 0.74).toFixed(3));
        drawShape(sat);
    });

    const biggest = Math.max(...sats.map((s) => s.h));
    orbit.cx = vw / 2;
    orbit.cy = vh / 2 - (portrait ? 6 : 10);
    orbit.a = Math.min(vw / 2 - biggest / 2 - (portrait ? 6 : 28), 720);
    orbit.b = Math.min(vh / 2 - biggest / 2 - (portrait ? 40 : short ? 30 : 52), 400);
    orbit.r = Math.min(orbit.a, orbit.b) * 0.55;
    orbit.length = 4 * (orbit.a - orbit.r) + 4 * (orbit.b - orbit.r) + 2 * Math.PI * orbit.r;

    measureCore();
    placeSats(0);

    if (reduceMotion) drawBackground(0);
}

/* Place les formes sur l'orbite (et les attire un peu vers la souris) */
let hovered = null;

function placeSats(dt) {
    const lap = 140; // secondes pour un tour complet
    orbit.speed = lerp(orbit.speed, hovered || zoomOpen ? 0 : 1, 0.06);
    if (!reduceMotion) orbit.offset += (orbit.length / lap) * dt * orbit.speed;

    sats.forEach((sat, i) => {
        const [ox, oy] = pointOnOrbit(orbit.offset + (i / sats.length) * orbit.length);
        const cx = orbit.cx + ox;
        const cy = orbit.cy + oy;

        // Attraction douce vers la souris
        let targetX = 0;
        let targetY = 0;
        if (finePointer && !reduceMotion && pointer.active) {
            const dx = pointer.x - cx;
            const dy = pointer.y - cy;
            const dist = Math.hypot(dx, dy) || 1;
            const reach = 260;
            if (dist < reach) {
                const force = Math.pow(1 - dist / reach, 2) * 26;
                targetX = (dx / dist) * force;
                targetY = (dy / dist) * force;
            }
        }
        sat.pullX = lerp(sat.pullX, targetX, 0.1);
        sat.pullY = lerp(sat.pullY, targetY, 0.1);

        sat.x = cx + sat.pullX - sat.w / 2;
        sat.y = cy + sat.pullY - sat.h / 2;
        sat.el.style.transform = `translate3d(${sat.x.toFixed(1)}px, ${sat.y.toFixed(1)}px, 0)`;
    });
}

sats.forEach((sat) => {
    sat.el.style.setProperty("--i", sat.index);
    sat.el.addEventListener("pointerenter", () => { hovered = sat; });
    sat.el.addEventListener("pointerleave", () => { if (hovered === sat) hovered = null; });
    // Le clavier met l'orbite en pause, pas un focus donné par le code après un clic
    sat.el.addEventListener("focus", () => { if (sat.el.matches(":focus-visible")) hovered = sat; });
    sat.el.addEventListener("blur", () => { if (hovered === sat) hovered = null; });
});


/* =========================================================
   2. LE FOND ANIMÉ
   Des petits traits en diagonale qui tournent autour de la
   souris, une onde au clic, et des fils fins entre le centre
   et chaque forme.
   ========================================================= */

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

const GAP = 34;
const RADIUS = 170;
const BASE_ANGLE = -Math.PI / 4;
const ORANGE = [255, 136, 0];
const WHITE = [244, 244, 242];

let width = 0;
let height = 0;
let presence = 0;
const ripples = [];

function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function mixAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
}

function drawBackground(time) {
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    const seconds = time / 1000;

    const calm = [new Path2D(), new Path2D(), new Path2D()];
    const lit = [];

    for (let row = -1; row * GAP < height + GAP; row++) {
        const y = row * GAP;
        const shiftX = row % 2 ? GAP / 2 : 0;

        for (let col = -1; col * GAP < width + GAP; col++) {
            const x = col * GAP + shiftX;
            const wave = 0.5 + 0.5 * Math.sin((x + y) / 190 - seconds * 0.9);

            const dx = x - pointer.x;
            const dy = y - pointer.y;
            let near = Math.max(0, 1 - Math.hypot(dx, dy) / RADIUS) * presence;
            near = near * near * (3 - 2 * near);

            let ring = 0;
            for (const r of ripples) {
                const gap = Math.abs(Math.hypot(x - r.x, y - r.y) - r.radius);
                if (gap < 46) ring = Math.max(ring, (1 - gap / 46) * r.strength);
            }

            const heat = Math.max(near, ring);

            if (heat < 0.02) {
                const half = 6 + wave * 2;
                const bucket = wave < 0.33 ? 0 : wave < 0.66 ? 1 : 2;
                calm[bucket].moveTo(x - half * 0.7071, y + half * 0.7071);
                calm[bucket].lineTo(x + half * 0.7071, y - half * 0.7071);
                continue;
            }

            const angle = mixAngle(BASE_ANGLE, Math.atan2(dy, dx) + Math.PI / 2, near);
            lit.push([x, y, angle, 6 + wave * 2 + near * 7 + ring * 6, heat]);
        }
    }

    ctx.lineWidth = 1.5;
    [0.05, 0.08, 0.11].forEach((alpha, i) => {
        ctx.strokeStyle = `rgba(244, 244, 242, ${alpha})`;
        ctx.stroke(calm[i]);
    });

    ctx.lineWidth = 2;
    for (const [x, y, angle, half, heat] of lit) {
        const r = Math.round(lerp(WHITE[0], ORANGE[0], heat));
        const g = Math.round(lerp(WHITE[1], ORANGE[1], heat));
        const b = Math.round(lerp(WHITE[2], ORANGE[2], heat));
        const cos = Math.cos(angle) * half;
        const sin = Math.sin(angle) * half;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.1 + heat * 0.75})`;
        ctx.beginPath();
        ctx.moveTo(x - cos, y - sin);
        ctx.lineTo(x + cos, y + sin);
        ctx.stroke();
    }

    drawThreads();
}

/* L'orbite en pointillés et les fils entre le centre et les formes */
function drawThreads() {
    if (!orbit.length) return;

    ctx.save();
    ctx.setLineDash([2, 10]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(244, 244, 242, 0.12)";
    ctx.beginPath();
    ctx.roundRect(orbit.cx - orbit.a, orbit.cy - orbit.b, orbit.a * 2, orbit.b * 2, orbit.r);
    ctx.stroke();
    ctx.restore();

    // Chaque fil part du bord du centre, pour ne pas passer sur le texte
    const box = coreBox;
    sats.forEach((sat) => {
        const sx = sat.x + sat.w / 2;
        const sy = sat.y + sat.h / 2;
        const dx = sx - box.cx;
        const dy = sy - box.cy;
        const t = Math.min(box.hw / Math.abs(dx || 1e-6), box.hh / Math.abs(dy || 1e-6));
        if (t >= 1) return;
        const active = hovered === sat;
        ctx.strokeStyle = active ? "rgba(255, 136, 0, 0.6)" : "rgba(244, 244, 242, 0.08)";
        ctx.lineWidth = active ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(box.cx + dx * t, box.cy + dy * t);
        ctx.lineTo(sx, sy);
        ctx.stroke();
    });
}

function updateRipples() {
    for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 9;
        r.strength *= 0.965;
        if (r.strength < 0.03) ripples.splice(i, 1);
    }
}


/* =========================================================
   3. LE CENTRE
   Les lettres du titre s'affinent à l'approche de la souris
   (comme le trait fin du logo) et la photo s'incline.
   ========================================================= */

const chars = [];
const coreTitle = document.getElementById("core-title");
const coreVisual = document.getElementById("core-visual");
const tilt = { rx: 0, ry: 0 };

function splitTitle() {
    document.querySelectorAll(".core-title .line > span").forEach((holder) => {
        [...holder.childNodes].forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                const fragment = document.createDocumentFragment();
                [...node.textContent].forEach((letter) => {
                    if (letter === " ") {
                        fragment.append(" ");
                        return;
                    }
                    const span = document.createElement("span");
                    span.className = "char";
                    span.textContent = letter;
                    fragment.append(span);
                });
                node.replaceWith(fragment);
            } else if (node.classList && node.classList.contains("dot")) {
                node.classList.add("char");
            }
        });
    });

    document.querySelectorAll(".core-title .char").forEach((el) => chars.push({ el, weight: 800 }));
}

function updateTitle() {
    if (chars.length === 0) return;

    const area = coreTitle.getBoundingClientRect();
    const far = pointer.x < area.left - 240 || pointer.x > area.right + 240
        || pointer.y < area.top - 240 || pointer.y > area.bottom + 240;
    if (far && chars.every((c) => c.weight > 799)) return;

    // On lit toutes les positions, puis on écrit
    const targets = chars.map((c) => {
        const box = c.el.getBoundingClientRect();
        const dist = Math.hypot(box.left + box.width / 2 - pointer.x, box.top + box.height / 2 - pointer.y);
        return 800 - Math.max(0, 1 - dist / 200) * presence * 500;
    });

    chars.forEach((c, i) => {
        c.weight = lerp(c.weight, targets[i], 0.18);
        if (Math.abs(c.weight - 800) < 1 && targets[i] === 800) c.weight = 800;
        c.el.style.setProperty("--w", Math.round(c.weight));
    });
}

function updateTilt() {
    const box = coreVisual.getBoundingClientRect();
    let targetX = 0;
    let targetY = 0;
    if (presence > 0.1) {
        targetY = ((pointer.x - (box.left + box.width / 2)) / window.innerWidth) * 18;
        targetX = -((pointer.y - (box.top + box.height / 2)) / window.innerHeight) * 14;
    }
    tilt.rx = lerp(tilt.rx, targetX, 0.08);
    tilt.ry = lerp(tilt.ry, targetY, 0.08);
    coreVisual.style.setProperty("--rx", tilt.rx.toFixed(2) + "deg");
    coreVisual.style.setProperty("--ry", tilt.ry.toFixed(2) + "deg");
}


/* =========================================================
   4. LE ZOOM
   La forme cliquée grandit jusqu'à remplir l'écran pendant
   que la scène plonge vers elle. On revient par la croix,
   la touche Échap ou le bouton retour du navigateur.
   ========================================================= */

const panels = Object.fromEntries([...document.querySelectorAll(".panel")].map((p) => [p.id, p]));
const zoomLinks = document.querySelectorAll(".zoom-nav a");
let zoomOpen = false;
let currentId = null;
let sceneAnim = null;

const EASE_OPEN = "cubic-bezier(.7, 0, .2, 1)";
const EASE_CLOSE = "cubic-bezier(.6, 0, .3, 1)";

/* La forme d'une figure, en coordonnées de l'écran */
function shapePolygon(sat) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pts = SHAPES[sat.shape].map(([px, py]) =>
        `${((sat.x + px * sat.w) / vw * 100).toFixed(2)}% ${((sat.y + py * sat.h) / vh * 100).toFixed(2)}%`);
    return `polygon(${pts.join(", ")})`;
}

function shapeColor(sat) {
    if (sat.el.classList.contains("sat-contact")) return "#ff8800";
    if (sat.el.classList.contains("sat-melodrop")) return "#17121f";
    return "#141414";
}

function showPanel(id) {
    Object.values(panels).forEach((p) => p.classList.toggle("is-active", p.id === id));
    const panel = panels[id];
    [...panel.children].forEach((child, i) => child.style.setProperty("--i", i));
    zoom.setAttribute("aria-label", panel.dataset.title);
    zoomLinks.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + id)));
    zoomScroll.scrollTop = 0;
    currentId = id;
    if (id === "melodrop") panel.querySelectorAll("[data-count]").forEach(countUp);
}

function openPanel(id, animate = true) {
    if (!panels[id]) return;
    if (zoomOpen) {
        switchPanel(id);
        return;
    }

    zoomOpen = true;
    showPanel(id);
    zoom.hidden = false;
    scene.inert = true;

    const sat = satById[id];
    if (animate && !reduceMotion && sat) {
        zoom.animate(
            [{ clipPath: shapePolygon(sat), backgroundColor: shapeColor(sat) },
                { clipPath: FULL_SCREEN, backgroundColor: "#060606" }],
            { duration: 800, easing: EASE_OPEN }
        );
        scene.style.transformOrigin = `${sat.x + sat.w / 2}px ${sat.y + sat.h / 2}px`;
        if (sceneAnim) sceneAnim.cancel();
        sceneAnim = scene.animate(
            [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(2.6)", opacity: 0 }],
            { duration: 800, easing: EASE_OPEN, fill: "forwards" }
        );
    } else {
        scene.style.opacity = "0";
    }

    closeButton.focus({ preventScroll: true });
}

function switchPanel(id) {
    if (id === currentId) return;
    if (reduceMotion) {
        showPanel(id);
        return;
    }
    zoomScroll.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in" }).onfinish = () => {
        showPanel(id);
        zoomScroll.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    };
}

function closePanel(animate = true) {
    if (!zoomOpen) return;
    zoomOpen = false;

    const sat = satById[currentId];
    let fadeOut = null;
    const finish = () => {
        zoom.hidden = true;
        if (fadeOut) fadeOut.cancel();
        Object.values(panels).forEach((p) => p.classList.remove("is-active"));
        scene.inert = false;
        scene.style.opacity = "";
        if (sceneAnim) {
            sceneAnim.cancel();
            sceneAnim = null;
        }
        if (sat) sat.el.focus({ preventScroll: true });
    };

    if (animate && !reduceMotion && sat) {
        fadeOut = zoomScroll.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
        const shrink = zoom.animate(
            [{ clipPath: FULL_SCREEN, backgroundColor: "#060606" },
                { clipPath: shapePolygon(sat), backgroundColor: shapeColor(sat) }],
            { duration: 650, easing: EASE_CLOSE }
        );
        scene.style.transformOrigin = `${sat.x + sat.w / 2}px ${sat.y + sat.h / 2}px`;
        if (sceneAnim) sceneAnim.cancel();
        sceneAnim = scene.animate(
            [{ transform: "scale(2.6)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }],
            { duration: 650, easing: EASE_CLOSE, fill: "forwards" }
        );
        shrink.onfinish = finish;
    } else {
        finish();
    }
}

/* Les liens #ancre ouvrent les panneaux, et le bouton retour du navigateur les ferme */
function idFromHash() {
    const id = decodeURIComponent(window.location.hash.slice(1));
    return panels[id] ? id : null;
}

document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    if (!panels[id]) return;
    event.preventDefault();

    if (zoomOpen) {
        history.replaceState(history.state, "", "#" + id);
        switchPanel(id);
    } else {
        history.pushState({ zoom: true }, "", "#" + id);
        openPanel(id);
    }
});

window.addEventListener("popstate", () => {
    const id = idFromHash();
    if (id) openPanel(id);
    else closePanel();
});

function requestClose() {
    if (history.state && history.state.zoom) {
        history.back();
    } else {
        history.replaceState(null, "", window.location.pathname + window.location.search);
        closePanel();
    }
}

closeButton.addEventListener("click", requestClose);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && zoomOpen) requestClose();
});


/* =========================================================
   5. DANS LES PANNEAUX
   ========================================================= */

/* Les téléphones de meloDrop suivent la souris */
const featureVisual = document.getElementById("feature-visual");
const phones = [...featureVisual.querySelectorAll(".phone")];
const phoneShift = { x: 0, y: 0 };

function updatePhones() {
    const box = featureVisual.getBoundingClientRect();
    const inside = pointer.x > box.left && pointer.x < box.right && pointer.y > box.top && pointer.y < box.bottom;
    phoneShift.x = lerp(phoneShift.x, inside ? (pointer.x - box.left) / box.width - 0.5 : 0, 0.08);
    phoneShift.y = lerp(phoneShift.y, inside ? (pointer.y - box.top) / box.height - 0.5 : 0, 0.08);

    phones.forEach((phone) => {
        const depth = parseFloat(phone.dataset.depth || "1");
        phone.style.setProperty("--tx", (phoneShift.x * 36 * depth).toFixed(1) + "px");
        phone.style.setProperty("--ty", (phoneShift.y * 28 * depth).toFixed(1) + "px");
    });
}

/* Les chiffres « 15 versions en 17 jours » défilent */
function countUp(el) {
    const target = parseInt(el.dataset.count, 10);
    if (reduceMotion) return;
    const begin = performance.now() + 400;

    function step(now) {
        const t = clamp((now - begin) / 1400, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
    }

    el.textContent = "0";
    requestAnimationFrame(step);
}

/* Reflet orange qui suit la souris sur les cartes */
document.querySelectorAll(".glow").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--mx", (event.clientX - box.left) + "px");
        card.style.setProperty("--my", (event.clientY - box.top) + "px");
    });
});

/* Formulaire : GitHub Pages n'a pas de serveur, on ouvre la messagerie du visiteur */
const form = document.getElementById("contact-form");
const errorBox = document.getElementById("form-error");

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const fields = [...form.querySelectorAll("input, textarea")];
    const invalid = fields.filter((field) => !field.checkValidity());
    fields.forEach((field) => field.setAttribute("aria-invalid", String(invalid.includes(field))));

    if (invalid.length > 0) {
        errorBox.textContent = invalid[0].type === "email" && invalid[0].value
            ? "Cette adresse e-mail ne semble pas valide."
            : "Remplissez les trois champs pour envoyer le message.";
        errorBox.hidden = false;
        invalid[0].focus();
        return;
    }

    errorBox.hidden = true;
    const name = form.elements.namedItem("name").value.trim();
    const email = form.elements.namedItem("email").value.trim();
    const message = form.elements.namedItem("message").value.trim();
    const subject = `Contact depuis le portfolio · ${name}`;
    const body = `${message}\n\n${name}\n${email}`;

    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});


/* =========================================================
   BOUCLE D'ANIMATION ET ÉVÉNEMENTS
   ========================================================= */

let running = false;
let last = 0;

function loop(time) {
    if (!running) return;
    const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
    last = time;

    presence = lerp(presence, pointer.active ? 1 : 0, 0.06);
    updateRipples();
    placeSats(dt);
    drawBackground(time);

    if (finePointer && !zoomOpen) {
        updateTitle();
        updateTilt();
    }
    if (finePointer && zoomOpen && currentId === "melodrop") updatePhones();

    requestAnimationFrame(loop);
}

function start() {
    if (running || reduceMotion) return;
    running = true;
    last = 0;
    requestAnimationFrame(loop);
}

window.addEventListener("pointermove", (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
}, { passive: true });

document.addEventListener("mouseout", (event) => {
    if (!event.relatedTarget) pointer.active = false;
});

window.addEventListener("pointerdown", (event) => {
    if (zoomOpen) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    ripples.push({ x: event.clientX, y: event.clientY, radius: 0, strength: 1 });
    if (ripples.length > 4) ripples.shift();
}, { passive: true });

window.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") pointer.active = false;
});

window.addEventListener("resize", () => {
    resizeCanvas();
    layout();
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else start();
});

/* Démarrage */
if (!finePointer) document.getElementById("hint").textContent = "Touchez une forme pour l'ouvrir";
document.getElementById("year").textContent = new Date().getFullYear();

resizeCanvas();
layout();
document.fonts.ready.then(measureCore);
sats.forEach((sat) => sat.el.classList.add("is-placed"));
if (!reduceMotion) splitTitle();
start();

/* Arrivée directe sur un lien comme …/#contact */
const firstId = idFromHash();
if (firstId) openPanel(firstId, false);
