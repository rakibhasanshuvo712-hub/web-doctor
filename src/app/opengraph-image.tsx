import { ImageResponse } from "next/og";

export const alt = "WebDoctor — Free Website Health Checker by MavroNex Solutions";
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
          background: "#F8F7F2",
          padding: "64px 72px",
          borderTop: "14px solid #0F4C45",
          borderBottom: "14px solid #18312E",
        }}
      >
        {/* Top Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 60,
                height: 60,
                background: "#0F4C45",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.6"
                strokeLinecap="square"
              >
                <path d="M2 12h4l3-7 4 14 3-7h6" />
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 38,
                  fontWeight: 700,
                  color: "#1A1E1D",
                  letterSpacing: "-0.02em",
                }}
              >
                WebDoctor
              </span>
              <span
                style={{
                  fontSize: 18,
                  color: "#525B58",
                  letterSpacing: "0.08em",
                }}
              >
                BY MAVRONEX SOLUTIONS
              </span>
            </div>
          </div>

          <div
            style={{
              background: "#FFFBEB",
              border: "2px solid #D97706",
              color: "#B45309",
              padding: "10px 20px",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            10-POINT FREE CHECKUP
          </div>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "#1A1E1D",
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            Free Website Health Checker
          </div>
          <div
            style={{
              fontSize: 30,
              color: "#0F4C45",
              fontWeight: 600,
              lineHeight: 1.3,
            }}
          >
            Speed · Mobile View · HTTPS · UX & Layout · Links · Errors · SEO
          </div>
        </div>

        {/* Footer strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #E2DFD5",
            paddingTop: 24,
            fontSize: 22,
            color: "#525B58",
          }}
        >
          <span>web-doctor-rho.vercel.app</span>
          <span style={{ color: "#0F4C45", fontWeight: 700 }}>
            Instant Report in Bangla & English
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
