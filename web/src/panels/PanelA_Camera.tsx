import PanelShell from "../components/PanelShell";

export default function PanelA_Camera({
  mode,
}: {
  mode: "overview" | "detail";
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
      <div
        style={{
          height: "100%",
          border: "1px dashed #D1D5DB",
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#6B7280",
        }}
      >
        MJPEG stream placeholder
      </div>
    </PanelShell>
  );
}
