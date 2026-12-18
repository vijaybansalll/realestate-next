import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — Canadian Architectural Residences & Private Estates`;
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
          backgroundColor: "#000000",
          color: "#ffffff",
          padding: "64px 72px",
          border: "1px solid #262626",
        }}
      >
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
              gap: "14px",
              fontSize: 22,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              fontWeight: 600,
            }}
          >
            <span style={{ color: "#F0C446" }}>{siteConfig.brandPrefix}</span>
            <span style={{ color: "#ffffff" }}>{siteConfig.brandSuffix}</span>
          </div>
          <div
            style={{
              fontSize: 16,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#a3a3a3",
            }}
          >
            Ontario · British Columbia · Quebec · Alberta
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "24px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              width: "64px",
              height: "2px",
              backgroundColor: "#F0C446",
            }}
          />
          <div
            style={{
              fontSize: 64,
              lineHeight: 1.08,
              fontWeight: 400,
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            Canadian Architectural Residences &amp; Private Estates
          </div>
          <div
            style={{
              fontSize: 24,
              lineHeight: 1.45,
              color: "#b3b3b3",
            }}
          >
            {siteConfig.tagline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid #262626",
            paddingTop: "24px",
            fontSize: 16,
            color: "#a3a3a3",
          }}
        >
          <span>Discreet Private Advisory</span>
          <span style={{ color: "#F0C446" }}>Interactive Portfolio &amp; Map Search</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
