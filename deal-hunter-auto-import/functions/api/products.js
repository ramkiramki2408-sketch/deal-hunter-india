// Cloudflare Pages Function: GET /api/products?q=iphone
// Secrets are configured in the Cloudflare dashboard, never in browser code.
const FLIPKART_SEARCH_URL = "https://affiliate-api.flipkart.net/affiliate/1.0/search/json";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type"
    }
  });
}

function safeHttps(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    u.protocol = "https:";
    return u.toString();
  } catch {
    return "";
  }
}

function categoryFor(raw) {
  const s = String(raw || "").toLowerCase();
  if (/mobile|phone|computer|laptop|tablet|camera|electronics|audio|headphone|television/.test(s)) return "Electronics & Gadgets";
  if (/fashion|clothing|apparel|shoe|footwear|shirt|dress/.test(s)) return "Fashion";
  if (/beauty|skincare|cosmetic|makeup|fragrance/.test(s)) return "Beauty & Skincare";
  if (/home|kitchen|furniture|appliance|decor/.test(s)) return "Home & Kitchen";
  return "Accessories";
}

function normalise(item) {
  const base = item?.productBaseInfo || item?.productBaseInfoV1 || {};
  const a = base.productAttributes || {};
  const id = base.productIdentifier?.productId || item?.productId || "";
  const priceObj = a.flipkartSpecialPrice || a.sellingPrice || a.flipkartSellingPrice || {};
  const mrpObj = a.maximumRetailPrice || a.mrp || {};
  const price = Number(priceObj.amount ?? a.sellingPrice?.amount ?? a.price?.amount ?? 0);
  const mrp = Number(mrpObj.amount ?? 0);
  const images = a.imageUrls || {};
  const image = safeHttps(images["400x400"] || images["800x800"] || images["200x200"] || Object.values(images)[0] || "");
  const productUrl = safeHttps(a.productUrl || base.productUrl || "");
  const categoryPath = base.productIdentifier?.categoryPaths?.categoryPath;
  const categoryText = Array.isArray(categoryPath)
    ? categoryPath.flat(3).map(x => typeof x === "string" ? x : x?.title || "").filter(Boolean).join(" ")
    : "";
  const name = a.title || base.title || "Flipkart product";
  const inStock = a.inStock !== false && a.isAvailable !== false;

  // Only show usable product records with a valid marketplace URL and price.
  if (!id || !productUrl || !Number.isFinite(price) || price <= 0 || !inStock) return null;

  return {
    id: `flipkart-${id}`,
    name,
    platform: "Flipkart",
    category: categoryFor(categoryText + " " + name),
    price,
    originalPrice: mrp > price ? mrp : price,
    image,
    url: productUrl,
    trending: false,
    bestDeal: false,
    popular: false,
    recent: true,
    demo: false,
    keywords: `${a.productBrand || ""} ${categoryText} ${a.productDescription || ""}`.slice(0, 1200),
    description: a.productDescription || "",
    source: "Flipkart Affiliate API",
    priceCheckedAt: new Date().toISOString()
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Content-Type"
  }});
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);

  if (q.length < 2) return json({ configured: true, products: [] });
  if (!env.FLIPKART_AFFILIATE_ID || !env.FLIPKART_AFFILIATE_TOKEN) {
    return json({
      configured: false,
      provider: "Flipkart",
      products: [],
      message: "Flipkart affiliate credentials have not been added to the server yet."
    });
  }

  const api = new URL(FLIPKART_SEARCH_URL);
  api.searchParams.set("query", q);
  api.searchParams.set("resultCount", "10");

  try {
    const upstream = await fetch(api.toString(), {
      headers: {
        "Fk-Affiliate-Id": env.FLIPKART_AFFILIATE_ID,
        "Fk-Affiliate-Token": env.FLIPKART_AFFILIATE_TOKEN,
        "Accept": "application/json"
      }
    });

    if (!upstream.ok) {
      return json({
        configured: true,
        products: [],
        error: "Flipkart API request failed. Check affiliate approval, token and API status."
      }, 502);
    }

    const data = await upstream.json();
    const items = Array.isArray(data.productInfoList) ? data.productInfoList : [];
    const products = items.map(normalise).filter(Boolean);
    return json({ configured: true, provider: "Flipkart", products });
  } catch {
    return json({ configured: true, products: [], error: "Could not reach Flipkart right now." }, 502);
  }
}
