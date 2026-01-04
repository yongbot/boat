// App.tsx (NO ANIMATION TEST VERSION - 선택지 A 적용 + 기존 UI 복구)
// - 패널은 "연결된 상태"에서만 렌더(연결 전에는 NotConnectedView 표시)
// - 연결된 상태에서는 패널 4개를 1회 렌더하고, 레이아웃은 gridRow/gridColumn만 변경 (unmount/mount 방지)
// - 보트 토글 UI(초록/회색 점 + 라벨) 기존 형식 유지
// - 메뉴는 position: fixed 로 최상단 + 클릭 가능
// - minHeight: 0 / overflow: hidden 원래 철학대로 복구
//
// ✅ 추가 변경(요청 반영)
// - PanelA에는 selectedBoat 전체를 주지 않고 camUrl만 줌
// - camUrl은 "보트 선택 클릭 순간" 바로 pinned로 고정 (폴링 타이밍 영향 제거)
// - 선택 해제 시에만 pinnedCamUrl 초기화

import { useEffect, useMemo, useRef, useState } from "react";

import PanelA_Camera from "./panels/PanelA_Camera";
import PanelB_Log from "./panels/PanelB_Log";
import PanelC_Position from "./panels/PanelC_Position";
import PanelD_Safety from "./panels/PanelD_Safety";

type BoatSummary = {
  boat_id: string;
  received_at: number;
  ts_ms: number;
  seq: number;
  status: string;
  pos: { x: number; y: number; z: number };
  cam_mjpeg_url: string | null;
  stale: boolean;

  // 프로젝트에 따라 resources.camera.mjpeg_url 형태일 수 있어 fallback
  resources?: {
    camera?: {
      mjpeg_url?: string | null;
    };
  };
};

const SERVER_URL = "http://localhost:3000";
const POLL_MS = 1000;

