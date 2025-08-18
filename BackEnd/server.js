// const express = require("express");
// const cors = require("cors");
// const { Web3 } = require("web3");
// require("dotenv").config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// const senderPrivateKey = process.env.TestAcc_PRIVATE_KEY; // Replace with your sender's private key
// const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS; // Replace with your contract address
// const ABI = require("../Hardhat/artifacts/contracts/MessageStorage.sol/GroupChat.json").abi;

// const web3 = new Web3(process.env.SEPOLIA_URL);
// const contract = new web3.eth.Contract(ABI, CONTRACT_ADDRESS);


// app.post("/messages", async (req, res) => {
//   try {

//     const { senderPrivateKey, content } = req.body;

//     const account = web3.eth.accounts.privateKeyToAccount(senderPrivateKey);
//     web3.eth.accounts.wallet.add(account);

//     const tx = contract.methods.postMessage(content);
//     const gas = await tx.estimateGas({ from: account.address });

//     const receipt = await tx
//       .send({ from: account.address, gas })
//       .on("transactionHash", (hash) => console.log("Tx Hash:", hash));

//     res.json({ success: true, receipt });
//   } catch (e) {
//     res.status(500).json({ success: false, error: e.message });
//   }
// });


// // Only GET messages
// app.get("/messages", async (req, res) => {
//   try {
//     const count = await contract.methods.getMessageCount().call();
//     const messages = ["Hello", "Hi", "Hru ?", "Fine Thnx"];
//     for (let i = 0; i < count; i++) {
//       const msg = await contract.methods.messages(i).call();
//       messages.push({
//         sender: msg.sender,
//         content: msg.content,
//         timestamp: Number(msg.timestamp),
//       });
//     }
//     res.json(messages);
//   } catch (e) {
//     res.status(500).json({ success: false, error: e.message });
//   }
// });

// app.listen(3001, () => {
//   console.log("Server running on http://localhost:3001");
// });

// server.js
const express = require("express");
const cors = require("cors");
const http = require("http");
const WebSocket = require("ws");
const { ethers } = require("ethers");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// ---- In-memory history (use DB for production) ----
const MESSAGES = [];         // { sender, content, signature, timestamp }
const MAX_HISTORY = 200;

// ---- HTTP server + WS server on same port ----
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Broadcast helper
function broadcast(json) {
  const data = JSON.stringify(json);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(data);
  });
}

// Optional: basic ping/pong to keep connections alive
function heartbeat() { this.isAlive = true; }
wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", heartbeat);

  console.log("🔌 WS client connected");

  // Send recent history to the new client
  ws.send(JSON.stringify({ type: "history", payload: MESSAGES }));

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      // Expect: { type: "chat", payload: { sender, content, signature, timestamp } }
      if (msg?.type !== "chat" || !msg?.payload) return;

      const { sender, content, signature, timestamp } = msg.payload;

      // 1) Re-create the exact string the frontend signed (must match!)
      const toSign = [
        "GroupChat",
        `sender:${sender}`,
        `timestamp:${timestamp}`,
        `content:${content}`,
      ].join("\n");

      // 2) Verify signature
      const recovered = ethers.verifyMessage(toSign, signature);
      if (recovered.toLowerCase() !== sender.toLowerCase()) {
        console.log("❌ Invalid signature from", sender);
        ws.send(JSON.stringify({ type: "error", payload: "Invalid signature" }));
        return;
      }

      // (Optional) Basic replay protection: reject if timestamp is too old/far in future
      const now = Date.now();
      if (Math.abs(now - Number(timestamp)) > 5 * 60 * 1000) { // 5 minutes
        ws.send(JSON.stringify({ type: "error", payload: "Stale timestamp" }));
        return;
      }

      // 3) Accept + store + broadcast
      const stored = { sender, content, signature, timestamp: Number(timestamp) };
      MESSAGES.push(stored);
      if (MESSAGES.length > MAX_HISTORY) MESSAGES.shift();

      broadcast({ type: "chat", payload: stored });
    } catch (e) {
      console.error("WS message error:", e);
      ws.send(JSON.stringify({ type: "error", payload: "Malformed message" }));
    }
  });

  ws.on("close", () => console.log("❎ WS client disconnected"));
});

// Ping every 30s
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false; ws.ping();
  });
}, 30000);
wss.on("close", () => clearInterval(interval));

// --------- REST (optional) ----------
app.get("/messages", (_req, res) => res.json(MESSAGES)); // initial fetch fallback
app.post("/messages", (req, res) => {
  // same payload as WS path, useful for fallback/HTTP clients
  try {
    const { sender, content, signature, timestamp } = req.body || {};

    const toSign = [
      "GroupChat",
      `sender:${sender}`,
      `timestamp:${timestamp}`,
      `content:${content}`,
    ].join("\n");
    const recovered = ethers.verifyMessage(toSign, signature);
    if (recovered.toLowerCase() !== String(sender).toLowerCase())
      return res.status(400).json({ ok: false, error: "Invalid signature" });

    const stored = { sender, content, signature, timestamp: Number(timestamp) };
    MESSAGES.push(stored);
    if (MESSAGES.length > MAX_HISTORY) MESSAGES.shift();

    broadcast({ type: "chat", payload: stored });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// --------- START ----------
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 HTTP on http://localhost:${PORT}`);
  console.log(`🔌 WS   on ws://localhost:${PORT}`);
});