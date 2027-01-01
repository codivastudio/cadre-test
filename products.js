// Your catalogue. To add a product, copy the block between { } and change the values.
// The first product (or the one with featured: true) is shown large on the homepage;
// any others appear in a grid under it.
const PRODUCTS = [
  {
    id: "memories-01",                 // unique, used in the page address
    featured: true,
    title: "لوحة الذكريات الموسيقية",
    description: "كولاج صور على شكل قلب مع أغنيتكم. ارفعوا الصورة الرئيسية وأرسلوا الباقي عبر واتساب.",
    price: "3500 دج",
    frame: "#ffffff",                  // frame colour, or "" for no frame
    sizes: ["21x30 cm"],
    imageUrl: "producr%201.jfif",      // the file "producr 1.jfif"
    fallback: "producr-1.jpg",         // identical copy, used only if the first fails to load
    features: ["كولاج صور على شكل قلب", "شريط أغنيتكم المفضلة", "إطار أبيض أنيق", "كتابة حسب اختياركم"],
    textLabel: "العبارة واسم الأغنية (اختياري)",
    textPlaceholder: "مثال: Happy Birthday - Spring Day"
  }
];
