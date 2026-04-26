# FX Router

FX Router is a dapp designed for executing token swaps on the Arc Testnet. It provides a sleek, modern UI for swapping tokens (like USDC and EURC) and optionally forwarding the swapped tokens to a specific recipient address in a single seamless flow.

## Features

- **Intuitive Web Interface:** A premium, dark-mode first terminal interface for managing your swaps.
- **Cross-Wallet Swaps:** Automatically forward your swapped tokens to an alternate recipient wallet.
- **Local API Server:** A lightweight Node.js server (`server.js`) that safely wraps the Circle AppKit SDK, keeping your credentials secure and off the browser.
- **Transaction History:** Persistent history of all your recent swaps and routing paths.
- **Live Status Console:** Real-time updates on swap execution and transaction hashes.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- A `.env` file containing your credentials:

```env
PRIVATE_KEY=your_wallet_private_key_here
KIT_KEY=your_circle_kit_key_here
```

## Installation

1. Clone or download the repository.
2. Install the dependencies:
   ```bash
   npm install
   ```

### Running the CLI Tool

If you prefer to perform swaps directly from the command line without the web interface, you can run the original CLI script:

```bash
npm run swap
```