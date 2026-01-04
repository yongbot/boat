// sim-boat/index.js
import dgram from "dgram";
import Ajv from "ajv";
import fs from "fs";
import path from "path";

const UDP_PORT = 41234;
const UDP_ADDR = "127.0.0.1";

// --- load schema ---
const schemaPath = path.resolve("../schemas/beacon.schema.json");
const beaconSchema = JSON.parse(fs.readFileSync(schemaPath, "utf-8"));

const ajv = new Ajv();
const validateBeacon = ajv.compile(beaconSchema);

// --- UDP socket ---
const socket = dgram.createSocket("udp4");
socket.bind(() => socket.setBroadcast(true));

let seq = 0;

setInterval(() => {
  const beacon = {
    boat_id: "sim-boat-001",
    ts_ms: Date.now(),
    pos: {
      x: Math.sin(seq / 10) * 10,
      y: Math.cos(seq / 10) * 10,
      z: 0,
    },
    seq,
    status: "IDLE",
  };

  if (!validateBeacon(beacon)) {
    console.error("Invalid beacon", validateBeacon.errors);
    return;
  }

  const buf = Buffer.from(JSON.stringify(beacon));
  socket.send(buf, 0, buf.length, UDP_PORT, UDP_ADDR);
  seq++;
}, 1000);
