import fs from "node:fs";
import path from "node:path";
import dgram from "node:dgram";
import Ajv from "ajv";

const UDP_PORT = 41234;
const UDP_HOST = "255.255.255.255"; // 브로드캐스트
const BOAT_ID = "sim-boat-001";

// MJPEG URL은 “광고”만 한다(실제로는 라즈베리/젯슨이 제공할 수도 있음)
const CAM_MJPEG_URL = "http://192.168.0.50:8080/stream"; // 필요 시 수정/비워도 됨

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function makeAjvWithSchemas() {
  const ajv = new Ajv({
    strict: false,
    allErrors: true,
    validateSchema: false,
  });

  const root = path.resolve(process.cwd(), "..", "schemas");

  const header = loadJson(path.join(root, "common", "header.schema.json"));
  const vector3 = loadJson(path.join(root, "common", "vector3.schema.json"));

  const beacon = loadJson(path.join(root, "topics", "beacon.schema.json"));
  const pose = loadJson(path.join(root, "topics", "pose.schema.json"));
  const resources = loadJson(
    path.join(root, "topics", "resources.schema.json")
  );

  ajv.addSchema(header);
  ajv.addSchema(vector3);
  ajv.addSchema(beacon);
  ajv.addSchema(pose);
  ajv.addSchema(resources);

  return {
    vBeacon: ajv.getSchema("urn:boat:topic:beacon") ?? ajv.compile(beacon),
    vPose: ajv.getSchema("urn:boat:topic:pose") ?? ajv.compile(pose),
    vResources:
      ajv.getSchema("urn:boat:topic:resources") ?? ajv.compile(resources),
  };
}

const { vBeacon, vPose, vResources } = makeAjvWithSchemas();

const sock = dgram.createSocket("udp4");
sock.bind(() => {
  sock.setBroadcast(true);
  console.log("sim-boat UDP broadcast ready");
});

let seq = 0;
let x = 0;
let y = 0;

function nowMs() {
  return Date.now();
}

function send(obj) {
  const buf = Buffer.from(JSON.stringify(obj), "utf-8");
  sock.send(buf, UDP_PORT, UDP_HOST);
}

function buildBeacon() {
  return {
    boat_id: BOAT_ID,
    ts_ms: nowMs(),
    seq: seq++,
    topic: "beacon",
    status: "IDLE",
  };
}

function buildPose() {
  // 간단히 랜덤 워크
  x += (Math.random() - 0.5) * 0.8;
  y += (Math.random() - 0.5) * 0.8;

  return {
    boat_id: BOAT_ID,
    ts_ms: nowMs(),
    seq: seq++,
    topic: "pose",
    pos: { x, y, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    heading_deg: 0,
  };
}

function buildResources() {
  // 카메라가 없으면 camera 자체를 빼도 됨(선택 필드)
  return {
    boat_id: BOAT_ID,
    ts_ms: nowMs(),
    seq: seq++,
    topic: "resources",
    camera: CAM_MJPEG_URL ? { mjpeg_url: CAM_MJPEG_URL } : undefined,
  };
}

// 주기 분리(예시)
setInterval(() => {
  const m = buildBeacon();
  if (!vBeacon(m)) return;
  send(m);
}, 1000);

setInterval(() => {
  const m = buildPose();
  if (!vPose(m)) return;
  send(m);
}, 200);

setInterval(() => {
  const m = buildResources();
  if (!vResources(m)) return;
  send(m);
}, 5000);
