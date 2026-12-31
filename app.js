import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PRODUCTS } from "./products.js";

const SUPABASE_URL = "https://aaohfffjgshupvggozdr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ecZaHlp1MiTil5vDuLhq_Q_JzpG-FcS";
const WHATSAPP_PHONE = "213549169694";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const gridEl = document.getElementById("products-grid");
const customizerEl = document.getElementById("customizer");
const titleEl = document.getElementById("selected-title");
const previewProductEl = document.getElementById("preview-product");
const previewCustomerEl = document.getElementById("preview-customer");
const previewTextEl = document.getElementById("preview-text");
const sizeSelectEl = document.getElementById("size-select");
const fileInputEl = document.getElementById("customer-file");
const textInputEl = document.getElementById("custom-text");
const formEl = document.getElementById("order-form");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("status-msg");

let selectedProduct = null;

function renderProducts() {
  gridEl.innerHTML = PRODUCTS.map((p) => `
    <div class="product-card">
      <img src="${p.imageUrl}" alt="${p.title}" />
      <h3>${p.title}</h3>
      <p>${p.price}</p>
      <button type="button" data-id="${p.id}">تخصيص اللوحة</button>
    </div>
  `).join("");

  gridEl.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => selectProduct(btn.dataset.id));
  });
}

function selectProduct(id) {
  selectedProduct = PRODUCTS.find((p) => p.id === id);
  if (!selectedProduct) return;

  titleEl.textContent = `${selectedProduct.title} — ${selectedProduct.price}`;
  previewProductEl.src = selectedProduct.imageUrl;
  sizeSelectEl.innerHTML = selectedProduct.sizes.map((s) => `<option value="${s}">${s}</option>`).join("");

  customizerEl.classList.remove("hidden");
  customizerEl.scrollIntoView({ behavior: "smooth" });
}

fileInputEl.addEventListener("change", () => {
  const file = fileInputEl.files?.[0];
  if (!file) {
    previewCustomerEl.classList.add("hidden");
    return;
  }
  previewCustomerEl.src = URL.createObjectURL(file);
  previewCustomerEl.classList.remove("hidden");
});

textInputEl.addEventListener("input", () => {
  previewTextEl.textContent = textInputEl.value.trim();
});

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!selectedProduct) return;

  const file = fileInputEl.files?.[0];
  if (!file) return;

  submitBtn.disabled = true;
  statusEl.textContent = "جاري رفع الصورة وتسجيل الطلب...";

  try {
    const orderId = crypto.randomUUID();
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const filePath = `orders/${orderId}/customer.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("customer-uploads")
      .upload(filePath, file, { cacheControl: "3600", upsert: false });
    if (uploadErr) throw uploadErr;

    const { data: urlData } = supabase.storage
      .from("customer-uploads")
      .getPublicUrl(filePath);
    const customerImageUrl = urlData.publicUrl;

    const payload = {
      id: orderId,
      product_title: selectedProduct.title,
      product_image_url: selectedProduct.imageUrl,
      customer_image_url: customerImageUrl,
      custom_text: textInputEl.value.trim() || null,
      size_option: sizeSelectEl.value,
      customer_name: document.getElementById("customer-name").value.trim(),
      customer_phone: document.getElementById("customer-phone").value.trim(),
      address: document.getElementById("customer-address").value.trim(),
      notes: document.getElementById("customer-notes").value.trim() || null,
      status: "new"
    };

    const { error: insertErr } = await supabase.from("orders").insert(payload);
    if (insertErr) throw insertErr;

    const message = [
      "طلب لوحة مخصصة جديد",
      `رقم الطلب: ${orderId}`,
      `اللوحة: ${payload.product_title} (${payload.size_option})`,
      `الكتابة: ${payload.custom_text || "بدون"}`,
      `الزبون: ${payload.customer_name}`,
      `الهاتف: ${payload.customer_phone}`,
      `العنوان: ${payload.address}`,
      `ملاحظات: ${payload.notes || "لا يوجد"}`,
      `صورة المنتج: ${payload.product_image_url}`,
      `صورة الزبون: ${payload.customer_image_url}`
    ].join("\n");

    const waUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    statusEl.textContent = "تم حفظ الطلب بنجاح. جاري فتح واتساب...";
    window.open(waUrl, "_blank");
  } catch (err) {
    statusEl.textContent = `حدث خطأ: ${err.message || "تعذر إتمام الطلب"}`;
  } finally {
    submitBtn.disabled = false;
  }
});

renderProducts();