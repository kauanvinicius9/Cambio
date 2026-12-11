export type SimulationDirection = "brl_to_foreign" | "foreign_to_brl";
export type PaymentMethod = "cash_money" | "prepaid_card" | "credit_card";
export type ModalityIOF = "cash" | "card";

export interface CurrencyInfo {
    code: string;
    name: string;
}

export interface SimulationParams {
    currency: string;
    amount: number;
    direction: SimulationDirection;
    paymentMethod: PaymentMethod;
    exchangeHouseSpread: number;
    iofPercent: number;
    operationalFeeBRL: number;
    banknoteDenomination?: number;
}

export interface SimulationResult {
    sourceAmount: number;
    targetAmount: number;
    rawTargetAmount: number;
    roundedCashAmount?: number;
    denomidationUsed?: number;
    commercialRate: number;
    effectiveRate: number;
    spreadAmountBLR: number;
    iofAmountBRL: number;
    operationalFeeBRL: number;
    totalBRL: number;
    vetBRLPerUnit: number;
}

// Comparações
export interface SimulationInput {
    valueBRL: number;
    commercialCotation: number;
    spreadPercent: number;
    operationalFee: number;
    smallerSchedule?: number;
    direction?: SimulationDirection;
}

export interface ScenarioResult {
    modality: ModalityIOF;
    label: string;
    rateIOF: number;
    commercialCotation: number;
    effectiveCotation: number;
    baseValueBRL: number;
    costSpreadBRL: number;
    appliedIOFBRL: number;
    operationalFeeBRL: number;
    foreignCurrencyValue: number;
    changeNotConvertedBRL: number;
    vet: number;
}

export interface ComparisonIOFResult {
    cash: ScenarioResult;
    card: ScenarioResult;
    IOFBRLdifference: number;
    vetDifference: number;
    cashReceivedDifference: number;
    percentEconomyVET: number;
    betterOption: ModalityIOF;
    textAnalysis: string;
}