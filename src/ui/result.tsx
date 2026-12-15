import type { SimulationResult, SimulationDirection } from "../core/types";
import { useAnimatedNumber } from "../hooks/useAnimatedNumber";

const formatBRL = (val: number, decimals = 2) => val.toLocaleString("pt-BR", { 
    style: "currency", currency: "BRL", minimumFractionDigits: decimals, maximumFractionDigits: decimals 
});

const formatForeign  = (val: number, code: string) => val.toLocaleString("pt-BR", { 
    minimumFractionDigits: 2, maximumFractionDigits: 2 
}) + ` ${code}`;

export interface ResultViewProps {
    result: SimulationResult,
    currencyCode: string,
    direction: SimulationDirection
}

export function ResultView({ result, currencyCode, direction }: ResultViewProps) {
    const isSellingForeign = direction === "foreign_to_brl";

    // Valores animados
    const animatedTotal = useAnimatedNumber(
        isSellingForeign ? result.totalBRL : result.targetAmount
    )

    const animatedCommercialRate = useAnimatedNumber(result.commercialRate);
    const animatedEffectiveRate = useAnimatedNumber(result.effectiveRate);
    const animatedSpread = useAnimatedNumber(result.spreadAmountBLR);
    const animatedIOF = useAnimatedNumber(result.iofAmountBRL);
    const animatedFee = useAnimatedNumber(result.operationalFeeBRL);
    const animatedVET = useAnimatedNumber(result.vetBRLPerUnit);

    const mainLabel = isSellingForeign 
        ? `Você recebe aproximadamente (venda de ${formatForeign(result.sourceAmount, currencyCode)}).` 
        : "Você recebe aproximadamente."
        
    const mainValue = isSellingForeign ? formatBRL(animatedTotal) : formatForeign(animatedTotal, currencyCode);
    const hasCashRounding = !isSellingForeign && result.roundedCashAmount !== undefined && Math.abs(
        result.rawTargetAmount - result.roundedCashAmount
    ) > 0.001;

    return (
        <section className="card result-card">
            <div className="result-main">
                <div className="result-label">{mainLabel}</div>
                <div className="result-value">{mainValue}</div>
                {hasCashRounding && (
                    <p className="subtitle" style={{ marginTop: 4}}>
                        Valor exato antes das cédulas: {formatForeign(result.rawTargetAmount, currencyCode)} (múltiplos de {result.denomidationUsed} {currencyCode}).
                    </p>
                )}
            </div>

            <div className="result-breakdown">
                <div className="breakdown-row">
                    <span>Cotação Comercial (1 {currencyCode})</span>
                    <strong>{formatBRL(animatedCommercialRate, 4)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>Cotação Efetiva (c/ Spread)</span>
                    <strong>{formatBRL(animatedEffectiveRate, 4)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>VET (Valor Efetivo Total / {currencyCode})</span>
                    <strong>{formatBRL(animatedVET, 4)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>Custo do Spread</span>
                    <strong>{formatBRL(animatedSpread, 4)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>IOF Aplicado</span>
                    <strong>{formatBRL(animatedIOF, 2)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>Tarifa Operacional</span>
                    <strong>{formatBRL(animatedFee, 2)}</strong>
                </div>
            </div>
        </section>
    )
}