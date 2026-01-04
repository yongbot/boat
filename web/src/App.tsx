import { useEffect, useMemo, useRef, useState } from "react";

type BoatSummary = {
  boat_id: string;
  received_at: number;
  stale: boolean;
};

import PanelA_Camera from "./panels/PanelA_Camera";
import PanelB_Log from "./panels/PanelB_Log";
import PanelC_Position from "./panels/PanelC_Position";
import PanelD_Safety from "./panels/PanelD_Safety";

const SERVER_URL = "http://localhost:3000";
const POLL_MS = 1000;

const ANIM_MS = 320;
const ANIM_EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";

type PanelKey = "A" | "B" | "C" | "D";

function formatAgo(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function App() {
  const [boats, setBoats] = useState<BoatSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);

  // 레이아웃 상태
  const [expanded, setExpanded] = useState<PanelKey | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // 보트 선택 메뉴
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // 패널 DOM 참조(FLIP 용)
  const panelEls = useRef<Record<PanelKey, HTMLDivElement | null>>({
    A: null,
    B: null,
    C: null,
    D: null,
  });

  /* ================= data ================= */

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

  // 최초 1회
  useEffect(() => {
    loadBoats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 애니메이션 중에는 polling 중단
  useEffect(() => {
    if (isAnimating) return;
    const t = window.setInterval(loadBoats, POLL_MS);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAnimating]);

  // 메뉴 바깥 클릭 닫기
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

  const isConnected = !!selectedBoat && !selectedBoat.stale;

  /* ================= FLIP animation ================= */

  // 1) 현재 위치(First) 측정
  function measureRects() {
    const rects = new Map<PanelKey, DOMRect>();
    (["A", "B", "C", "D"] as PanelKey[]).forEach((k) => {
      const el = panelEls.current[k];
      if (el) rects.set(k, el.getBoundingClientRect());
    });
    return rects;
  }

  // 2) 레이아웃 변경 후 위치(Last) 측정 → Invert → Play
  async function runFlip(nextExpanded: PanelKey | null) {
    if (isAnimating) return;

    setIsAnimating(true);

    const first = measureRects();

    // 레이아웃 상태 변경(즉시 DOM 재배치)
    setExpanded(nextExpanded);

    // React 렌더 완료 대기(2프레임 정도면 안정적)
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    await new Promise<void>((r) => requestAnimationFrame(() => r()));

    const last = measureRects();

    // 각 패널에 대해 이동량 계산 후 animate
    const animations: Animation[] = [];

    (["A", "B", "C", "D"] as PanelKey[]).forEach((k) => {
      const el = panelEls.current[k];
      const f = first.get(k);
      const l = last.get(k);
      if (!el || !f || !l) return;

      const dx = f.left - l.left;
      const dy = f.top - l.top;

      // 움직임이 거의 없으면 스킵
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      const anim = el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 0.98 },
          { transform: "translate(0px, 0px)", opacity: 1 },
        ],
        {
          duration: ANIM_MS,
          easing: ANIM_EASING,
        }
      );
      animations.push(anim);
    });

    // 애니메이션 끝나면 polling 재개
    const done = Promise.allSettled(animations.map((a) => a.finished));
    await done;

    setIsAnimating(false);
  }

  /* ================= layout helpers ================= */

  const STACK_ORDER: Record<PanelKey, PanelKey[]> = {
    A: ["C", "D", "B"],
    B: ["A", "C", "D"],
    C: ["A", "B", "D"],
    D: ["C", "A", "B"],
  };

  // 기본 배치: A C / B D
  const baseOrder: PanelKey[] = ["A", "C", "B", "D"];
  const stackOrder = (k: PanelKey) => STACK_ORDER[k];
  const columnOf = (k: PanelKey) => (k === "A" || k === "B" ? "LEFT" : "RIGHT");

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
        ref={(el) => {
          panelEls.current[k] = el;
        }}
        key={k}
        style={{
          height: "100%",
          minHeight: 0,
          cursor: isDetail ? "default" : "pointer",
          // 애니메이션 중 클릭 잠금 (pointerEvents)
          pointerEvents: isAnimating ? "none" : "auto",
        }}
        onClick={isDetail ? undefined : () => runFlip(k)}
      >
        <div
          style={{
            height: "100%",
            minHeight: 0,
            position: "relative",
            display: "flex",
          }}
        >
          {isDetail && (
            <div
              style={{ position: "absolute", top: 12, right: 12, zIndex: 5 }}
            >
              <button onClick={() => runFlip(null)} disabled={isAnimating}>
                Back
              </button>
            </div>
          )}
          {/* 패널 자체도 높이를 꽉 채우도록 */}
          <div style={{ flex: 1, minHeight: 0 }}>{renderPanel(k)}</div>
        </div>
      </div>
    );
  };

  /* ================= header ================= */

  const connectionLabel = useMemo(() => {
    if (!selectedBoat) return { color: "#9CA3AF", text: "Not connected" };
    if (selectedBoat.stale)
      return { color: "#9CA3AF", text: `${selectedBoat.boat_id} (stale)` };
    return { color: "#22C55E", text: selectedBoat.boat_id };
  }, [selectedBoat]);

  const Header = (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
      <div style={{ fontSize: 20, fontWeight: 800 }}>Boat Monitor</div>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <button onClick={loadBoats} disabled={isAnimating}>
          Refresh
        </button>
        {error && <span style={{ color: "red" }}>{error}</span>}

        <div style={{ position: "relative" }} ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            disabled={isAnimating}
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
            title="클릭하여 보트 선택"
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
                <b>보트 후보 목록</b>
              </div>

              <div style={{ maxHeight: 260, overflowY: "auto" }}>
                {boats.length === 0 ? (
                  <div style={{ padding: 12, color: "#6B7280" }}>
                    아직 발견된 보트가 없습니다.
                  </div>
                ) : (
                  boats
                    .slice()
                    .sort((a, b) => b.received_at - a.received_at)
                    .map((b) => (
                      <button
                        key={b.boat_id}
                        onClick={() => {
                          setSelectedBoatId(b.boat_id);
                          setExpanded(null);
                          setMenuOpen(false);
                        }}
                        style={{
                          width: "100%",
                          padding: 12,
                          border: "none",
                          background:
                            b.boat_id === selectedBoatId ? "#F3F4F6" : "white",
                          textAlign: "left",
                          cursor: "pointer",
                        }}
                      >
                        <b>{b.boat_id}</b>
                        <div style={{ fontSize: 12, color: "#6B7280" }}>
                          last seen {formatAgo(Date.now() - b.received_at)} ago
                        </div>
                      </button>
                    ))
                )}
              </div>

              <div style={{ padding: 10, borderTop: "1px solid #F3F4F6" }}>
                <button
                  style={{ width: "100%" }}
                  onClick={() => {
                    setSelectedBoatId(null);
                    setExpanded(null);
                    setMenuOpen(false);
                  }}
                >
                  연결 해제
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  /* ================= main ================= */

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
      {keys.map(panelWrapper)}
    </div>
  );

  const DetailCol = ({ k }: { k: PanelKey }) => (
    <div style={{ height: "100%", minHeight: 0 }}>{panelWrapper(k)}</div>
  );

  const Main = !isConnected ? (
    NotConnectedView
  ) : expanded === null ? (
    // 기본 2x2: 정확히 반반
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
      {baseOrder.map(panelWrapper)}
    </div>
  ) : (
    // 확장: 2/3 + 1/3, 작은 쪽은 3등분 스택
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
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 12,
        gap: 12,
        boxSizing: "border-box",
      }}
    >
      {Header}
      {Main}
    </div>
  );
}