type PanelKey = "A" | "B" | "C" | "D";
const PANEL_KEYS: PanelKey[] = ["A", "B", "C", "D"];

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

  // 보트 선택 메뉴
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  // fixed 드롭다운 위치
  const [menuPos, setMenuPos] = useState<{ left: number; top: number }>({
    left: 0,
    top: 0,
  });

  // ✅ PanelA용 camUrl 고정(pinned)
  const [pinnedCamUrl, setPinnedCamUrl] = useState<string | null>(null);
  const pinnedBoatIdRef = useRef<string | null>(null);

  /* ================= data ================= */

  const loadBoats = async () => {
    try {
      const res = await fetch(`${SERVER_URL}/boats`, { cache: "no-store" });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = window.setInterval(loadBoats, POLL_MS);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 메뉴 바깥 클릭 닫기 (버튼 + 드롭다운)
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!menuOpen) return;
      const target = e.target as Node;
      if (menuButtonRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  // 메뉴 열릴 때 버튼 위치 계산 + 스크롤/리사이즈 대응
  useEffect(() => {
    if (!menuOpen) return;

    const update = () => {
      const btn = menuButtonRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const width = 360;
      const left = Math.max(8, r.right - width);
      const top = r.bottom + 8;
      setMenuPos({ left, top });
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [menuOpen]);

  const selectedBoat = useMemo(() => {
    if (!selectedBoatId) return null;
    return boats.find((b) => b.boat_id === selectedBoatId) ?? null;
  }, [boats, selectedBoatId]);

  const isConnected = !!selectedBoat && !selectedBoat.stale;

  // ✅ 선택 해제 시에만 pinned 초기화 (선택 변경은 클릭 순간에 이미 setPinnedCamUrl로 처리)
  useEffect(() => {
    if (selectedBoatId === null) {
      pinnedBoatIdRef.current = null;
      setPinnedCamUrl(null);
    }
  }, [selectedBoatId]);

  // ✅ 혹시 “클릭 순간 pin을 못 잡는 경우”를 대비한 fallback: 폴링에서 url이 보이면 1회만 pin
  useEffect(() => {
    if (!selectedBoatId) return;
    if (pinnedCamUrl) return;

    const url =
      selectedBoat?.resources?.camera?.mjpeg_url ??
      selectedBoat?.cam_mjpeg_url ??
      null;

    if (url) {
      setPinnedCamUrl(url);
      pinnedBoatIdRef.current = selectedBoatId;
    }
  }, [selectedBoatId, pinnedCamUrl, selectedBoat]);

  /* ================= layout helpers (선택지 A) ================= */

  const STACK_ORDER: Record<PanelKey, PanelKey[]> = {
    A: ["C", "D", "B"],
    B: ["A", "C", "D"],
    C: ["A", "B", "D"],
    D: ["C", "A", "B"],
  };

  // 기본 배치 고정: A C / B D
  const basePos: Record<PanelKey, { col: 1 | 2; row: 1 | 2 }> = {
    A: { col: 1, row: 1 },
    C: { col: 2, row: 1 },
    B: { col: 1, row: 2 },
    D: { col: 2, row: 2 },
  };

  const columnOf = (k: PanelKey) => (k === "A" || k === "B" ? "LEFT" : "RIGHT");

  const modeFor = (k: PanelKey): "overview" | "detail" =>
    expanded === k ? "detail" : "overview";

  const renderPanel = (k: PanelKey) => {
    const mode = modeFor(k);

    // ✅ PanelA는 pinnedCamUrl만 받음
    if (k === "A") return <PanelA_Camera mode={mode} camUrl={pinnedCamUrl} />;

    if (k === "B")
      return (
        <PanelB_Log mode={mode} boats={boats} selectedBoatId={selectedBoatId} />
      );
    if (k === "C")
      return <PanelC_Position mode={mode} selectedBoat={selectedBoat} />;
    return <PanelD_Safety mode={mode} selectedBoat={selectedBoat} />;
  };

  const gridConfig = useMemo(() => {
    // 기본 2x2
    if (expanded === null) {
      return {
        cols: "1fr 1fr",
        rows: "1fr 1fr",
        cell: (k: PanelKey) => ({
          gridColumn: `${basePos[k].col} / span 1`,
          gridRow: `${basePos[k].row} / span 1`,
        }),
      };
    }

    // 확장: 2fr/1fr + 3행
    const isLeftDetail = columnOf(expanded) === "LEFT";
    const detailCol = isLeftDetail ? 1 : 2;
    const stackCol = isLeftDetail ? 2 : 1;

    const stack = STACK_ORDER[expanded];
    const stackRowOf = new Map<PanelKey, number>([
      [stack[0], 1],
      [stack[1], 2],
      [stack[2], 3],
    ]);

    return {
      cols: isLeftDetail ? "2fr 1fr" : "1fr 2fr",
      rows: "1fr 1fr 1fr",
      cell: (k: PanelKey) => {
        if (k === expanded) {
          return {
            gridColumn: `${detailCol} / span 1`,
            gridRow: `1 / span 3`,
          };
        }
        return {
          gridColumn: `${stackCol} / span 1`,
          gridRow: `${stackRowOf.get(k) ?? 1} / span 1`,
        };
      },
    };
  }, [expanded]);

  /* ================= header (기존 UI 복구) ================= */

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
        <button onClick={loadBoats}>Refresh</button>
        {error && <span style={{ color: "red" }}>{error}</span>}

        <div style={{ position: "relative" }}>
          <button
            ref={menuButtonRef}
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
        </div>
      </div>
    </div>
  );

  const MenuDropdown = !menuOpen ? null : (
    <div
      ref={dropdownRef}
      style={{
        position: "fixed",
        left: menuPos.left,
        top: menuPos.top,
        width: 360,
        background: "white",
        border: "1px solid #E5E7EB",
        borderRadius: 10,
        boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
        overflow: "hidden",
        zIndex: 99999,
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
                  const url =
                    b.resources?.camera?.mjpeg_url ?? b.cam_mjpeg_url ?? null;

                  setSelectedBoatId(b.boat_id);

                  // ✅ 클릭 순간 바로 pin (폴링 타이밍 제거)
                  setPinnedCamUrl(url);
                  pinnedBoatIdRef.current = b.boat_id;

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
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <span
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: b.stale ? "#9CA3AF" : "#22C55E",
                        flexShrink: 0,
                      }}
                    />
                    <b>{b.boat_id}</b>
                  </span>

                  <span style={{ fontSize: 12, color: "#6B7280" }}>
                    last seen {formatAgo(Date.now() - b.received_at)} ago
                  </span>
                </span>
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

  // 패널 프레임(연결 후에만 렌더되므로 "최초 연결 시 1회 mount" 조건 충족)
  const PanelFrame = ({ k }: { k: PanelKey }) => {
    const isDetail = expanded === k;
    const cell = gridConfig.cell(k);

    return (
      <div
        style={{
          ...cell,
          height: "100%",
          minHeight: 0,
          overflow: "hidden",
          cursor: isDetail ? "default" : "pointer",
          position: "relative",
          zIndex: isDetail ? 10 : 1,
        }}
        onClick={() => {
          if (isDetail) return;
          setExpanded(k);
        }}
      >
        {isDetail && (
          <div style={{ position: "absolute", top: 12, right: 12, zIndex: 20 }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(null);
              }}
            >
              Back
            </button>
          </div>
        )}

        <div style={{ height: "100%", minHeight: 0, display: "flex" }}>
          <div style={{ flex: 1, minHeight: 0 }}>{renderPanel(k)}</div>
        </div>
      </div>
    );
  };

  const Main = !isConnected ? (
    NotConnectedView
  ) : (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "grid",
        gap: 12,
        overflow: "hidden",
        gridTemplateColumns: gridConfig.cols,
        gridTemplateRows: gridConfig.rows,
      }}
    >
      {PANEL_KEYS.map((k) => (
        <PanelFrame key={k} k={k} />
      ))}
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
        overflow: "hidden",
      }}
    >
      {Header}
      {Main}
      {MenuDropdown}
    </div>
  );
}
