import { catalogImageUrl } from "@/lib/storage";

/** First matching keyword wins, so put specific words ("cheesecake") before general ones ("cake"). */
const EMOJI_RULES: [RegExp, string][] = [
  [/candle|tealight|diya/i, "🕯️"],
  [/watch/i, "⌚"],
  [/earring|jhumka|stud/i, "✨"],
  [/milk cake|laddoo|ladoo|barfi|halwa|gulab|kheer|shrikhand|peda|mithai/i, "🍬"],
  [/pickle|achar|chutney|\bjam\b|preserve/i, "🫙"],
  [/cheesecake/i, "🍰"],
  [/tiramisu|mousse/i, "🍮"],
  [/brownie|bites|chocolate(?! cake)/i, "🍫"],
  [/cupcake|muffin/i, "🧁"],
  [/cookie/i, "🍪"],
  [/cake/i, "🎂"],
  [/coco|coffee|shake|lassi|chaas|buttermilk|smoothie|juice/i, "🥤"],
  [/thali|tiffin|meal|combo/i, "🍱"],
  [/dal|curry|masala|sabzi|rajma|chole|kadhi/i, "🍛"],
  [/biryani|pulao|rice|khichdi/i, "🍚"],
  [/roti|paratha|naan|puri/i, "🫓"],
  [/salad|bowl|sprout/i, "🥗"],
  [/wrap|roll|sandwich/i, "🌯"],
  [/poha|upma|idli|dosa|chilla/i, "🥞"],
  [/egg|omelette/i, "🍳"],
  [/chicken/i, "🍗"],
  [/paneer|khoa|cheese/i, "🧀"],
  [/ghee|butter/i, "🧈"],
  [/milk|curd|dahi|malai/i, "🥛"],
  [/honey/i, "🍯"],
  [/nut|dry fruit|almond|cashew/i, "🥜"],
  [/ring/i, "💍"],
  [/necklace|chain|set|pendant/i, "💎"],
  [/bracelet|kada|bangle|cuff/i, "💛"],
  [/soap|oil|serum|cream|scrub/i, "🧴"],
  [/bag|tote|pouch/i, "👜"],
  [/scarf|muffler|shawl|cap|beanie/i, "🧣"],
  [/pad|coaster|mat/i, "🧶"],
  [/porsche|ferrari|lamborghini|mustang|\bcar\b|die ?cast|bmw|mercedes|hyundai|truck|jeep/i, "🏎️"],
  [/gift|hamper|box/i, "🎁"],
];

/** Pastel mats from the design system; one is picked per product so the grid looks varied. */
const TINTS = [
  "from-peach to-peach-strong",
  "from-rose to-rose-strong",
  "from-mint to-mint-strong",
  "from-butter to-butter-strong",
];
const MATS = ["bg-peach", "bg-rose", "bg-mint", "bg-butter"];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function productEmoji(name: string, fallback = "🛍️") {
  return EMOJI_RULES.find(([re]) => re.test(name))?.[1] ?? fallback;
}

/** Product photo, or a friendly emoji tile when the seller hasn't added a photo yet. */
export function ProductVisual({
  name,
  imagePath,
  width = 600,
  fallbackEmoji,
  className = "",
  emojiClassName = "text-6xl",
}: {
  name: string;
  imagePath?: string;
  width?: number;
  fallbackEmoji?: string;
  className?: string;
  emojiClassName?: string;
}) {
  if (imagePath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Supabase renders resized images
      <img
        src={catalogImageUrl(imagePath, width)}
        alt={name}
        className={`object-cover ${MATS[hash(name) % MATS.length]} ${className}`}
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br ${TINTS[hash(name) % TINTS.length]} ${className}`}
      aria-hidden
    >
      <span className={`drop-shadow-sm ${emojiClassName}`}>{productEmoji(name, fallbackEmoji)}</span>
    </div>
  );
}
