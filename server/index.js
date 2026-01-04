// server/index.js
import dgram from "dgram";
import express from "express";
import Ajv from "ajv";
import fs from "fs";
import path from "path";

const UDP_PORT = 41234;
const HTTP_PORT = 3000;

// --- load schema ---
const schemaPath = path.resolve("../schemas/beacon.schema.json");
const beaconSchema = JSON.parse(fs.readFileSync(schemaPath, "utf-8"));

const ajv = new Ajv();
const validateBeacon = ajv.compile(beaconSchema);

// --- boat registry ---
const boats = new Map(); // boat_id -> last beacon

// --- UDP server ---
const udp = dgram.createSocket("udp4");

udp.on("message", (msg) => {
  try {
    const data = JSON.parse(msg.toString());
    if (validateBeacon(data)) {
      boats.set(data.boat_id, {
        ...data,
        received_at: Date.now(),
      });
    }
  } catch (e) {
    // ignore invalid packets
  }
});

udp.bind(UDP_PORT, () => {
  udp.setBroadcast(true);
  console.log(`UDP listening on ${UDP_PORT}`);
});

// --- HTTP server ---
const app = express();

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

app.get("/boats", (_req, res) => {
  res.json(Array.from(boats.values()));
});

app.listen(HTTP_PORT, () => {
  console.log(`HTTP server on http://localhost:${HTTP_PORT}`);
});
