// Import App Kit and its dependencies
import { AppKit } from "@circle-fin/app-kit";
import { createViemAdapterFromPrivateKey } from "@circle-fin/adapter-viem-v2";
import dotenv from "dotenv";
import { inspect } from "util";
import prompt from "prompt-sync";

dotenv.config();

// Initialize the SDK
const kit = new AppKit();
const promptSync = prompt();

// Contract addresses for tokens that are NOT supported as aliases by kit.send()
// the raw ERC-20 address).
const TOKEN_ADDRESSES: Record<string, string> = {
  EURC: "0x89b50855aa3be2f677cd6303cec089b5f319d72a",
  // Add more Arc Testnet token addresses here if needed
};

/** Return the kit.send() token value: alias if supported, contract address otherwise */
const resolveTokenForSend = (symbol: string): string => {
  const upper = symbol.toUpperCase();
  // kit.send() supports these as string aliases natively
  if (["USDC", "USDT", "NATIVE"].includes(upper)) return upper;
  // For everything else (e.g. EURC), use the contract address
  const addr = TOKEN_ADDRESSES[upper];
  if (!addr) throw new Error(`No contract address configured for token: ${upper}`);
  return addr;
};


const performSwap = async (
  tokenIn: string,
  tokenOut: string,
  amountIn: string,
  toAddress?: string
): Promise<void> => {
  try {
    const privateKey = process.env.PRIVATE_KEY ?? process.env.PRIVATEKEY;
    const rawKitKey = process.env.KIT_KEY ?? process.env.KITKEY;
    const kitKey =
      rawKitKey && rawKitKey.startsWith("KIT_KEY:")
        ? rawKitKey
        : rawKitKey && rawKitKey.split(":").length === 2
          ? `KIT_KEY:${rawKitKey}`
          : rawKitKey;

    if (!privateKey) {
      throw new Error("Missing PRIVATE_KEY (or PRIVATEKEY) in environment variables");
    }

    if (!kitKey) {
      throw new Error("Missing KIT_KEY (or KITKEY) in environment variables");
    }

    // Initialize the adapter
    const adapter = createViemAdapterFromPrivateKey({
      privateKey,
    });

    // Swap
    console.log(`---------------Starting Swap: ${amountIn} ${tokenIn} to ${tokenOut}---------------`);

    const swapResult = await kit.swap({
      from: { adapter, chain: "Arc_Testnet" },
      tokenIn,
      tokenOut,
      amountIn,
      config: { kitKey },
    });

    console.log("SWAP RESULT", inspect(swapResult, false, null, true));

    // Step 2: Forward output tokens to recipient (if specified)
    if (toAddress && swapResult.amountOut) {
      console.log(`\n---------------Forwarding ${swapResult.amountOut} ${tokenOut} → ${toAddress}---------------`);

      const tokenForSend = resolveTokenForSend(tokenOut);
      const sendResult = await kit.send({
        from: { adapter, chain: "Arc_Testnet" },
        to: toAddress,
        token: tokenForSend as `0x${string}`,
        amount: swapResult.amountOut,
      });

      console.log("SEND RESULT", inspect(sendResult, false, null, true));
    }
  } catch (err) {
    console.log("ERROR", inspect(err, false, null, true));
  }
};

// Main function to get user input and perform swap
const main = async (): Promise<void> => {
  console.log("Welcome to the Token Swap Program!");
  console.log("Available tokens: USDC, EURC, etc.");
  console.log("");

  try {
    const tokenIn = promptSync("Enter token to swap FROM (e.g., USDC, EURC): ").toUpperCase().trim();
    const tokenOut = promptSync("Enter token to swap TO (e.g., USDC, EURC): ").toUpperCase().trim();
    const amountInRaw = promptSync("Enter amount to swap (e.g., 1.00): ").trim();
    const toAddressRaw = promptSync("Enter recipient wallet address (optional, press Enter to skip): ").trim();

    // Validate inputs
    if (!tokenIn) {
      throw new Error("Token IN cannot be empty");
    }
    if (!tokenOut) {
      throw new Error("Token OUT cannot be empty");
    }
    if (!amountInRaw) {
      throw new Error("Amount cannot be empty");
    }

    // Validate amount is a valid number
    const amount = parseFloat(amountInRaw);
    if (isNaN(amount) || amount <= 0) {
      throw new Error("Amount must be a positive number");
    }

    // Validate recipient address if provided
    const toAddress = toAddressRaw || undefined;
    if (toAddress && !/^0x[0-9a-fA-F]{40}$/.test(toAddress)) {
      throw new Error("Invalid recipient wallet address (must be a valid 0x Ethereum address)");
    }

    if (toAddress) {
      console.log(`\nPerforming swap: ${amount} ${tokenIn} → ${tokenOut} to ${toAddress}`);
    } else {
      console.log(`\nPerforming swap: ${amount} ${tokenIn} → ${tokenOut}`);
    }
    console.log("");

    await performSwap(tokenIn, tokenOut, amountInRaw, toAddress);
  } catch (err) {
    console.error("Error:", err instanceof Error ? err.message : err);
  }
};

void main();