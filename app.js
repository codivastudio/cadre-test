
// Publishable key: public by design. Protection comes from Supabase RLS policies.
const SUPABASE_URL = "https://aaohfffjgshupvggozdr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ecZaHlp1MiTil5vDuLhq_Q_JzpG-FcS";
let client;
async function getSupabase() {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  return (client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
}
// Only real web addresses are useful to the shop owner.
const publicImage = (src) => {
  const url = new URL(src, location.href);
  return url.protocol === "https:" && !["localhost", "127.0.0.1"].includes(url.hostname) ? url.href : "";
};

const WILAYAS = "Adrar,Chlef,Laghouat,Oum El Bouaghi,Batna,Béjaïa,Biskra,Béchar,Blida,Bouira,Tamanrasset,Tébessa,Tlemcen,Tiaret,Tizi Ouzou,Alger,Djelfa,Jijel,Sétif,Saïda,Skikda,Sidi Bel Abbès,Annaba,Guelma,Constantine,Médéa,Mostaganem,M'Sila,Mascara,Ouargla,Oran,El Bayadh,Illizi,Bordj Bou Arréridj,Boumerdès,El Tarf,Tindouf,Tissemsilt,El Oued,Khenchela,Souk Ahras,Tipaza,Mila,Aïn Defla,Naâma,Aïn Témouchent,Ghardaïa,Relizane,Timimoun,Bordj Badji Mokhtar,Ouled Djellal,Béni Abbès,In Salah,In Guezzam,Touggourt,Djanet,El M'Ghair,El Meniaa"
  .split(",").map((name, i) => `${String(i + 1).padStart(2, "0")} - ${name}`);

const $ = (id) => document.getElementById(id);
const form = $("order-form"), fileInput = $("customer-file"), submitBtn = $("submit-btn"), waLink = $("wa-link");
const value = (id) => $(id).value.trim();
const say = (text) => ($("status-msg").textContent = text);

let product = null, draft = null, busy = false, sent = false, previewUrl = "";

$("products-grid").innerHTML = PRODUCTS.map((p) => `
  <article class="product-card">
    <div class="shot"><img src="${p.imageUrl}" data-id="${p.id}" alt="${p.title}" loading="lazy"></div>
    <h3>${p.title}</h3><p>${p.description}</p><p class="price">${p.price}</p>
    <button type="button" data-id="${p.id}">اطلبوا الآن</button>
  </article>`).join("");

// If a real product photo cannot load, show the illustrated mockup instead.
const fallback = (img, id) => { img.onerror = () => { img.onerror = null; img.src = PRODUCTS.find((p) => p.id === id).fallback || `mockups/${id}.svg`; }; };
$("products-grid").querySelectorAll("img").forEach((img) => { fallback(img, img.dataset.id); img.src = img.getAttribute("src"); });

// Mockup proportions follow the chosen size.
function shape() {
  const [w, h] = value("size-select").match(/\d+/g);
  $("art").style.aspectRatio = `${w} / ${h}`;
}
$("size-select").addEventListener("change", shape);

$("products-grid").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-id]");
  if (!button || busy) return;
  product = PRODUCTS.find((p) => p.id === button.dataset.id);
  $("selected-title").textContent = `${product.title}، ${product.price}`;
  fallback($("preview-product"), product.id);
  $("preview-product").src = product.imageUrl;
  $("art").classList.toggle("frameless", !product.frame);
  $("art").style.borderColor = product.frame;
  $("size-select").replaceChildren(...product.sizes.map((s) => new Option(s, s)));
  shape();
  reset();
  updateTotal();
  $("customizer").showModal();
  $("customizer").scrollTop = 0;
});

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function fillWilayas(query = "") {
  const current = $("wilaya").value;
  const matches = WILAYAS.filter((w) => plain(w).includes(plain(query.trim())));
  $("wilaya").replaceChildren(new Option(matches.length ? `اختاروا الولاية (${matches.length})` : "لا توجد نتيجة", ""), ...matches.map((w) => new Option(w, w)));
  if (matches.includes(current)) $("wilaya").value = current;
  else if (query && matches.length === 1) $("wilaya").value = matches[0];
}
fillWilayas();
$("wilaya-search").addEventListener("input", (e) => fillWilayas(e.target.value));

const quantity = () => Number($("quantity").value) || 0;
const money = (n) => `${n} دج`;
const subtotal = () => Number(product.price.replace(/\D/g, "")) * quantity();
const fee = () => DELIVERY[parseInt($("wilaya").value, 10)];
function updateTotal() {
  if (!product) return;
  const delivery = fee();
  $("subtotal").textContent = money(subtotal());
  $("fee").textContent = delivery ? money(delivery) : "اختاروا الولاية";
  $("total").textContent = delivery ? money(subtotal() + delivery) : "—";
}

