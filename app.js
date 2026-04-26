tailwind.config = {
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "on-tertiary-fixed": "#1c1b1b",
                "tertiary-fixed": "#e5e2e1",
                "surface-dim": "#131313",
                "secondary": "#c6c6c7",
                "tertiary": "#fefafa",
                "secondary-fixed-dim": "#c6c6c7",
                "on-surface": "#e2e2e2",
                "on-secondary-fixed-variant": "#454747",
                "on-primary-container": "#007139",
                "secondary-container": "#454747",
                "secondary-fixed": "#e2e2e2",
                "on-secondary": "#2f3131",
                "surface-tint": "#00e479",
                "surface-container-highest": "#353535",
                "surface-bright": "#393939",
                "on-tertiary-fixed-variant": "#474746",
                "on-primary-fixed-variant": "#005228",
                "tertiary-container": "#e1dedd",
                "primary-container": "#0cbbe7",
                "on-error-container": "#ffdad6",
                "on-background": "#e2e2e2",
                "inverse-primary": "#006d37",
                "surface-container-high": "#2a2a2a",
                "on-primary-fixed": "#00210c",
                "primary-fixed": "#60ff99",
                "on-tertiary-container": "#636261",
                "surface": "#131313",
                "on-error": "#690005",
                "inverse-surface": "#e2e2e2",
                "error": "#ffb4ab",
                "surface-variant": "#353535",
                "outline-variant": "#3b4b3d",
                "primary": "#f1ffef",
                "on-secondary-container": "#b4b5b5",
                "background": "#131313",
                "surface-container-lowest": "#0e0e0e",
                "inverse-on-surface": "#303030",
                "primary-fixed-dim": "#00e479",
                "outline": "#849585",
                "tertiary-fixed-dim": "#c8c6c5",
                "on-tertiary": "#313030",
                "surface-container-low": "#1b1b1b",
                "on-surface-variant": "#b9cbb9",
                "surface-container": "#1f1f1f",
                "on-secondary-fixed": "#1a1c1c",
                "error-container": "#93000a",
                "on-primary": "#003919"
            },
            borderRadius: {
                DEFAULT: "0px",
                lg: "0px",
                xl: "0px",
                full: "9999px"
            },
            fontFamily: {
                "label-mono": ["Space Grotesk"],
                "code-sm": ["Space Grotesk"],
                "headline-md": ["Space Grotesk"],
                "body-lg": ["Space Grotesk"],
                "headline-lg": ["Space Grotesk"],
                "headline-xl": ["Space Grotesk"],
                "body-md": ["Space Grotesk"]
            },
            fontSize: {
                "label-mono": ["14px", { lineHeight: "1.4", letterSpacing: "0.1em", fontWeight: "500" }],
                "code-sm": ["12px", { lineHeight: "1.4", fontWeight: "400" }],
                "headline-md": ["24px", { lineHeight: "1.2", fontWeight: "600" }],
                "body-lg": ["18px", { lineHeight: "1.6", fontWeight: "400" }],
                "headline-lg": ["32px", { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "700" }],
                "headline-xl": ["48px", { lineHeight: "1.1", letterSpacing: "-0.05em", fontWeight: "700" }],
                "body-md": ["16px", { lineHeight: "1.6", fontWeight: "400" }]
            }
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    const API_BASE = (() => {
        if (window.FX_ROUTER_API_BASE) {
            return String(window.FX_ROUTER_API_BASE).replace(/\/$/, "");
        }
        // Always point to the Node.js swap server (serves frontend + /swap endpoint)
        return "http://localhost:3000";
    })();
    const TRANSACTIONS_STORAGE_KEY = "fx-router-transactions";
    const TOKENS_CACHE_STORAGE_KEY = "fx-router-tokens-cache";
    const MAX_TRANSACTIONS = 20;
    const STATUS_POLL_INTERVAL_MS = 5000;
    const STATUS_POLL_MAX_ATTEMPTS = 60;
    const TERMINAL_IDLE_STATUS = "IDLE";
    const ARC_TESTNET = {
        chainId: 5042002,
        chainIdHex: "0x4cef52",
        chainName: "Arc Testnet",
        rpcUrl: "https://5042002.rpc.thirdweb.com",
        blockExplorerUrl: "https://testnet.arcscan.app/",
        nativeCurrency: {
            name: "USDC",
            symbol: "USDC",
            decimals: 18,
        },
    };

    const ARC_TESTNET_FALLBACK_TOKENS = [
        { symbol: "USDC" },
        { symbol: "EURC", address: "0x89b50855aa3be2f677cd6303cec089b5f319d72a" },
    ];

    const transactionsPanel = document.getElementById("transactions-panel");
    const transactionsDrawer = document.getElementById("transactions-drawer");
    const openTransactionsButtons = document.querySelectorAll("[data-open-transactions]");
    const closeTransactionsButton = document.getElementById("close-transactions-panel");
    const transactionsBackdrop = document.getElementById("transactions-backdrop");
    const desktopRouterLink = document.getElementById("desktop-router-link");
    const desktopTransactionsLink = document.getElementById("desktop-transactions-link");
    const mobileSwapLink = document.getElementById("mobile-swap-link");
    const mobileTransactionsLink = document.getElementById("mobile-transactions-link");
    const themeToggleButton = document.getElementById("theme-toggle");
    const themeToggleIcon = document.getElementById("theme-toggle-icon");
    const walletConnectButton = document.getElementById("wallet-connect-button");
    const walletStatusLine = document.getElementById("wallet-status-line");
    const walletTokensLine = document.getElementById("wallet-tokens-line");
    const fromTokenSelect = document.getElementById("from-token-select");
    const toTokenSelect = document.getElementById("to-token-select");
    const amountInput = document.getElementById("amount-input");
    const recipientInput = document.getElementById("recipient-input");
    const slippageInput = document.getElementById("slippage-input");
    const privateKeyInput = document.getElementById("private-key-input");
    const signedTxInput = document.getElementById("signed-tx-input");
    const quoteButton = document.getElementById("quote-button");
    const executeButton = document.getElementById("execute-button");
    const bestRouteValue = document.getElementById("best-route-value");
    const estimatedOutputValue = document.getElementById("estimated-output-value");
    const estimatedOutputToken = document.getElementById("estimated-output-token");
    const slippageMaxValue = document.getElementById("slippage-max-value");
    const statusValue = document.getElementById("status-value");
    const txHashValue = document.getElementById("tx-hash-value");
    const transactionsList = document.getElementById("transactions-list");
    const noTransactionsItem = document.getElementById("no-transactions-item");
    const maxAmountButton = document.getElementById("max-amount-button");
    const ethereumProvider = window.ethereum;

    let connectedWalletAddress = null;
    let latestQuote = null;
    let statusPollHandle = null;
    let statusPollAttempts = 0;
    let transactions = [];
    let trackedArcTokens = [];
    let walletHeldTokens = [];
    let walletOnArcTestnet = false;
    let walletTokensRequestSeq = 0;

    const parseJson = (value, fallback = null) => {
        if (!value) {
            return fallback;
        }

        try {
            return JSON.parse(value);
        } catch {
            return fallback;
        }
    };

    const loadTransactions = () => {
        const stored = parseJson(localStorage.getItem(TRANSACTIONS_STORAGE_KEY), []);
        return Array.isArray(stored) ? stored : [];
    };

    const normalizeTokenCatalog = (tokenItems) => {
        if (!Array.isArray(tokenItems)) {
            return [];
        }

        const bySymbol = new Map();
        tokenItems.forEach((token) => {
            const rawSymbol = token && typeof token.symbol === "string" ? token.symbol.trim() : "";
            if (!rawSymbol) {
                return;
            }

            const symbol = rawSymbol.toUpperCase();
            const existing = bySymbol.get(symbol);
            bySymbol.set(symbol, {
                symbol,
                address: token?.address || token?.token_address || token?.contract || token?.contract_address || existing?.address || null,
                decimals: Number.isFinite(Number(token?.decimals)) ? Number(token.decimals) : existing?.decimals,
            });
        });

        return Array.from(bySymbol.values()).sort((a, b) => a.symbol.localeCompare(b.symbol));
    };

    const loadCachedTokens = () => normalizeTokenCatalog(
        parseJson(localStorage.getItem(TOKENS_CACHE_STORAGE_KEY), ARC_TESTNET_FALLBACK_TOKENS),
    );

    const persistTokenCatalog = (tokens) => {
        localStorage.setItem(TOKENS_CACHE_STORAGE_KEY, JSON.stringify(normalizeTokenCatalog(tokens)));
    };

    const persistTransactions = () => {
        localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions.slice(0, MAX_TRANSACTIONS)));
    };

    const routeToDisplay = (route) => Array.isArray(route) && route.length ? route.join(" -> ") : "AWAITING_QUOTE";

    const renderTransactions = () => {
        if (!transactionsList || !noTransactionsItem) {
            return;
        }

        transactionsList.querySelectorAll("[data-transaction-item]").forEach((node) => node.remove());
        noTransactionsItem.classList.toggle("hidden", transactions.length > 0);

        transactions.forEach((tx) => {
            const card = document.createElement("article");
            card.setAttribute("data-transaction-item", "true");
            card.className = "transactions-item border border-zinc-700 p-4 bg-[#111111] space-y-1";
            card.innerHTML = `
                <p class="font-mono text-[11px] text-primary-container">${tx.route || "ROUTE_UNKNOWN"}</p>
                <p class="font-mono text-xs text-zinc-200 break-all">HASH: ${tx.tx_hash}</p>
                <p class="font-mono text-[11px] text-zinc-300">STATUS: ${String(tx.status || "pending").toUpperCase()}</p>
                <p class="font-mono text-[11px] text-zinc-400">TIME: ${tx.time}</p>
            `;
            transactionsList.appendChild(card);
        });
    };

    const updateStatus = (text) => {
        if (statusValue) {
            statusValue.textContent = String(text || TERMINAL_IDLE_STATUS).toUpperCase();
        }
    };

    const setButtonLoading = (button, isLoading) => {
        if (!button) {
            return;
        }

        button.disabled = isLoading;
        button.classList.toggle("opacity-60", isLoading);
    };

    const resetQuote = () => {
        latestQuote = null;
        if (bestRouteValue) {
            bestRouteValue.textContent = "AWAITING_QUOTE";
        }
        if (estimatedOutputValue) {
            estimatedOutputValue.innerHTML = "-- <span id=\"estimated-output-token\" class=\"text-sm font-normal text-zinc-200\">--</span>";
        }
        if (slippageMaxValue) {
            slippageMaxValue.textContent = "--";
        }
    };

    const apiRequest = async (path, options = {}) => {
        const response = await fetch(`${API_BASE}${path}`, {
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {}),
            },
            ...options,
        });

        const text = await response.text();
        const data = parseJson(text, text ? {} : null);

        if (!response.ok) {
            const errorDetail = data && typeof data === "object" ? (data.detail || JSON.stringify(data)) : text;
            throw new Error(errorDetail || `Request failed with ${response.status}`);
        }

        return data;
    };

    const populateTokenSelects = (tokenItems) => {
        if (!fromTokenSelect || !toTokenSelect) {
            return;
        }

        const allowedTokens = ["USDC", "EURC"];
        const filteredTokens = tokenItems.filter(t => allowedTokens.includes(t.symbol.toUpperCase()));

        const optionsMarkup = ['<option value="" disabled selected>SELECT</option>']
            .concat(filteredTokens.map((token) => `<option value="${token.symbol}">${token.symbol}</option>`))
            .join("");

        fromTokenSelect.innerHTML = optionsMarkup;
        toTokenSelect.innerHTML = optionsMarkup;

        const usdcToken = filteredTokens.find(t => t.symbol.toUpperCase() === "USDC");
        const eurcToken = filteredTokens.find(t => t.symbol.toUpperCase() === "EURC");

        if (usdcToken) {
            fromTokenSelect.value = usdcToken.symbol;
        } else if (filteredTokens.length > 0) {
            fromTokenSelect.selectedIndex = 1;
        }

        if (eurcToken) {
            toTokenSelect.value = eurcToken.symbol;
        } else if (filteredTokens.length > 1) {
            toTokenSelect.selectedIndex = 2;
        } else if (filteredTokens.length > 0) {
            toTokenSelect.selectedIndex = 1;
        }
    };

    const updateFromTokenSelectFromWallet = () => {
        if (!fromTokenSelect) {
            return;
        }

        const currentValue = fromTokenSelect.value;
        const walletSymbols = [];
        const seen = new Set();
        const allowedTokens = ["usdc", "eurc"];

        walletHeldTokens.forEach((token) => {
            const symbol = String(token?.symbol || "").trim();
            const key = symbol.toLowerCase();
            if (!symbol || seen.has(key) || !allowedTokens.includes(key)) {
                return;
            }
            seen.add(key);
            walletSymbols.push(symbol);
        });

        if (!walletSymbols.length) {
            const emptyLabel = !connectedWalletAddress
                ? "CONNECT_WALLET"
                : walletOnArcTestnet
                    ? "NO_BALANCE"
                    : "ARC_TESTNET_ONLY";

            fromTokenSelect.innerHTML = `<option value="" disabled selected>${emptyLabel}</option>`;
            fromTokenSelect.disabled = true;
            return;
        }

        const optionsMarkup = ['<option value="" disabled>SELECT</option>']
            .concat(walletSymbols.map((symbol) => `<option value="${symbol}">${symbol}</option>`))
            .join("");

        fromTokenSelect.innerHTML = optionsMarkup;
        fromTokenSelect.disabled = false;

        const selected = walletSymbols.find((symbol) => symbol.toLowerCase() === String(currentValue || "").toLowerCase()) || walletSymbols[0];
        fromTokenSelect.value = selected;
    };

    const buildTransactionEntry = (txHash, status, route) => ({
        tx_hash: txHash,
        status,
        route,
        time: new Date().toLocaleString(),
    });

    const upsertTransaction = (txHash, partial) => {
        const index = transactions.findIndex((entry) => entry.tx_hash === txHash);
        if (index === -1) {
            transactions.unshift(partial);
        } else {
            transactions[index] = { ...transactions[index], ...partial };
        }
        transactions = transactions.slice(0, MAX_TRANSACTIONS);
        persistTransactions();
        renderTransactions();
    };

    const stopStatusPolling = () => {
        if (statusPollHandle) {
            window.clearInterval(statusPollHandle);
            statusPollHandle = null;
        }
        statusPollAttempts = 0;
    };

    const startStatusPolling = (txHash) => {
        const terminalStatuses = new Set(["confirmed", "failed"]);
        stopStatusPolling();

        statusPollHandle = window.setInterval(async () => {
            statusPollAttempts += 1;
            try {
                const status = await apiRequest(`/status/${txHash}`);
                updateStatus(status.status || "pending");

                upsertTransaction(txHash, buildTransactionEntry(
                    txHash,
                    status.status || "pending",
                    latestQuote ? routeToDisplay(latestQuote.route) : "UNKNOWN",
                ));

                if (terminalStatuses.has(status.status) || statusPollAttempts >= STATUS_POLL_MAX_ATTEMPTS) {
                    stopStatusPolling();
                }
            } catch {
                if (statusPollAttempts >= STATUS_POLL_MAX_ATTEMPTS) {
                    stopStatusPolling();
                }
            }
        }, STATUS_POLL_INTERVAL_MS);
    };

    const validateSwapInputs = () => {
        if (!fromTokenSelect || !toTokenSelect || !amountInput) {
            throw new Error("SWAP_CONTROLS_NOT_READY");
        }

        const fromToken = fromTokenSelect.value;
        const toToken = toTokenSelect.value;
        const amount = amountInput.value.trim();

        if (!fromToken || !toToken) {
            throw new Error("Select FROM_TOKEN and TO_TOKEN");
        }
        if (fromToken === toToken) {
            throw new Error("FROM_TOKEN and TO_TOKEN must be different");
        }
        if (!amount || Number(amount) <= 0) {
            throw new Error("Enter a valid INPUT_AMOUNT");
        }

        return { fromToken, toToken, amount };
    };

    const currentSlippage = () => {
        if (!slippageInput) {
            return null;
        }

        const value = slippageInput.value.trim();
        if (!value) {
            return null;
        }
        const numeric = Number(value);
        if (!Number.isFinite(numeric) || numeric < 1 || numeric > 5000) {
            throw new Error("SLIPPAGE_BPS must be between 1 and 5000");
        }
        return Math.round(numeric);
    };

    const applyQuote = (quote, toToken) => {
        latestQuote = quote;
        if (bestRouteValue) {
            bestRouteValue.textContent = routeToDisplay(quote.route);
        }
        if (estimatedOutputValue) {
            estimatedOutputValue.innerHTML = `${quote.estimated_output} <span id=\"estimated-output-token\" class=\"text-sm font-normal text-zinc-200\">${toToken}</span>`;
        }
        if (slippageMaxValue) {
            slippageMaxValue.textContent = `${quote.min_out} ${toToken}`;
        }
    };

    const syncRecipientWithWallet = () => {
        // Feature disabled per user request
    };

    const formatWalletAddress = (address) => {
        if (!address || address.length < 10) {
            return address || "UNKNOWN";
        }

        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    };

    const updateWalletTokensLine = (text) => {
        if (walletTokensLine) {
            walletTokensLine.textContent = text;
        }
    };

    const swapLogLine1 = document.getElementById("swap-log-line-1");
    const swapLogLine2 = document.getElementById("swap-log-line-2");
    const swapLogLine3 = document.getElementById("swap-log-line-3");

    /** Update the three dedicated swap-log lines in the terminal panel */
    const updateSwapLog = (line1, line2, line3) => {
        if (swapLogLine1) swapLogLine1.textContent = line1 || "";
        if (swapLogLine2) swapLogLine2.textContent = line2 || "";
        if (swapLogLine3) swapLogLine3.textContent = line3 || "";
    };

    const parseAddressFromTokenConfig = (token) => {
        if (!token || typeof token !== "object") {
            return null;
        }

        const candidate = token.address || token.token_address || token.contract || token.contract_address;
        if (typeof candidate !== "string") {
            return null;
        }

        const value = candidate.trim();
        return /^0x[a-fA-F0-9]{40}$/.test(value) ? value : null;
    };

    const formatUnits = (value, decimals) => {
        const base = 10n ** BigInt(decimals);
        const whole = value / base;
        const fraction = value % base;

        if (fraction === 0n) {
            return whole.toString();
        }

        const fractionString = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
        return `${whole.toString()}.${fractionString}`;
    };

    const formatDisplayAmount = (rawValue, decimals) => {
        const asUnits = formatUnits(rawValue, decimals);
        const numeric = Number(asUnits);
        if (Number.isFinite(numeric)) {
            return numeric.toLocaleString(undefined, { maximumFractionDigits: 6 });
        }
        return asUnits;
    };

    const decodeAsciiHex = (hexValue) => {
        const hex = String(hexValue || "").replace(/^0x/, "");
        if (!hex) {
            return "";
        }

        let output = "";
        for (let i = 0; i < hex.length; i += 2) {
            const code = parseInt(hex.slice(i, i + 2), 16);
            if (Number.isNaN(code) || code === 0) {
                continue;
            }
            if (code >= 32 && code <= 126) {
                output += String.fromCharCode(code);
            }
        }
        return output;
    };

    const decodeSymbolResult = (hexValue) => {
        const hex = String(hexValue || "").replace(/^0x/, "");
        if (!hex) {
            return "";
        }

        if (hex.length === 64) {
            return decodeAsciiHex(hex).trim();
        }

        if (hex.length >= 128) {
            const lengthHex = hex.slice(64, 128);
            const length = Number.parseInt(lengthHex, 16);
            if (Number.isFinite(length) && length > 0) {
                const dataStart = 128;
                const dataEnd = dataStart + (length * 2);
                return decodeAsciiHex(hex.slice(dataStart, dataEnd)).trim();
            }
        }

        return decodeAsciiHex(hex).trim();
    };

    const buildBalanceOfCallData = (address) => {
        const normalized = String(address || "").toLowerCase().replace(/^0x/, "").padStart(64, "0");
        return `0x70a08231${normalized}`;
    };

    const callContract = async (to, data) => {
        const result = await ethereumProvider.request({
            method: "eth_call",
            params: [{ to, data }, "latest"],
        });
        return String(result || "0x0");
    };

    const fetchTokenHolding = async (walletAddress, tokenConfig) => {
        const tokenAddress = parseAddressFromTokenConfig(tokenConfig);
        if (!tokenAddress) {
            return null;
        }

        const balanceHex = await callContract(tokenAddress, buildBalanceOfCallData(walletAddress));
        const balanceRaw = BigInt(balanceHex);
        if (balanceRaw <= 0n) {
            return null;
        }

        const configuredDecimals = Number(tokenConfig?.decimals);
        const decimals = Number.isInteger(configuredDecimals) && configuredDecimals >= 0
            ? configuredDecimals
            : Number.parseInt(await callContract(tokenAddress, "0x313ce567"), 16);

        const configuredSymbol = typeof tokenConfig?.symbol === "string" ? tokenConfig.symbol.trim() : "";
        const symbol = configuredSymbol || decodeSymbolResult(await callContract(tokenAddress, "0x95d89b41")) || "TOKEN";
        const displayBalance = formatDisplayAmount(balanceRaw, decimals);

        return {
            symbol,
            displayLabel: `${symbol.toUpperCase()}: ${displayBalance}`,
            exactBalance: formatUnits(balanceRaw, decimals),
        };
    };

    const refreshWalletTokenHoldings = async () => {
        if (!walletTokensLine) {
            return;
        }

        if (!connectedWalletAddress || !ethereumProvider || typeof ethereumProvider.request !== "function") {
            walletOnArcTestnet = false;
            walletHeldTokens = [];
            updateWalletTokensLine("TOKENS: CONNECT_WALLET");
            updateFromTokenSelectFromWallet();
            return;
        }

        const requestId = ++walletTokensRequestSeq;
        updateWalletTokensLine("TOKENS: LOADING...");

        try {
            const chainId = await ethereumProvider.request({ method: "eth_chainId" });
            if (!isArcTestnetChainId(chainId)) {
                walletOnArcTestnet = false;
                walletHeldTokens = [];
                if (requestId === walletTokensRequestSeq) {
                    updateWalletTokensLine("TOKENS: ARC_TESTNET_ONLY");
                    updateFromTokenSelectFromWallet();
                }
                return;
            }

            walletOnArcTestnet = true;

            const holdings = [];
            const walletTokenItems = [];

            const nativeBalanceHex = await ethereumProvider.request({
                method: "eth_getBalance",
                params: [connectedWalletAddress, "latest"],
            });
            const nativeBalance = BigInt(String(nativeBalanceHex || "0x0"));
            if (nativeBalance > 0n) {
                const nativeSymbol = ARC_TESTNET.nativeCurrency.symbol;
                holdings.push(`${nativeSymbol.toUpperCase()}: ${formatDisplayAmount(nativeBalance, ARC_TESTNET.nativeCurrency.decimals)}`);
                walletTokenItems.push({ symbol: nativeSymbol, exactBalance: formatUnits(nativeBalance, ARC_TESTNET.nativeCurrency.decimals) });
            }

            const tokenResults = await Promise.all(
                trackedArcTokens.map(async (token) => {
                    try {
                        return await fetchTokenHolding(connectedWalletAddress, token);
                    } catch {
                        return null;
                    }
                }),
            );

            tokenResults.filter(Boolean).forEach((item) => {
                holdings.push(item.displayLabel);
                walletTokenItems.push({ symbol: item.symbol, exactBalance: item.exactBalance });
            });

            if (requestId === walletTokensRequestSeq) {
                walletHeldTokens = walletTokenItems;
                updateWalletTokensLine(holdings.length ? `TOKENS: ${holdings.join(" ")}` : "TOKENS: NONE_FOUND");
                updateFromTokenSelectFromWallet();
            }
        } catch {
            if (requestId === walletTokensRequestSeq) {
                walletOnArcTestnet = false;
                walletHeldTokens = [];
                updateWalletTokensLine("TOKENS: UNAVAILABLE");
                updateFromTokenSelectFromWallet();
            }
        }
    };

    const setWalletUI = (address) => {
        connectedWalletAddress = address || null;

        if (!walletConnectButton || !walletStatusLine) {
            return;
        }

        if (connectedWalletAddress) {
            walletConnectButton.textContent = formatWalletAddress(connectedWalletAddress).toUpperCase();
            walletConnectButton.title = connectedWalletAddress;
            walletStatusLine.textContent = `WALLET: CONNECTED (${formatWalletAddress(connectedWalletAddress)})`;
            walletConnectButton.classList.remove("bg-primary-container");
            walletConnectButton.classList.add("bg-white", "text-black");
            void refreshWalletTokenHoldings();
            return;
        }

        walletConnectButton.textContent = "CONNECT_WALLET";
        walletConnectButton.title = ethereumProvider ? "Connect an EVM wallet" : "Install a browser wallet like MetaMask";
        walletStatusLine.textContent = "WALLET: DISCONNECTED";
        walletConnectButton.classList.add("bg-primary-container", "text-black");
        walletConnectButton.classList.remove("bg-white");
        walletOnArcTestnet = false;
        walletHeldTokens = [];
        updateWalletTokensLine("TOKENS: CONNECT_WALLET");
        updateFromTokenSelectFromWallet();

        if (recipientInput && !recipientInput.value.trim()) {
            recipientInput.value = "";
        }
    };

    const isArcTestnetChainId = (chainId) =>
        String(chainId || "").toLowerCase() === ARC_TESTNET.chainIdHex;

    const ensureArcTestnetNetwork = async () => {
        if (!ethereumProvider || typeof ethereumProvider.request !== "function") {
            throw new Error("WALLET_PROVIDER_NOT_FOUND");
        }

        const currentChainId = await ethereumProvider.request({ method: "eth_chainId" });
        if (isArcTestnetChainId(currentChainId)) {
            return;
        }

        try {
            await ethereumProvider.request({
                method: "wallet_switchEthereumChain",
                params: [{ chainId: ARC_TESTNET.chainIdHex }],
            });
            return;
        } catch (switchError) {
            const unknownChainCode = 4902;
            if (switchError?.code !== unknownChainCode) {
                throw switchError;
            }
        }

        await ethereumProvider.request({
            method: "wallet_addEthereumChain",
            params: [{
                chainId: ARC_TESTNET.chainIdHex,
                chainName: ARC_TESTNET.chainName,
                rpcUrls: [ARC_TESTNET.rpcUrl],
                blockExplorerUrls: [ARC_TESTNET.blockExplorerUrl],
                nativeCurrency: ARC_TESTNET.nativeCurrency,
            }],
        });

        await ethereumProvider.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: ARC_TESTNET.chainIdHex }],
        });
    };

    const connectWallet = async () => {
        if (!ethereumProvider) {
            if (walletStatusLine) {
                walletStatusLine.textContent = "WALLET: DISCONNECTED";
            }
            return;
        }

        try {
            await ensureArcTestnetNetwork();
            const accounts = await ethereumProvider.request({ method: "eth_requestAccounts" });
            setWalletUI(accounts[0]);
            syncRecipientWithWallet();
        } catch (error) {
            if (walletStatusLine) {
                walletStatusLine.textContent = "WALLET: DISCONNECTED";
            }
        }
    };

    const disconnectWallet = () => {
        setWalletUI(null);
    };

    setWalletUI(null);

    if (ethereumProvider && typeof ethereumProvider.request === "function") {
        ethereumProvider.on?.("accountsChanged", (accounts) => {
            setWalletUI(accounts[0]);
            syncRecipientWithWallet();
        });

        ethereumProvider.on?.("chainChanged", () => {
            void refreshWalletTokenHoldings();
        });
    }

    const applyTheme = (theme) => {
        const isLight = theme === "light";
        document.documentElement.classList.toggle("light", isLight);
        document.documentElement.classList.toggle("dark", !isLight);
        if (themeToggleIcon) {
            themeToggleIcon.textContent = isLight ? "dark_mode" : "light_mode";
        }
        localStorage.setItem("fx-router-theme", theme);
    };

    const storedTheme = localStorage.getItem("fx-router-theme");
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    applyTheme(storedTheme || (prefersLight ? "light" : "dark"));

    themeToggleButton?.addEventListener("click", () => {
        const nextTheme = document.documentElement.classList.contains("light") ? "dark" : "light";
        applyTheme(nextTheme);
    });

    walletConnectButton?.addEventListener("click", () => {
        if (connectedWalletAddress) {
            disconnectWallet();
            return;
        }

        connectWallet();
    });

    const setTransactionsSelected = (isSelected) => {
        if (desktopTransactionsLink) {
            desktopTransactionsLink.classList.toggle("text-primary-container", isSelected);
            desktopTransactionsLink.classList.toggle("border-b-2", isSelected);
            desktopTransactionsLink.classList.toggle("border-primary-container", isSelected);
            desktopTransactionsLink.classList.toggle("pb-1", isSelected);
            desktopTransactionsLink.classList.toggle("text-zinc-200", !isSelected);
            desktopTransactionsLink.classList.toggle("px-2", !isSelected);
        }

        if (desktopRouterLink) {
            desktopRouterLink.classList.toggle("text-primary-container", !isSelected);
            desktopRouterLink.classList.toggle("border-b-2", !isSelected);
            desktopRouterLink.classList.toggle("border-primary-container", !isSelected);
            desktopRouterLink.classList.toggle("pb-1", !isSelected);
            desktopRouterLink.classList.toggle("text-zinc-200", isSelected);
            desktopRouterLink.classList.toggle("px-2", isSelected);
        }

        if (mobileTransactionsLink) {
            mobileTransactionsLink.classList.toggle("bg-primary-container", isSelected);
            mobileTransactionsLink.classList.toggle("text-black", isSelected);
            mobileTransactionsLink.classList.toggle("text-zinc-200", !isSelected);
        }

        if (mobileSwapLink) {
            mobileSwapLink.classList.toggle("bg-primary-container", !isSelected);
            mobileSwapLink.classList.toggle("text-black", !isSelected);
            mobileSwapLink.classList.toggle("text-zinc-200", isSelected);
        }
    };

    const openTransactionsPanel = () => {
        transactionsPanel?.classList.remove("history-panel-hidden");
        transactionsDrawer?.classList.remove("history-drawer-hidden");
        document.body.classList.add("overflow-hidden");
        setTransactionsSelected(true);
    };

    const closeTransactionsPanel = () => {
        transactionsPanel?.classList.add("history-panel-hidden");
        transactionsDrawer?.classList.add("history-drawer-hidden");
        document.body.classList.remove("overflow-hidden");
        setTransactionsSelected(false);
    };

    openTransactionsButtons.forEach((button) => {
        button.addEventListener("click", (event) => {
            event.preventDefault();
            openTransactionsPanel();
        });
    });

    closeTransactionsButton?.addEventListener("click", closeTransactionsPanel);
    transactionsBackdrop?.addEventListener("click", closeTransactionsPanel);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeTransactionsPanel();
        }
    });

    const initializeBackendBindings = async () => {
        try {
            updateStatus("connecting");
            await apiRequest("/health", { method: "GET" });
            // Server is up — load token catalog from fallback (USDC / EURC)
            trackedArcTokens = loadCachedTokens();
            populateTokenSelects(trackedArcTokens);
            updateFromTokenSelectFromWallet();
            void refreshWalletTokenHoldings();
            updateStatus("idle");
        } catch {
            // Server offline — still load UI from cache
            trackedArcTokens = loadCachedTokens();
            populateTokenSelects(trackedArcTokens);
            updateFromTokenSelectFromWallet();
            updateStatus("server_offline");
        }
    };

    [fromTokenSelect, toTokenSelect, amountInput, slippageInput].filter(Boolean).forEach((el) => {
        el.addEventListener("change", resetQuote);
    });
    amountInput?.addEventListener("input", resetQuote);

    maxAmountButton?.addEventListener("click", () => {
        if (!connectedWalletAddress) {
            updateStatus("wallet_disconnected");
            return;
        }

        const selectedToken = fromTokenSelect ? fromTokenSelect.value : null;
        if (!selectedToken) {
            updateStatus("no_token_selected");
            return;
        }

        const tokenData = walletHeldTokens.find(t => String(t.symbol).toLowerCase() === String(selectedToken).toLowerCase());

        if (tokenData && tokenData.exactBalance) {
            if (amountInput) {
                amountInput.value = tokenData.exactBalance;
                resetQuote();
            }
        } else {
            updateStatus("max_unavailable");
        }
    });

    quoteButton?.addEventListener("click", async () => {
        setButtonLoading(quoteButton, true);
        try {
            const { fromToken, toToken, amount } = validateSwapInputs();
            const slippage = currentSlippage();
            updateStatus("estimating_quote");

            // Local quote: USDC ↔ EURC are pegged 1:1 on Arc Testnet.
            // Apply slippage tolerance if provided.
            const slippageBps = slippage || 50; // default 0.5 %
            const estimated = parseFloat(amount);
            const minOut = estimated * (1 - slippageBps / 10000);

            const localQuote = {
                route: [fromToken, toToken],
                estimated_output: estimated.toFixed(6),
                min_out: minOut.toFixed(6),
            };

            applyQuote(localQuote, toToken);
            updateStatus("quote_ready");
        } catch (error) {
            updateStatus("quote_error");
            if (bestRouteValue) {
                bestRouteValue.textContent = String(error.message || "QUOTE_FAILED").toUpperCase();
            }
        } finally {
            setButtonLoading(quoteButton, false);
        }
    });

    executeButton?.addEventListener("click", async () => {
        setButtonLoading(executeButton, true);
        try {
            const { fromToken, toToken, amount } = validateSwapInputs();

            // Optional recipient — if empty, tokens stay in the server wallet
            const toAddress = recipientInput ? recipientInput.value.trim() : "";
            if (toAddress && !/^0x[0-9a-fA-F]{40}$/.test(toAddress)) {
                throw new Error("Invalid RECIPIENT_ADDRESS (must be a valid 0x Ethereum address)");
            }

            updateStatus("executing_swap");
            updateSwapLog("SWAP: PENDING...", null, null);

            const result = await apiRequest("/swap", {
                method: "POST",
                body: JSON.stringify({
                    token_in: fromToken,
                    token_out: toToken,
                    amount_in: amount,
                    to_address: toAddress || undefined,
                }),
            });

            const swapHash = result.swapTxHash || null;
            const sendHash = result.sendTxHash || null;
            const amountOut = result.amountOut || null;

            updateSwapLog(
                swapHash ? `SWAP: ${swapHash.slice(0, 12)}...` : "SWAP: CONFIRMED",
                sendHash ? `SEND: ${sendHash.slice(0, 12)}...` : (toAddress ? "SEND: CONFIRMED" : null),
                amountOut ? `OUT:  ${amountOut} ${toToken}` : null,
            );
            updateStatus("swap_confirmed");

            // Record in transaction history using the swap hash as primary ID
            const primaryHash = swapHash || `local-${Date.now()}`;
            upsertTransaction(
                primaryHash,
                buildTransactionEntry(
                    primaryHash,
                    "confirmed",
                    latestQuote ? routeToDisplay(latestQuote.route) : `${fromToken} -> ${toToken}`,
                ),
            );
        } catch (error) {
            updateStatus("swap_error");
            updateSwapLog(`ERR: ${String(error.message || "EXECUTION_FAILED").toUpperCase()}`, null, null);
            if (bestRouteValue) {
                bestRouteValue.textContent = String(error.message || "EXECUTION_FAILED").toUpperCase();
            }
        } finally {
            setButtonLoading(executeButton, false);
        }
    });

    transactions = loadTransactions();
    renderTransactions();
    syncRecipientWithWallet();
    initializeBackendBindings();
});
