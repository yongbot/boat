import PanelShell from "../components/PanelShell";
import type { BoatSummary } from "../types/boat";

export default function PanelA_Camera({
  mode,
  selectedBoat,
}: {
  mode: "overview" | "detail";
  selectedBoat: BoatSummary | null;
}) {
  const url = selectedBoat?.cam_mjpeg_url ?? null;

  return (
    <PanelShell
      title="A. Camera"
      headerRight={
        <span style={{ fontSize: 12, color: "#6B7280" }}>
          {mode === "detail" ? "detail" : "overview"}
        </span>
      }
    >
      {!selectedBoat ? (
        <div style={{ color: "#6B7280" }}>
          보트를 선택하면 카메라를 표시합니다.
        </div>
      ) : !url ? (
        <div style={{ color: "#6B7280" }}>
          camera: N/A (resources.camera.mjpeg_url 없음)
        </div>
      ) : (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, color: "#6B7280" }}>MJPEG: {url}</div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              border: "1px solid #E5E7EB",
              borderRadius: 12,
              overflow: "hidden",
              background: "#000",
            }}
          >
            {/* MJPEG는 img 태그로 가장 단순/안정적으로 표시 */}
            <img
              src={url}
              alt="mjpeg"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>
        </div>
      )}
    </PanelShell>
  );
}
