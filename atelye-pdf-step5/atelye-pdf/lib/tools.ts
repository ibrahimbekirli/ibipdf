import {
  Merge, Split, FileMinus, FileOutput, LayoutGrid, FileImage, Images,
  RotateCw, Hash, Stamp, Crop, PenLine, EyeOff, Columns2,
  type LucideIcon,
} from "lucide-react";

export const PRIVACY_TEXT = "100% Brauzer Daxilində - Serverə Yüklənmir";

export type CategoryId = "organize" | "convert" | "edit" | "secure" | "analyze";

export const CATEGORIES: { id: CategoryId | "all"; label: string }[] = [
  { id: "all", label: "Hamısı" },
  { id: "organize", label: "Təşkil et" },
  { id: "convert", label: "Çevir" },
  { id: "edit", label: "Redaktə et" },
  { id: "secure", label: "İmza və məxfilik" },
  { id: "analyze", label: "Müqayisə" },
];

export type Tool = {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  io: string;            // mono etiket: giriş → çıxış
  keywords: string[];    // axtarış üçün (az + en)
  icon: LucideIcon;
};

export const TOOLS: Tool[] = [
  {
    slug: "merge-pdf", name: "Merge PDF", category: "organize", io: "PDF + PDF → PDF",
    description: "Bir neçə PDF-i sürükləyib sırasını dəyiş, tək fayla birləşdir.",
    keywords: ["birləşdir", "birleshdir", "combine", "join", "birləşdirmək"], icon: Merge,
  },
  {
    slug: "split-pdf", name: "Split PDF", category: "organize", io: "PDF → ZIP",
    description: "Səhifə aralıqlarını yaz (məs. 1-3, 5, 8-10), hər hissə ayrı PDF olub ZIP kimi endirilsin.",
    keywords: ["böl", "bol", "ayır", "separate", "zip"], icon: Split,
  },
  {
    slug: "remove-pages", name: "Remove Pages", category: "organize", io: "PDF → PDF",
    description: "Səhifələrin önizləməsinə bax, lazımsızlara klik et və sil.",
    keywords: ["sil", "delete", "səhifə sil", "çıxar"], icon: FileMinus,
  },
  {
    slug: "extract-pages", name: "Extract Pages", category: "organize", io: "PDF → PDF",
    description: "Yalnız seçdiyin səhifələri yeni PDF faylına çıxar.",
    keywords: ["çıxar", "cixar", "seç", "select", "yeni pdf"], icon: FileOutput,
  },
  {
    slug: "organize-pdf", name: "Organize PDF", category: "organize", io: "PDF → PDF",
    description: "Səhifələrin yerini drag-and-drop ilə dəyiş, sonra yenidən yadda saxla.",
    keywords: ["sırala", "sirala", "reorder", "drag", "yer dəyiş"], icon: LayoutGrid,
  },
  {
    slug: "image-to-pdf", name: "JPG/PNG to PDF", category: "convert", io: "JPG, PNG → PDF",
    description: "Şəkilləri səhifə ölçüsünə və kənar boşluğuna uyğunlaşdırıb PDF et.",
    keywords: ["şəkil", "shekil", "jpg", "png", "image", "foto"], icon: FileImage,
  },
  {
    slug: "pdf-to-image", name: "PDF to JPG/PNG", category: "convert", io: "PDF → JPG, PNG, ZIP",
    description: "Hər PDF səhifəsini şəklə çevir, hamısını ZIP kimi endir.",
    keywords: ["şəkilə çevir", "export", "jpg", "png", "image", "zip"], icon: Images,
  },
  {
    slug: "rotate-pdf", name: "Rotate PDF", category: "edit", io: "PDF → PDF",
    description: "Bütün səhifələri və ya seçdiklərini 90°, 180° və ya 270° döndər.",
    keywords: ["döndər", "dondur", "çevir", "turn", "90"], icon: RotateCw,
  },
  {
    slug: "add-page-numbers", name: "Add Page Numbers", category: "edit", io: "PDF → PDF",
    description: "Səhifələrə mövqe, format və başlanğıc nömrəsi seçərək avtomatik nömrə qoy.",
    keywords: ["nömrə", "nomre", "numbering", "səhifə nömrəsi", "footer"], icon: Hash,
  },
  {
    slug: "add-watermark", name: "Add Watermark", category: "edit", io: "PDF + mətn/şəkil → PDF",
    description: "Səhifələrə şəffaflığı tənzimlənən yazı və ya şəkil su nişanı vur.",
    keywords: ["su nişanı", "su nisani", "stamp", "logo", "şəffaf", "watermark"], icon: Stamp,
  },
  {
    slug: "crop-pdf", name: "Crop PDF", category: "edit", io: "PDF → PDF",
    description: "Səhifənin kənarlarını kəs, bütün səhifələrə və ya birinə tətbiq et.",
    keywords: ["kəs", "kes", "trim", "margin", "kənar"], icon: Crop,
  },
  {
    slug: "sign-pdf", name: "Sign PDF", category: "secure", io: "PDF + imza → PDF",
    description: "İmzanı ekranda çək, istədiyin səhifəyə yerləşdir və ölçüsünü ayarla.",
    keywords: ["imza", "signature", "yaz", "əl ilə", "draw"], icon: PenLine,
  },
  {
    slug: "redact-pdf", name: "Redact PDF", category: "secure", io: "PDF → şəkil əsaslı PDF",
    description: "Gizli yerləri qara düzbucaqla ört. Səhifələr şəklə çevrilir, altındakı mətn tamam silinir.",
    keywords: ["gizlət", "gizlet", "qara", "məxfi", "mexfi", "censor", "blackout"], icon: EyeOff,
  },
  {
    slug: "compare-pdf", name: "Compare PDF", category: "analyze", io: "PDF vs PDF",
    description: "İki PDF-i yan-yana aç, fərqlər səhifə-səhifə vurğulansın.",
    keywords: ["müqayisə", "muqayise", "diff", "fərq", "ferq", "compare"], icon: Columns2,
  },
];

export const getTool = (slug: string) => TOOLS.find((t) => t.slug === slug);