function reset() {
  draft = null; sent = false;
  submitBtn.disabled = false;
  waLink.classList.add("hidden");
  say("");
}
form.addEventListener("input", (e) => {
  if (sent) reset();
  showError(e.target, "");
  updateTotal();
  $("preview-text").textContent = value("custom-text");
});

function showPhoto() {
  reset();
  URL.revokeObjectURL(previewUrl);
  let file = fileInput.files[0];
  const bad = file && (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024);
  if (bad) { fileInput.value = ""; file = null; }
  showError(fileInput, bad ? "اختاروا صورة JPG أو PNG أو WEBP أقل من 10 ميغا" : "");
  previewUrl = file ? URL.createObjectURL(file) : "";
  for (const id of ["preview-customer", "preview-original"]) {
    if (file) $(id).src = previewUrl; else $(id).removeAttribute("src");
    $(id).classList.toggle("hidden", !file);
  }
  $("empty").classList.toggle("hidden", !!file);
  $("drop").classList.toggle("hidden", !!file);
  $("file-actions").classList.toggle("hidden", !file);
  $("file-name").textContent = file?.name ?? "";
}
fileInput.addEventListener("change", showPhoto);
$("replace").addEventListener("click", () => fileInput.click());
$("remove").addEventListener("click", () => { fileInput.value = ""; showPhoto(); });
for (const type of ["dragover", "drop"]) $("drop").addEventListener(type, (e) => {
  e.preventDefault();
  if (type === "drop" && !busy && e.dataTransfer.files.length) { fileInput.files = e.dataTransfer.files; showPhoto(); }
});

// Accepts Arabic digits, spaces and +213 / 00213 prefixes.
const phone = () => value("customer-phone")
  .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
  .replace(/[\s.\-()]/g, "")
  .replace(/^(\+|00)213/, "0");

function showError(field, message) {
  field.parentElement.querySelector(".error")?.remove();
  field.toggleAttribute("aria-invalid", !!message);
  if (!message) return;
  field.setAttribute("aria-invalid", "true");
  const note = document.createElement("span");
  note.className = "error";
  note.textContent = message;
  field.after(note);
}

