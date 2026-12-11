import type { SimulationParams, SimulationResult } from "./types";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const round4 = (n: number) => Math.round((n + Number.EPSILON) * 10000) / 10000;

export const maxSafeSimulationAmount = 1e12 
// Até 1 trilhão

function roundDownToDenomination(value: number, denomination: number): number {
    if (!denomination || denomination <= 0) return round2(value);
    return Math.floor((value + 1e-9) / denomination) * denomination;
}

/**
 * Cálculo universal de câmbio BRL <-> Qualquer moeda
 * @param params Parâmetros preenchidos pelo usuário
 * @param commercialRateBrlPerUnit Quantos reais BRL custa 1 unidade da moeda estrangeira
 */

export function calculateUniversalExchange( params: SimulationParams, commercialRateBrlPerUnit: number): SimulationResult {
    const { amount, direction, paymentMethod, exchangeHouseSpread, iofPercent, operationalFeeBRL = 0, banknoteDenomination = 10 } = params;
    const clampedAmount = Math.min(Math.max(amount, 0), maxSafeSimulationAmount);
    const safeFeeBRL = Math.max(0, operationalFeeBRL);

    // Na venda de moeda estrangeira, a  casa paga menos. Na compra da moeda estrangeira, a casa cobra mais
    const effectiveRateRaw = direction == "brl_to_foreign" 
        ? commercialRateBrlPerUnit * (1 + exchangeHouseSpread / 100) 
        : commercialRateBrlPerUnit * (1 - exchangeHouseSpread / 100);

    const safeEffectiveRate = Math.max(effectiveRateRaw, 1e-8);

    let sourceAmount: number;
    let rawTargetAmount: number;
    let targetAmount: number;
    let roundedCashAmount: number | undefined;
    let spreadAmountBRL: number;
    let iofAmountBRL: number;
    let totalBRL: number;

    if (direction === "foreign_to_brl") {
        sourceAmount = clampedAmount;

        // Informa a quantidade de moeda estrangeira que quer converter pra BRL
        const grossBRL = clampedAmount * safeEffectiveRate;
        iofAmountBRL = grossBRL * (iofPercent / 100);
        spreadAmountBRL = Math.abs(clampedAmount * (commercialRateBrlPerUnit - safeEffectiveRate));
        totalBRL = Math.max(0, grossBRL - iofAmountBRL - safeFeeBRL);
        rawTargetAmount = totalBRL;
        targetAmount = round2(rawTargetAmount);
    } else {
        // Informa valor total em BRL para comprar moeda estrangeira, desconta tarifa fixa operacional primeiro pra depois separar IOF embutido no montante
        const availableAfterFee = Math.max(0, clampedAmount - safeFeeBRL);
        const brlWithoutIof = availableAfterFee / (1 + iofPercent / 100);
        iofAmountBRL = Math.max(0,availableAfterFee - brlWithoutIof);

        rawTargetAmount = brlWithoutIof / safeEffectiveRate;
        spreadAmountBRL = Math.abs(rawTargetAmount * (safeEffectiveRate - commercialRateBrlPerUnit))

        if (paymentMethod === "cash_money") {
            const denom = Math.max(1, banknoteDenomination);
            roundedCashAmount = roundDownToDenomination(rawTargetAmount, denom);
            targetAmount = roundedCashAmount;
        } else {
            targetAmount = round2(rawTargetAmount);
        }

        totalBRL = clampedAmount;
        sourceAmount = clampedAmount;
    }

    const unitReference = direction === "foreign_to_brl" 
        ? Math.max(clampedAmount, 1e-8) 
        : Math.max(targetAmount, rawTargetAmount, 1e-8);
        
    const vetBRLPerUnit = direction === "foreign_to_brl" 
        ? totalBRL / unitReference 
        : totalBRL / unitReference;

    return {
        sourceAmount: round2(sourceAmount),
        targetAmount,
        rawTargetAmount: round2(rawTargetAmount),
        roundedCashAmount,
        denomidationUsed: paymentMethod === "cash_money" 
            ? Math.max(1, banknoteDenomination) 
            : undefined,
            
        commercialRate: round4(commercialRateBrlPerUnit),
        effectiveRate: round4(safeEffectiveRate),
        spreadAmountBLR: round2(spreadAmountBRL),
        iofAmountBRL: round2(iofAmountBRL),
        operationalFeeBRL: round2(safeFeeBRL),
        totalBRL: round2(totalBRL),
        vetBRLPerUnit: round4(vetBRLPerUnit),
    };
}

export function formatBRL(value: number, fractionDigits = 2): string {
    if (!Number.isFinite(value)) return "Valor muito alto";

    if (Math.abs(value) >= 1e12) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
            notation: "compact",
            compactDisplay: "short",
            maximumFractionDigits: 2,
        }).format(value);
    }

    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    }).format(value);
}