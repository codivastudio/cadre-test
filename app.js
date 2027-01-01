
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

const form = $("order-form"), fileInput = $("customer-file"), submitBtn = $("submit-btn"), waLink = $("wa-link");
const value = (id) => $(id).value.trim();
const say = (text) => ($("status-msg").textContent = text);

let product = null, draft = null, busy = false, sent = false, previewUrl = "";

// Mockup proportions follow the chosen size.
function shape() {
  const [w, h] = value("size-select").match(/\d+/g);
  $("art").style.aspectRatio = `${w} / ${h}`;
}
$("size-select").addEventListener("change", shape);

$("wilaya").replaceChildren(new Option("اختاروا الولاية", ""), ...WILAYAS.map((w) => new Option(w, w)));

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
    title: product.title, price: product.price, image: publicImage(product.imageUrl) || product.imageUrl, size: value("size-select"), qty: quantity(), subtotal: money(subtotal()), fee: money(fee()), total: money(subtotal() + fee()),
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
      ...(publicImage(order.image) ? [`صورة المنتج: ${publicImage(order.image)}`] : []), `صورة الزبون: ${draft.url}`,
      ...(publicImage(location.href) ? [`رابط اللوحة: ${publicImage(location.href)}`] : [])
    ].join("\n");

    sent = true;
    waLink.href = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    waLink.classList.remove("hidden");
    say("تم حفظ الطلب. اضغطوا «إرسال» في واتساب، ثم أرسلوا باقي الصور في المحادثة نفسها.");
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

// Product page: the painting comes from the address, so refresh and direct links work.
product = PRODUCTS.find((p) => p.id === new URLSearchParams(location.search).get("id")) ?? null;
$("missing").classList.toggle("hidden", !!product);
$("page").classList.toggle("hidden", !product);
if (product) {
  document.title = `${product.title} | ATHAR`;
  for (const [id, text] of [["p-title", product.title], ["p-desc", product.description], ["p-price", product.price], ["selected-title", `${product.title}، ${product.price}`]]) $(id).textContent = text;
  const show = (src) => { fallback($("p-image"), product.id); $("p-image").src = src; $("p-image").alt = product.title; };
  const images = product.images ?? [product.imageUrl];
  show(images[0]);
  if (images.length > 1) images.forEach((src) => {
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.innerHTML = `<img src="${src}" alt="">`;
    thumb.addEventListener("click", () => show(src));
    $("thumbs").append(thumb);
  });
  $("features").replaceChildren(...[
    ...(product.features ?? [product.frame ? "لوحة بإطار" : "لوحة بدون إطار", "تخصيص بصورتكم الشخصية"]),
    `المقاسات المتوفرة: ${product.sizes.join("، ")}`
  ].map((text) => Object.assign(document.createElement("li"), { textContent: text })));
  if (product.textLabel) $("text-label").textContent = product.textLabel;
  if (product.textPlaceholder) $("custom-text").placeholder = product.textPlaceholder;
  fallback($("preview-product"), product.id);
  $("preview-product").src = product.imageUrl;
  $("art").classList.toggle("frameless", !product.frame);
  $("art").style.borderColor = product.frame;
  $("size-select").replaceChildren(...product.sizes.map((s) => new Option(s, s)));
  shape();
  updateTotal();
}
$("zoom-open").addEventListener("click", () => { $("zoom-image").src = $("p-image").src; $("zoom").showModal(); });
$("zoom-close").addEventListener("click", () => $("zoom").close());
function openOrder() {
  $("order").classList.remove("hidden");
  $("order").scrollIntoView();
}
$("start").addEventListener("click", openOrder);
// "Order now" buttons elsewhere link to #order and open the form directly.
addEventListener("hashchange", () => { if (product && location.hash === "#order") openOrder(); });
document.querySelectorAll("[data-order]").forEach((a) => {
  if (!product) return;
  a.href = "#order";
  a.addEventListener("click", (e) => { e.preventDefault(); openOrder(); });
});
if (product && location.hash === "#order") openOrder();
reveal();
