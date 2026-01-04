import type { ReactNode } from "react";

export default function PanelShell({
  title,
  children,
  headerRight,
}: {
  title: string;
  children: ReactNode;
  headerRight?: ReactNode;
}) {
  return (
    <section
      style={{
        height: "100%",
        border: "1px solid #E5E7EB",
        borderRadius: 12,
        overflow: "hidden",
        background: "white",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          padding: "10px 12px",
          borderBottom: "1px solid #F3F4F6",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ fontWeight: 800 }}>{title}</div>
        {headerRight}
      </div>

      <div style={{ padding: 12, flex: 1, minHeight: 0, overflow: "auto" }}>
        {children}
      </div>
    </section>
  );
}
