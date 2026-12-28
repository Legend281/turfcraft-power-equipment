import { ImageResponse } from "next/og";

export const alt =
  "TurfCraft Power Equipment — New & Used Mowers, 14 Engine Brands, OEM Parts & Salvage Yard";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #0B1710 0%, #143322 52%, #1B4332 100%)",
          color: "#F7F9F7",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Top Tag + Domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 20px",
              borderRadius: "6px",
              background: "rgba(165, 199, 106, 0.14)",
              border: "1px solid rgba(165, 199, 106, 0.45)",
              color: "#A5C76A",
              fontSize: "20px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <span>Mow More. Spend Less!</span>
          </div>
          <div
            style={{
              color: "#C8D5CC",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            turfcraftpowerequipment.store
          </div>
        </div>

        {/* Center Brand & Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.025em",
              color: "#FFFFFF",
            }}
          >
            TurfCraft Power Equipment
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.35,
              color: "#D8E4DC",
              fontWeight: 400,
            }}
          >
            New &amp; Certified Used Lawn Mowers · 14 Engine Brands · Genuine
            New &amp; Tested Used OEM Parts · Salvage Yard
          </div>
        </div>

        {/* Bottom Department Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.16)",
          }}
        >
          {[
            "New Mowers",
            "Used Mowers",
            "Engines",
            "New Parts",
            "Used Parts",
            "Junkyard",
            "45+ Brands",
          ].map((label, i) => (
            <div
              key={label}
              style={{
                display: "flex",
                padding: "9px 16px",
                borderRadius: "6px",
                background:
                  i === 6 ? "#A5C76A" : "rgba(255, 255, 255, 0.08)",
                color: i === 6 ? "#131815" : "#F7F9F7",
                border:
                  i === 6
                    ? "1px solid #A5C76A"
                    : "1px solid rgba(255, 255, 255, 0.18)",
                fontSize: "19px",
                fontWeight: 700,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
