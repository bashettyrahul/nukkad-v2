import { ImageResponse } from "next/og";
import { publicEnv } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { catalogImageUrl } from "@/lib/storage";
import { getMyStore } from "@/modules/stores/queries";
import { featuredItems } from "../featured";

/** 1080×1920 Instagram/WhatsApp story image for the signed-in seller's shop, downloaded as a PNG. */
export async function GET() {
  const store = await getMyStore();
  if (!store) return new Response("No shop", { status: 404 });
  const items = await featuredItems(store.id);
  const display = `${publicEnv.NEXT_PUBLIC_SITE_URL}/${store.handle}`.replace(/^https?:\/\//, "");

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "120px 80px",
        background: "linear-gradient(135deg, #fbe6d6 0%, #fff4d2 55%, #e3f4eb 100%)",
        color: "#1c1410",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", background: "#ffffff", borderRadius: 999, padding: "16px 36px", fontSize: 36 }}>
        Fresh from {store.city}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <div style={{ display: "flex", fontSize: 92, fontWeight: 800, textAlign: "center", lineHeight: 1.05 }}>
          {store.name}
        </div>
        {store.tagline && (
          <div style={{ display: "flex", fontSize: 38, color: "#6e6258", marginTop: 24, textAlign: "center" }}>
            {store.tagline}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: 72, gap: 28 }}>
          {items.map((i) => (
            <div
              key={i.name}
              style={{
                display: "flex",
                alignItems: "center",
                background: "#ffffff",
                borderRadius: 40,
                padding: 24,
                gap: 32,
              }}
            >
              {i.imagePath ? (
                // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- rendered to PNG by Satori
                <img
                  src={catalogImageUrl(i.imagePath, 400)}
                  width={160}
                  height={160}
                  style={{ borderRadius: 28, objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    width: 160,
                    height: 160,
                    borderRadius: 28,
                    background: "#f3c5a5",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 72,
                    fontWeight: 800,
                  }}
                >
                  {i.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div style={{ display: "flex", flex: 1, fontSize: 44, fontWeight: 700 }}>{i.name}</div>
              <div style={{ display: "flex", fontSize: 48, fontWeight: 800, color: "#2e6b48" }}>
                {formatINR(i.pricePaise)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 40, color: "#6e6258" }}>Order on WhatsApp</div>
        <div
          style={{
            display: "flex",
            background: "#2e6b48",
            color: "#ffffff",
            borderRadius: 999,
            padding: "24px 48px",
            fontSize: 48,
            fontWeight: 700,
          }}
        >
          {display}
        </div>
      </div>
    </div>,
    {
      width: 1080,
      height: 1920,
      headers: {
        "Content-Disposition": `attachment; filename="${store.handle}-story.png"`,
        "Cache-Control": "private, no-store",
      },
    },
  );
}
