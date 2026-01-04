import fs from "node:fs";
import path from "node:path";
import dgram from "node:dgram";
import express from "express";
import Ajv from "ajv";

const UDP_PORT = 41234;
const HTTP_PORT = 3000;
const STALE_MS = 3000;

// ===== schema loader =====
function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function makeAjvWithSchemas() {
  const ajv = new Ajv({
    strict: false,
    allErrors: true,
    validateSchema: false,
  });

  // schemas/ 경로 (server/ 기준으로 상위)
  const root = path.resolve(process.cwd(), "..", "schemas");

  // common
  const header = loadJson(path.join(root, "common", "header.schema.json"));
  const vector3 = loadJson(path.join(root, "common", "vector3.schema.json"));

  // topics
  const beacon = loadJson(path.join(root, "topics", "beacon.schema.json"));
  const pose = loadJson(path.join(root, "topics", "pose.schema.json"));
  const imu = loadJson(path.join(root, "topics", "imu.schema.json"));
  const power = loadJson(path.join(root, "topics", "power.schema.json"));
  const motors = loadJson(path.join(root, "topics", "motors.schema.json"));
  const resources = loadJson(
    path.join(root, "topics", "resources.schema.json")
  );

  // anyOf
  const anyof = loadJson(path.join(root, "topics.anyof.schema.json"));

  // add to ajv (id 기반 ref 사용)
  ajv.addSchema(header);
  ajv.addSchema(vector3);
  ajv.addSchema(beacon);
  ajv.addSchema(pose);
  ajv.addSchema(imu);
  ajv.addSchema(power);
  ajv.addSchema(motors);
  ajv.addSchema(resources);
  ajv.addSchema(anyof);

  const validateAny =
    ajv.getSchema("urn:boat:topics:anyof") ?? ajv.compile(anyof);

  return { ajv, validateAny };
}

const { validateAny } = makeAjvWithSchemas();

// ===== in-memory store =====
// boat_id -> {
//   last_received_at: number,
//   topics: { [topic]: { msg: object, received_at: number } }
// }
const store = new Map();

function upsertMessage(msg) {
  const now = Date.now();
  const boatId = msg.boat_id;
  const topic = msg.topic;

  if (!store.has(boatId)) {
    store.set(boatId, { last_received_at: now, topics: {} });
  }
  const entry = store.get(boatId);
  entry.last_received_at = now;
  entry.topics[topic] = { msg, received_at: now };
}

function getBoatSummary(boatId) {
  const entry = store.get(boatId);
  if (!entry) return null;

  const beacon = entry.topics.beacon?.msg;
  const pose = entry.topics.pose?.msg;
  const resources = entry.topics.resources?.msg;

  const received_at =
    entry.topics.beacon?.received_at ??
    entry.topics.pose?.received_at ??
    entry.last_received_at;

  // web에서 쓰기 쉬운 요약 형태(기존 Boat 타입과 유사)
  return {
    boat_id: boatId,
    received_at,
    ts_ms: beacon?.ts_ms ?? pose?.ts_ms ?? 0,
    seq: beacon?.seq ?? pose?.seq ?? 0,
    status: beacon?.status ?? "N/A",
    pos: pose?.pos ?? { x: 0, y: 0, z: 0 },
    cam_mjpeg_url: resources?.camera?.mjpeg_url ?? null,
  };
}

function isBoatStale(summary, now) {
  return now - summary.received_at > STALE_MS;
}

// ===== UDP ingest =====
const udp = dgram.createSocket("udp4");

udp.on("message", (buf) => {
  let msg;
  try {
    msg = JSON.parse(buf.toString("utf-8"));
  } catch {
    return;
  }

  const ok = validateAny(msg);
  if (!ok) {
    // 필요 시 디버깅
    // console.log("Invalid msg", validateAny.errors);
    return;
  }

  upsertMessage(msg);
});

udp.bind(UDP_PORT, () => {
  console.log(`UDP listening on ${UDP_PORT}`);
});

// ===== HTTP =====
const app = express();
app.use((_, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

// 보트 목록(요약)
app.get("/boats", (req, res) => {
  const now = Date.now();
  const list = Array.from(store.keys())
    .map((id) => getBoatSummary(id))
    .filter(Boolean)
    .map((s) => ({
      ...s,
      stale: isBoatStale(s, now),
    }))
    .sort((a, b) => b.received_at - a.received_at);

  res.json(list);
});

// 특정 보트 상세 snapshot(토픽별 최신값)
app.get("/boats/:boatId/state", (req, res) => {
  const { boatId } = req.params;
  const entry = store.get(boatId);
  if (!entry) return res.status(404).json({ error: "not found" });

  const topics = {};
  for (const [topic, v] of Object.entries(entry.topics)) {
    topics[topic] = {
      received_at: v.received_at,
      msg: v.msg,
    };
  }

  res.json({
    boat_id: boatId,
    last_received_at: entry.last_received_at,
    topics,
  });
});

// stale cleanup(선택): 메모리에서 오래된 보트 제거
setInterval(() => {
  const now = Date.now();
  for (const [boatId, entry] of store.entries()) {
    if (now - entry.last_received_at > 60_000) {
      store.delete(boatId);
    }
  }
}, 10_000);

app.listen(HTTP_PORT, () => {
  console.log(`HTTP server on http://localhost:${HTTP_PORT}`);
});
