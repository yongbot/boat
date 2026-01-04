import { useEffect, useMemo, useRef, useState } from "react";
import type { BoatSummary } from "./types/boat";

import PanelA_Camera from "./panels/PanelA_Camera";
import PanelB_Log from "./panels/PanelB_Log";
import PanelC_Position from "./panels/PanelC_Position";
import PanelD_Safety from "./panels/PanelD_Safety";

const SERVER_URL = "http://localhost:3000";
const POLL_MS = 1000;

type PanelKey = "A" | "B" | "C" | "D";

function formatAgo(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function App() {
  const [boats, setBoats] = useState<BoatSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<PanelKey | null>(null);

  // dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const loadBoats = async () => {
    try {
      const res = await fetch(`${SERVER_URL}/boats`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as BoatSummary[];
      setBoats(data);
      setError(null);
    } catch {
      setError("서버에 연결할 수 없습니다");
    }
  };

  useEffect(() => {
    loadBoats();
    const t = setInterval(loadBoats, POLL_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!menuOpen) return;
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const selectedBoat = useMemo(() => {
    if (!selectedBoatId) return null;
    return boats.find((b) => b.boat_id === selectedBoatId) ?? null;
  }, [boats, selectedBoatId]);

  // "연결됨"의 정의: 선택된 보트가 있고 stale=false
  const isConnected = !!selectedBoat && !selectedBoat.stale;

  /* ===================== layout helpers ===================== */

  const baseOrder: PanelKey[] = ["A", "C", "B", "D"]; // A C / B D
  const stackOrder = (k: PanelKey) => baseOrder.filter((x) => x !== k);
  const columnOf = (k: PanelKey) => (k === "A" || k === "B" ? "LEFT" : "RIGHT");

  const toggleExpand = (k: PanelKey) =>
    setExpanded((prev) => (prev === k ? null : k));
  const modeFor = (k: PanelKey): "overview" | "detail" =>
    expanded === k ? "detail" : "overview";

  const renderPanel = (k: PanelKey) => {
    const mode = modeFor(k);
    if (k === "A")
      return <PanelA_Camera mode={mode} selectedBoat={selectedBoat} />;
    if (k === "B")
      return (
        <PanelB_Log mode={mode} boats={boats} selectedBoatId={selectedBoatId} />
      );
    if (k === "C")
      return <PanelC_Position mode={mode} selectedBoat={selectedBoat} />;
    return <PanelD_Safety mode={mode} selectedBoat={selectedBoat} />;
  };

  const panelWrapper = (k: PanelKey) => {
    const isDetail = expanded === k;
    return (
      <div
        key={k}
        style={{
          height: "100%",
          minHeight: 0,
          cursor: isDetail ? "default" : "pointer",
        }}
        onClick={isDetail ? undefined : () => toggleExpand(k)}
      >
        <div style={{ height: "100%", position: "relative" }}>
          {isDetail && (
            <div
              style={{ position: "absolute", top: 12, right: 12, zIndex: 5 }}
            >
              <button onClick={() => setExpanded(null)}>Back</button>
            </div>
          )}
          {renderPanel(k)}
        </div>
      </div>
    );
  };

  /* ===================== Header ===================== */

  const connectionLabel = useMemo(() => {
    if (!selectedBoat) return { color: "#9CA3AF", text: "Not connected" };
    if (selectedBoat.stale)
      return { color: "#9CA3AF", text: `${selectedBoat.boat_id} (stale)` };
    return { color: "#22C55E", text: selectedBoat.boat_id };
  }, [selectedBoat]);

  const Header = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 800 }}>Boat Monitor</div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={loadBoats}>Refresh</button>
        {error && <span style={{ color: "red" }}>{error}</span>}

        <div style={{ position: "relative" }} ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: "8px 12px",
              minWidth: 260,
              borderRadius: 10,
              border: "1px solid #E5E7EB",
              background: "white",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: connectionLabel.color,
                }}
              />
              <span style={{ fontWeight: 700 }}>{connectionLabel.text}</span>
            </span>
            <span style={{ color: "#6B7280" }}>{menuOpen ? "▲" : "▼"}</span>
          </button>

          {menuOpen && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 8px)",
                width: 360,
                background: "white",
                border: "1px solid #E5E7EB",
                borderRadius: 10,
                boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
                overflow: "hidden",
                zIndex: 10,
              }}
            >
              <div style={{ padding: 10, borderBottom: "1px solid #F3F4F6" }}>
                <div style={{ fontWeight: 800 }}>보트 후보 목록</div>
                <div style={{ fontSize: 12, color: "#6B7280", marginTop: 4 }}>
                  회색: stale / 초록: live
                </div>
              </div>

              <div style={{ maxHeight: 280, overflowY: "auto" }}>
                {boats.length === 0 ? (
                  <div style={{ padding: 12, color: "#6B7280" }}>
                    발견된 보트 없음
                  </div>
                ) : (
                  boats
                    .slice()
                    .sort((a, b) => b.received_at - a.received_at)
                    .map((b) => {
                      const active = b.boat_id === selectedBoatId;
                      return (
                        <button
                          key={b.boat_id}
                          onClick={() => {
                            setSelectedBoatId(b.boat_id);
                            setExpanded(null);
                            setMenuOpen(false);
                          }}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            padding: 12,
                            border: "none",
                            background: active ? "#F3F4F6" : "white",
                            display: "flex",
                            gap: 10,
                            cursor: "pointer",
                          }}
                        >
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 999,
                              background: b.stale ? "#9CA3AF" : "#22C55E",
                            }}
                          />
                          <div
                            style={{ display: "flex", flexDirection: "column" }}
                          >
                            <span style={{ fontWeight: 800 }}>{b.boat_id}</span>
                            <span style={{ fontSize: 12, color: "#6B7280" }}>
                              last seen:{" "}
                              {formatAgo(
                                Math.max(0, Date.now() - b.received_at)
                              )}{" "}
                              ago
                            </span>
                          </div>
                        </button>
                      );
                    })
                )}
              </div>

              <div
                style={{
                  padding: 10,
                  borderTop: "1px solid #F3F4F6",
                  display: "flex",
                  gap: 8,
                }}
              >
                <button
                  onClick={() => {
                    setSelectedBoatId(null);
                    setExpanded(null);
                    setMenuOpen(false);
                  }}
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #E5E7EB",
                    background: "white",
                    cursor: "pointer",
                  }}
                >
                  연결 해제
                </button>
                <button
                  onClick={() => loadBoats()}
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #E5E7EB",
                    background: "white",
                    cursor: "pointer",
                  }}
                >
                  목록 갱신
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  /* ===================== Main ===================== */

  const NotConnectedView = (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "1px dashed #D1D5DB",
        borderRadius: 12,
        background: "white",
        fontSize: 18,
        fontWeight: 700,
        color: "#6B7280",
      }}
    >
      Not connected
    </div>
  );

  const StackCol = ({ keys }: { keys: PanelKey[] }) => (
    <div
      style={{
        height: "100%",
        minHeight: 0,
        display: "grid",
        gridTemplateRows: "1fr 1fr 1fr",
        gap: 12,
      }}
    >
      {keys.map((k) => panelWrapper(k))}
    </div>
  );

  const DetailCol = ({ k }: { k: PanelKey }) => (
    <div style={{ height: "100%", minHeight: 0 }}>{panelWrapper(k)}</div>
  );

  const Main = !isConnected ? (
    NotConnectedView
  ) : expanded === null ? (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gridTemplateRows: "1fr 1fr",
        gap: 12,
      }}
    >
      {baseOrder.map((k) => panelWrapper(k))}
    </div>
  ) : (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "grid",
        gridTemplateColumns:
          columnOf(expanded) === "LEFT" ? "2fr 1fr" : "1fr 2fr",
        gap: 12,
      }}
    >
      {columnOf(expanded) === "LEFT" ? (
        <>
          <DetailCol k={expanded} />
          <StackCol keys={stackOrder(expanded)} />
        </>
      ) : (
        <>
          <StackCol keys={stackOrder(expanded)} />
          <DetailCol k={expanded} />
        </>
      )}
    </div>
  );

  return (
    <div
      style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 12,
        boxSizing: "border-box",
        gap: 12,
      }}
    >
      {Header}
      {Main}
    </div>
  );
}
