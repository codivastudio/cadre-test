// Used by the store page and the product pages.
const $ = (id) => document.getElementById(id);
const fallback = (img, id) => { img.onerror = () => { img.onerror = null; img.src = PRODUCTS.find((p) => p.id === id)?.fallback ?? ""; }; };
const productUrl = (p) => `product.html?id=${encodeURIComponent(p.id)}`;

// Social links: empty ones stay visibly inactive until added in config.js
const ICONS = {
  whatsapp: '<path d="M4 20l1.300-4A8.500 8.500 0 1 1 8 18.700Z"/><path d="M9 8c0 4 3 7 7 7l1-2-2.500-1-1 1c-1.500-.600-2.500-1.600-3-3l1-1L10.500 7Z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  facebook: '<path d="M14 21V9c0-3 1-4 4-4M10 13h7"/>',
  tiktok: '<path d="M13 3v12.500a4 4 0 1 1-4-4M13 3c.500 3 2.500 5 6 5"/>'
};
const links = { whatsapp: `https://wa.me/${WHATSAPP_PHONE}`, ...SOCIAL };
document.querySelectorAll(".social").forEach((box) => {
  box.innerHTML = Object.entries(ICONS).map(([name, path]) => {
    const href = /^https:\/\//.test(links[name]) ? `href="${links[name]}" target="_blank" rel="noopener noreferrer"` : 'aria-disabled="true"';
    return `<a ${href} aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg></a>`;
  }).join("");
});

// Homepage social section: one named card per network.
const SOCIAL_NAMES = { whatsapp: "واتساب", instagram: "إنستغرام", facebook: "فيسبوك", tiktok: "تيك توك" };
document.querySelectorAll(".social-cards").forEach((box) => {
  box.innerHTML = Object.entries(SOCIAL_NAMES).map(([name, label]) => {
    const live = /^https:\/\//.test(links[name]);
    const href = live ? `href="${links[name]}" target="_blank" rel="noopener noreferrer"` : 'aria-disabled="true"';
    return `<a ${href}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg><strong>${label}</strong><span>${live ? "راسلونا أو تابعونا" : "قريبًا"}</span></a>`;
  }).join("");
});
$("year").textContent = new Date().getFullYear();

// Fade and slide sections in as they scroll into view.
function reveal() {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add("in"); seen.unobserve(entry.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".heading, .product-card, .steps li, .social-cards a, .box, .foot > *").forEach((el) => {
    el.style.setProperty("--delay", `${[...el.parentElement.children].indexOf(el) % 4 * 90}ms`);
    el.classList.add("reveal");
    seen.observe(el);
  });
}
