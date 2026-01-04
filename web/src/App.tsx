import { useEffect, useMemo, useRef, useState } from "react";
import type { Boat } from "./types/boat";

import PanelA_Camera from "./panels/PanelA_Camera";
import PanelB_Log from "./panels/PanelB_Log";
import PanelC_Position from "./panels/PanelC_Position";
import PanelD_Safety from "./panels/PanelD_Safety";

const SERVER_URL = "http://localhost:3000";
const STALE_MS = 3000;
const POLL_MS = 1000;

type PanelKey = "A" | "B" | "C" | "D";

function isStale(b: Boat, now: number) {
  return now - b.received_at > STALE_MS;
}

function formatAgo(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function App() {
  const [boats, setBoats] = useState<Boat[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<PanelKey | null>(null);

  // dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  /* ===================== data ===================== */
  const loadBoats = async () => {
    try {
      const res = await fetch(`${SERVER_URL}/boats`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as Boat[];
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

  const now = Date.now();
  const selectedBoatStale = selectedBoat ? isStale(selectedBoat, now) : true;

  const isConnected =
    selectedBoatId !== null && selectedBoat !== null && !selectedBoatStale;

  /* ===================== layout helpers ===================== */

  const baseOrder: PanelKey[] = ["A", "C", "B", "D"]; // A C / B D
  const stackOrder = (k: PanelKey) => baseOrder.filter((x) => x !== k);
  const columnOf = (k: PanelKey) => (k === "A" || k === "B" ? "LEFT" : "RIGHT");

  const toggleExpand = (k: PanelKey) => {
    setExpanded((prev) => (prev === k ? null : k));
  };

  const modeFor = (k: PanelKey): "overview" | "detail" =>
    expanded === k ? "detail" : "overview";

  const renderPanel = (k: PanelKey) => {
    const mode = modeFor(k);
    if (k === "A") return <PanelA_Camera mode={mode} />;
    if (k === "B")
      return (
        <PanelB_Log mode={mode} boats={boats} selectedBoatId={selectedBoatId} />
      );
    if (k === "C")
      return (
        <PanelC_Position
          mode={mode}
          selectedBoat={selectedBoat}
          stale={selectedBoatStale}
        />
      );
    return (
      <PanelD_Safety
        mode={mode}
        selectedBoat={selectedBoat}
        stale={selectedBoatStale}
      />
    );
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
    if (selectedBoatStale)
      return { color: "#9CA3AF", text: `${selectedBoat.boat_id} (stale)` };
    return { color: "#22C55E", text: selectedBoat.boat_id };
  }, [selectedBoat, selectedBoatStale]);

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
              minWidth: 240,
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
            <span>{menuOpen ? "▲" : "▼"}</span>
          </button>

          {menuOpen && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 8px)",
                width: 320,
                background: "white",
                border: "1px solid #E5E7EB",
                borderRadius: 10,
                boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
                zIndex: 10,
              }}
            >
              <div style={{ padding: 10, borderBottom: "1px solid #F3F4F6" }}>
                <b>보트 후보 목록</b>
              </div>

              <div style={{ maxHeight: 260, overflowY: "auto" }}>
                {boats.length === 0 ? (
                  <div style={{ padding: 12, color: "#6B7280" }}>
                    발견된 보트 없음
                  </div>
                ) : (
                  boats
                    .slice()
                    .sort((a, b) => b.received_at - a.received_at)
                    .map((b) => {
                      const stale = isStale(b, Date.now());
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
                            background:
                              b.boat_id === selectedBoatId
                                ? "#F3F4F6"
                                : "white",
                            display: "flex",
                            gap: 10,
                          }}
                        >
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 999,
                              background: stale ? "#9CA3AF" : "#22C55E",
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: 700 }}>{b.boat_id}</div>
                            <div style={{ fontSize: 12, color: "#6B7280" }}>
                              last seen {formatAgo(Date.now() - b.received_at)}{" "}
                              ago
                            </div>
                          </div>
                        </button>
                      );
                    })
                )}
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
