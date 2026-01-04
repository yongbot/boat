import PanelShell from "../components/PanelShell";

export default function PanelA_Camera({
  mode,
  camUrl,
}: {
  mode: "overview" | "detail";
  camUrl: string | null;
}) {
  return (
    <PanelShell
      title="A. Camera"
      headerRight={
        <span style={{ fontSize: 12, color: "#6B7280" }}>
          {mode === "detail" ? "detail" : "overview"}
        </span>
      }
    >
      {!camUrl ? (
        <div style={{ color: "#6B7280" }}>
          보트를 선택하면 카메라를 표시합니다. (mjpeg_url 없음)
        </div>
      ) : (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            minHeight: 0,
          }}
        >
          <div style={{ fontSize: 12, color: "#6B7280" }}>MJPEG: {camUrl}</div>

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
            <img
              src={camUrl}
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
