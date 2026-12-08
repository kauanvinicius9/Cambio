# Technical Documentation - Cambio

## Overview

Câmbio is a mobile-first web application for simulating currency conversion, focusing on the Brazilian Real and international currencies. The system allows you to calculate the effective cost of foreign currency buying and selling operations by considering not only the real-time commercial quotation, but also practical charges in the Brazilian market: exchange house spread and IOF (Tax on Financial Operations) according to the payment method.

## Objectives

- **100% Client-Side Execution (JAMStack)**: Static architecture without dependency on a proprietary `backend`, ensuring low latency and free hosting via **GitHub Pages**;
- **Cost Transparency**: Detailed breakdown between commercial value, spread increase, taxation, and final effective rate;
- **Historical View**: Rendering of variation charts from the last 30 days in native `SVG`, avoiding heavy charting libraries.

## Tech Stack

| Layer | Tool | Function |
| :--- | :--- | :--- |
| User Interface | React + TypeScript | Componentization, typing, and state reactivity |
| Build & Bundler | Vite + NodeJS | Fast build, hot-reload, and production-optimized packaging |
| Styling | CSS3 | Monochrome design system with gold accents and theme support |
| Exchange Data | Frankfurter API | Fetching currency catalogs, daily quotes, and historical series |
| CI/CD & Hosting | GitHub Actions + GitHub Pages | Automated build and continuous publishing with every push to the branch |

## Integration

The application uses the **Frankfurter API**, an open service based on reference data published by the **European Central Bank**, without the need for an authentication key.

### Endpoints

1. **Supported Currency Catalog**
   - Request: `GET /currencies`
   - Usage: Populates the currency selector with `ISO 4217` codes and descriptive names, prioritizing currencies with higher liquidity at the top of the list.

2. **Current Quotes**
   - Request: `GET /latest?from=BRL`
   - Normalization: Since the API returns the amount in foreign currency per `1 BRL`, the module performs the mathematical inversion to obtain the unit price of the foreign currency in **Reais**:

$$
C_{\text{commercial}} = \frac{1}{R_{\text{BRL} \to X}}
$$

3. **30-Day Historical Series**
   - Request: `GET /{start_date}..{end_date}?from={CURRENCY}&to=BRL`
   - Usage: Feeds the `PriceHistoryChart` (`src/ui/charts.tsx`) component, calculating the minimum, maximum, and trend curve values of the period.

## Exchange Rate Calculation Engine

Financial calculation is performed synchronously and deterministically whenever the user changes any input parameter.

### Input Parameters

- `currency`: ISO code of the foreign currency;
- `amount`: Numeric value provided by the user;
- `direction`: Direction of operation:
  - `foreign_to_brl`: The user enters how much they want to buy in foreign currency and finds out the total to pay in BRL;
  - `brl_to_foreign`: The user enters how much they have in BRL and finds out how much they will receive in foreign currency;
- `paymentMethod`: Modality that defines the standard IOF rate (`cash_money` = $1.1\%$ for cash; `prepaid_card` = $3.5\%$ for card/prepaid);
- `exchangeHouseSpread`: Percentage margin applied by the financial institution on the commercial quotation (default: $2.0\%$);
- `iofPercent`: Percentage of tax levied on the operation.

## Applied Formulas

### Effective Quote with Spread

- Buying foreign currency (`BRL → Currency`): `Cotação Efetiva = Cotação Comercial x (1 + Spread / 100)`.
- Selling foreign currency (`Currency → BRL`): `Cotação Efetiva = Cotação Comercial x (1 - Spread / 100)`.

### Foreign Currency Purchase with Reais (`BRL → Moeda`)

Given a desired amount in foreign currency:

- **Amount after fixed fee**: `Valor Líquido = max(0, Valor BRL - Tarifa Fixa)`.
- **Base without IOF**: `Base sem IOF = Valor Líquido / (1 + IOF / 100)`.
- **IOF applied**: `IOF (BRL) Valor Líquido - Base sem IOF`.
- **Theorical value in the foreign currency**: `Valor Bruto Moeda = Base sem IOF / Cotação Efetiva`.
- **Cash rouding when applicable**: `Valor Entregue = floor(Valor Bruto Moeda / Múltiplo da Cédula) x Múltiplo da Cédula`. (If not cash: `Valor Entregue = Valor Bruto Moeda`).

### Foreign Currency Sale to Reais (`Moeda → BRL`)

Given the amount in the foreign currency:

- **Gross value in BRL**: `Bruto (BRL) = Qtd Moeda x Cotação Efetiva`.
- **IOF applied in BRL**: `IOF (BRL) = Bruto (BRL) x (IOF / 100)`.
- **Total net to receive in BRL**: `Total Recebido (BRL) = max(0, Bruto (BRL) - IOF (BRL) - Tarifa Fixa)`.

### Spread Cost and VET

- **Spread cost in BRL**: `Custo Spread (BRL) = | Cotação Efetiva - Cotação Comercial | x Quantidade de Referência`.
- **VET for 1 unit of foreign currency**: `VET = Total em BRL / Quantidade de Referência`.

## Design System and Graphic Visualization

### Tokens and Themes

The interface uses custom CSS variables applied to the `data-theme` attribute on the root element, persisting user preference via `localStorage`:

- **Dark Mode `[data-theme="dark"]`**: Matte black background (`#0C0C0C`), graphite cards (`#161616`), and metallic gold accents (`#D4AF37`);
- **Light Mode `:root`**: Soft gray background (`#F5F5F5`), white cards (`#FFFFFF`), and dark gold accents (`#B88B2A`).

## Local Environment and Deployment Pipeline

### Prerequisites and Local Execution

- **NodeJS**: v20+
- **Package manager**: npm

Install dependencies:

```powershell
npm install
```

Run development server

```powershell
npm run dev
```

Generating build of production and validating TypeScript typing

```powershell
npm run build
```

### Automation by GitHub Actions

Each `push` on the branch `main`:

1. The Ubuntu runner checks out the code and configures NodeJS 22 width dependecy caching `npm ci`;
2. Executes `npm run build`, generating the optimized static assets in `dist/`;
3. Packages the directory `dist/` by `actions/upload-pages-artifact` and publishes in the environment `github-pages` by `actions/deploy-pages`.

> [!NOTE]
**Note about asset routing**: When hosted in the default GitHub Pages subdirectory `https://<user>.github.io/<repository>/`, the property `base` in file `vite.config.ts` should reflect the exact repository name `base: "/<repository>/"`. In domains configured via DNS record `CNAME`, uses `base: "/"`.

--- 

- **IOF**: Tax on Financial Transactions. Only tax on the list. Charged by the federal government and goes straight to the IRS, not to the exchange house.

- **Commercial Quotation**: Base price of the currency or international financial market, without any margin or tax included.

- **Spread**: Profit / margin of the exchange house or the bank, on top of commercial quotation, sending or service, and not a government tax.

- **Operacional Rate**: Service fee charged by the institution, like a contract, shipping, or service fee, and not a government tax.

- **VET**: Total Effective Value (TEV). It is not an extra change, it is thr final result per unit of currency already adding everthing up: `Cotação + Spread + IOF + Tarifa`. The Central Bank requires institutions to show the TEV so the customer can actually compare how much each currency will really cost.

