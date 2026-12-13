/* =========================================================
   LITO · Portfolio de Maxime Bernier
   Menu mobile, lien actif dans le menu, formulaire de contact.
   ========================================================= */

const EMAIL = "litobernier@gmail.com";

/* ---------- MENU MOBILE ---------- */

const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelectorAll(".nav-links a");

function closeMenu() {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Ouvrir le menu");
}

toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
});

links.forEach((link) => link.addEventListener("click", closeMenu));

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
});

/* ---------- LIEN ACTIF SELON LA SECTION VISIBLE ---------- */

const sections = [...links].map((link) => document.querySelector(link.getAttribute("href")));

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
        });
    });
}, { rootMargin: "-45% 0px -50% 0px" });

sections.forEach((section) => section && observer.observe(section));

/* ---------- FORMULAIRE DE CONTACT ----------
   GitHub Pages ne fait tourner aucun serveur : le formulaire
   prépare l'e-mail et l'ouvre dans la messagerie du visiteur. */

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

/* ---------- ANNÉE DU FOOTER ---------- */

document.getElementById("year").textContent = new Date().getFullYear();
