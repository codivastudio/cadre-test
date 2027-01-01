const featured = PRODUCTS.find((p) => p.featured) ?? PRODUCTS[0];
const others = PRODUCTS.filter((p) => p !== featured);

function setImage(img, p) {
  fallback(img, p.id);
  if (img.getAttribute("src") !== p.imageUrl) img.src = p.imageUrl;
  img.alt = p.title;
}

if (featured) {
  setImage($("hero-image"), featured);
  $("hero-title").textContent = featured.title;
  $("hero-meta").textContent = `${featured.price} · ${featured.sizes[0]}`;
  document.querySelectorAll("[data-order]").forEach((a) => (a.href = `${productUrl(featured)}#order`));

  $("featured").innerHTML = `
    <article class="feature product-card">
      <a class="shot" href="${productUrl(featured)}"><img width="736" height="920" loading="lazy" alt=""></a>
      <div class="info">
        <h3><a href="${productUrl(featured)}">${featured.title}</a></h3>
        <p class="price">${featured.price}</p>
        <p>${featured.description}</p>
        <ul class="checks">${(featured.features ?? []).map((f) => `<li>${f}</li>`).join("")}</ul>
        <div class="actions"><a class="btn" href="${productUrl(featured)}#order">اطلبوا الآن</a><a class="btn ghost" href="${productUrl(featured)}">عرض التفاصيل</a></div>
      </div>
    </article>`;
  setImage($("featured").querySelector("img"), featured);
}

$("products-grid").innerHTML = others.map((p) => `
  <article class="product-card" data-id="${p.id}">
    <a class="shot" href="${productUrl(p)}"><img loading="lazy" alt=""></a>
    <h3><a href="${productUrl(p)}">${p.title}</a></h3><p>${p.description}</p><p class="price">${p.price}</p>
    <a class="btn" href="${productUrl(p)}">عرض التفاصيل</a>
  </article>`).join("");
$("products-grid").querySelectorAll("article").forEach((card) => setImage(card.querySelector("img"), PRODUCTS.find((p) => p.id === card.dataset.id)));

reveal();