function validate() {
  let first = null;
  for (const field of form.querySelectorAll("input, select, textarea")) {
    const text = field.value.trim(), file = field.files?.[0];
    let message = "";
    if (field.required && !text) message = "هذا الحقل مطلوب";
    else if (field.id === "customer-phone" && !/^0[5-7]\d{8}$/.test(phone())) message = "أدخلوا رقم هاتف محمول صحيحًا (05 أو 06 أو 07)";
    else if (field.id === "quantity" && !(Number.isInteger(quantity()) && quantity() >= 1 && quantity() <= 20)) message = "الكمية من 1 إلى 20";
    else if (file && (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024)) message = "اختاروا صورة JPG أو PNG أو WEBP أقل من 10 ميغا";
    else if (field.minLength > 0 && text.length < field.minLength) message = "المعلومة قصيرة جدًا";
    showError(field, message);
    if (message) first ??= field;
  }
  first?.focus();
  return !first;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!product || busy || sent || !validate()) return;
  busy = true; submitBtn.disabled = true; submitBtn.classList.add("loading");
  say("جاري رفع الصورة وتسجيل الطلب...");

  // Read everything now so later edits cannot change this order.
  const file = fileInput.files[0];
  const order = {
    title: product.title, price: product.price, image: product.imageUrl, size: value("size-select"), qty: quantity(), subtotal: money(subtotal()), fee: money(fee()), total: money(subtotal() + fee()),
    text: value("custom-text"), name: value("customer-name"), phone: phone(),
    wilaya: value("wilaya"), address: value("customer-address"), notes: value("customer-notes")
  };
  const fields = form.querySelectorAll("input, select, textarea, #replace, #remove");
  fields.forEach((f) => (f.disabled = true));

  try {
    draft ??= { id: crypto.randomUUID(), url: "" };
    if (!draft.url) {
      const path = `orders/${draft.id}/customer.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
      const bucket = (await getSupabase()).storage.from("customer-uploads");
      const { error } = await bucket.upload(path, file, { cacheControl: "3600", upsert: false });
      if (error && !/exists/i.test(error.message)) throw error;
      draft.url = bucket.getPublicUrl(path).data.publicUrl;
    }

    // Same columns as before: wilaya, quantity and total go inside address and notes.
    const { error } = await (await getSupabase()).from("orders").insert({
      id: draft.id, product_title: order.title, product_image_url: order.image,
      customer_image_url: draft.url, custom_text: order.text || null, size_option: order.size,
      customer_name: order.name, customer_phone: order.phone,
      address: `${order.wilaya} | ${order.address}`,
      notes: [`الكمية: ${order.qty}`, `التوصيل (مؤقت): ${order.fee}`, `المجموع: ${order.total}`, order.notes].filter(Boolean).join(" | "),
      status: "new"
    });
    if (error && error.code !== "23505") throw error; // 23505: already saved on an earlier try

    const message = [
      "*طلب لوحة مخصصة جديد*", `رقم الطلب: ${draft.id}`, "",
      `اللوحة: ${order.title}`, `سعر اللوحة: ${order.price}`, `المقاس: ${order.size}`, `الكتابة: ${order.text || "بدون"}`,
      `الكمية: ${order.qty}`, `ثمن المنتج: ${order.subtotal}`, `التوصيل (سعر مؤقت): ${order.fee}`, `المجموع: ${order.total}`, "",
      `الاسم: ${order.name}`, `الهاتف: ${order.phone}`, `الولاية: ${order.wilaya}`,
      `العنوان: ${order.address}`, `ملاحظات: ${order.notes || "لا يوجد"}`, "",
      ...(publicImage(order.image) ? [`صورة المنتج: ${publicImage(order.image)}`] : []), `صورة الزبون: ${draft.url}`
    ].join("\n");

    sent = true;
    waLink.href = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    waLink.classList.remove("hidden");
    say("تم حفظ الطلب. اضغطوا «إرسال» في واتساب لإتمامه.");
    // Same-tab navigation is not blocked as a pop-up after an upload.
    location.assign(waLink.href);
  } catch (err) {
    console.error("Order failed:", err?.code || err?.name);
    say("تعذر تسجيل الطلب. تحققوا من الاتصال ثم أعيدوا المحاولة.");
  } finally {
    busy = false;
    submitBtn.classList.remove("loading");
    fields.forEach((f) => (f.disabled = false));
    submitBtn.disabled = sent;
  }
});

$("close").addEventListener("click", () => { if (!busy) $("customizer").close(); });
$("customizer").addEventListener("cancel", (e) => { if (busy) e.preventDefault(); });

// Entrance animations
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add("in"); seen.unobserve(entry.target); }
  }), { threshold: 0.1 });
  document.querySelectorAll(".product-card, main h2, #how li").forEach((el) => { el.classList.add("reveal"); seen.observe(el); });
}

// Categories, search, price filter and sorting
const CATEGORIES = { all: "كل اللوحات", personalized: "لوحات مخصصة", couple: "للأزواج", family: "للعائلة", portrait: "بورتريه", gifts: "هدايا مميزة", best: "الأكثر مبيعًا", new: "وصل حديثًا" };
let category = "all";
const price = (p) => Number(p.price.replace(/\D/g, ""));
const inCategory = (p, key) => key === "all" || p.tags.includes(key);

$("cats").innerHTML = Object.entries(CATEGORIES).map(([key, label]) => {
  const first = PRODUCTS.find((p) => inCategory(p, key));
  return first ? `<button type="button" data-cat="${key}"><img src="${first.fallback || `mockups/${first.id}.svg`}" alt="">${label}</button>` : "";
}).join("");

function applyFilters() {
  const query = $("q").value.trim().toLowerCase();
  const min = Number($("min").value) || 0, max = Number($("max").value) || Infinity;
  const sort = $("sort").value;
  const order = { low: (a, b) => price(a) - price(b), high: (a, b) => price(b) - price(a), new: (a, b) => b.added - a.added }[sort];
  const list = order ? [...PRODUCTS].sort(order) : PRODUCTS;
  let shown = 0;
  for (const p of list) {
    const card = $("products-grid").querySelector(`button[data-id="${p.id}"]`).closest("article");
    const match = inCategory(p, category) && p.title.toLowerCase().includes(query) && price(p) >= min && price(p) <= max;
    card.classList.toggle("hidden", !match);
    $("products-grid").append(card);
    if (match) shown++;
  }
  $("none").classList.toggle("hidden", shown > 0);
  $("cats").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === category));
}
$("filters").addEventListener("input", applyFilters);
$("filters").addEventListener("submit", (e) => e.preventDefault());
$("filters").addEventListener("reset", () => { category = "all"; setTimeout(applyFilters); });
$("cats").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (button) { category = button.dataset.cat; applyFilters(); }
});
applyFilters();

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
