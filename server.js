// server.js — FX_Router local swap server

import { createServer } from "http";
import { readFileSync, existsSync } from "fs";
import { extname, join, resolve } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { AppKit } from "@circle-fin/app-kit";
import { createViemAdapterFromPrivateKey } from "@circle-fin/adapter-viem-v2";
import { inspect } from "util";
import { config as dotenvConfig } from "dotenv";

dotenvConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PORT = 3000;

// Token address registry (mirrors swap.ts)
const TOKEN_ADDRESSES = {
  EURC: "0x89b50855aa3be2f677cd6303cec089b5f319d72a",
};

/** Return alias if supported by kit.send(); otherwise the ERC-20 contract address */
const resolveTokenForSend = (symbol) => {
  const upper = symbol.toUpperCase();
  if (["USDC", "USDT", "NATIVE"].includes(upper)) return upper;
  const addr = TOKEN_ADDRESSES[upper];
  if (!addr) throw new Error(`No contract address configured for token: ${upper}`);
  return addr;
};

// Core swap logic (mirrors performSwap in swap.ts)
const performSwap = async ({ privateKey, kitKey, tokenIn, tokenOut, amountIn, toAddress }) => {
  const kit = new AppKit();

  const normalizedKey =
    kitKey && kitKey.startsWith("KIT_KEY:")
      ? kitKey
      : kitKey && kitKey.split(":").length === 2
        ? `KIT_KEY:${kitKey}`
        : kitKey;

  const adapter = createViemAdapterFromPrivateKey({ privateKey });

  // Step 1: Swap
  console.log(`[SWAP] ${amountIn} ${tokenIn} → ${tokenOut}${toAddress ? ` → ${toAddress}` : ""}`);

  const swapResult = await kit.swap({
    from: { adapter, chain: "Arc_Testnet" },
    tokenIn,
    tokenOut,
    amountIn,
    config: { kitKey: normalizedKey },
  });

  console.log("[SWAP RESULT]", inspect(swapResult, false, null, true));

  const swapTxHash = swapResult?.transactionHash || swapResult?.hash || null;

  // Step 2: Forward to recipient if specified
  let sendTxHash = null;
  if (toAddress && swapResult?.amountOut) {
    console.log(`[SEND] Forwarding ${swapResult.amountOut} ${tokenOut} → ${toAddress}`);
    const tokenForSend = resolveTokenForSend(tokenOut);
    const sendResult = await kit.send({
      from: { adapter, chain: "Arc_Testnet" },
      to: toAddress,
      token: tokenForSend,
      amount: swapResult.amountOut,
    });
    console.log("[SEND RESULT]", inspect(sendResult, false, null, true));
    sendTxHash = sendResult?.transactionHash || sendResult?.hash || null;
  }

  return {
    swapTxHash,
    sendTxHash,
    amountOut: swapResult?.amountOut || null,
    tokenOut,
  };
};

// MIME types for static files
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js":   "application/javascript; charset=utf-8",
  ".css":  "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png":  "image/png",
  ".svg":  "image/svg+xml",
  ".ico":  "image/x-icon",
};

// HTTP server
const server = createServer(async (req, res) => {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // POST /swap
  if (req.method === "POST" && url.pathname === "/swap") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", async () => {
      try {
        const payload = JSON.parse(body);
        const {
          token_in,
          token_out,
          amount_in,
          to_address,
          private_key,
          kit_key,
        } = payload;

        // Resolve credentials: prefer request body, fall back to .env
        const resolvedPrivateKey = private_key || process.env.PRIVATE_KEY || process.env.PRIVATEKEY;
        const resolvedKitKey = kit_key || process.env.KIT_KEY || process.env.KITKEY;

        if (!resolvedPrivateKey) throw new Error("PRIVATE_KEY not configured");
        if (!resolvedKitKey) throw new Error("KIT_KEY not configured");
        if (!token_in) throw new Error("token_in is required");
        if (!token_out) throw new Error("token_out is required");
        if (!amount_in || Number(amount_in) <= 0) throw new Error("amount_in must be a positive number");
        if (token_in.toUpperCase() === token_out.toUpperCase()) throw new Error("token_in and token_out must differ");

        // Validate optional recipient address
        if (to_address && !/^0x[0-9a-fA-F]{40}$/.test(to_address)) {
          throw new Error("Invalid to_address (must be 0x Ethereum address)");
        }

        const result = await performSwap({
          privateKey: resolvedPrivateKey,
          kitKey: resolvedKitKey,
          tokenIn: token_in.toUpperCase(),
          tokenOut: token_out.toUpperCase(),
          amountIn: amount_in,
          toAddress: to_address || null,
        });

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, ...result }));
      } catch (err) {
        console.error("[/swap ERROR]", err?.message || err);
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err?.message || String(err) }));
      }
    });
    return;
  }

  // GET /health
  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, status: "online" }));
    return;
  }

  // Static file serving
  let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  const fullPath = resolve(join(__dirname, filePath));

  // Security: only serve files within project dir
  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (existsSync(fullPath)) {
    const ext = extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    try {
      const content = readFileSync(fullPath);
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    } catch {
      res.writeHead(500);
      res.end("Internal Server Error");
    }
  } else {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.log(`\n┌──────────────────────────────────────────┐`);
  console.log(`│  FX_ROUTER server running on             │`);
  console.log(`│  http://localhost:${PORT}                   │`);
  console.log(`│                                          │`);
  console.log(`│  Endpoints:                              │`);
  console.log(`│    GET  /health  — liveness check        │`);
  console.log(`│    POST /swap    — execute swap          │`);
  console.log(`│    GET  /*       — static files          │`);
  console.log(`└──────────────────────────────────────────┘\n`);
});
