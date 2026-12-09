# Checkout and Apple Pay presentation

[Wiki](README.md) · [Demo engine](demo-engine.md#embeds-and-custom-sheets)

This document describes the renderer's visual checkout surface. It does not describe a payment processing API or a charge workflow.

A checkout app card supplies a URL and `app:"checkout"`. The [configuration helper](../src/renderers/ios/app-card/config.ts) requires that URL's origin in `NEXT_PUBLIC_PHOTON_CHECKOUT_ORIGINS`, appends `presentation=visual` and the exact parent origin, and rejects invalid URLs/origins. The checkout must independently permit that parent.

[AppCardLayer](../src/renderers/ios/app-card/AppCardLayer.tsx) hosts the embed and coordinates the [Apple Pay bridge](../src/renderers/ios/apple-pay/bridge.ts) and [presentation controller](../src/renderers/ios/apple-pay/controller.ts). The recreated [overlay](../src/renderers/ios/apple-pay/ApplePayOverlay.tsx) uses repository-owned card assets and motion; it is not the native system payment sheet.

The local [visual checkout utility](../src/checkouts/visual-checkout.ts) and Sunday examples are inherited presentation code, not separately registered Next.js routes. Their standalone HTML/build hosts from the original studio are not automatically installed here.

When changing this surface, preserve origin checks and the visual presentation mode, inspect cancel/close/replay restoration, and verify the export separately. A visual confirmation or provider-looking receipt is not evidence of a financial transaction.
