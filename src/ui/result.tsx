import type { SimulationResult, SimulationDirection } from "../core/types";
import { useAnimatedNumber } from "../hooks/useAnimatedNumber";

const formatBRL = (val: number) => val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const formatForeign  = (val: number, code: string) => val.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
}) + ` ${code}`;

export interface ResultViewProps {
    result: SimulationResult,
    currencyCode: string,
    direction: SimulationDirection
}

export function ResultView({ result, currencyCode, direction }: ResultViewProps) {
    const isBuyingForeign = direction === "foreign_to_brl";

    // Valores animados
    const animatedTotal = useAnimatedNumber(
        isBuyingForeign ? result.totalBRL : result.targetAmount
    )

    const animatedCommercialRate = useAnimatedNumber(result.commercialRate);
    const animatedEffectiveRate = useAnimatedNumber(result.effectiveRate);
    const animatedSpread = useAnimatedNumber(result.spreadAmountBLR);
    const animatedIOF = useAnimatedNumber(result.iofAmountBRL);

    const mainLabel = isBuyingForeign ? `Total a pagar por ${formatForeign(result.sourceAmount, currencyCode)}` : `Você recebe aproximadamente`;
    const mainValue = isBuyingForeign ? formatBRL(animatedTotal) : formatForeign(animatedTotal, currencyCode);

    return (
        <section className="card result-card">
            <div className="result-main">
                <div className="result-label">{mainLabel}</div>
                <div className="result-value">{mainValue}</div>
            </div>

            <div className="result-breakdown">
                <div className="breakdown-row">
                    <span>Cotação Comercial (1 {currencyCode})</span>
                    <strong>{formatBRL(animatedCommercialRate)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>Cotação Efetiva (c/ Spread)</span>
                    <strong>{formatBRL(animatedEffectiveRate)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>Custo do Spread</span>
                    <strong>{formatBRL(animatedSpread)}</strong>
                </div>

                <div className="breakdown-row">
                    <span>IOF Aplicado</span>
                    <strong>{formatBRL(animatedIOF)}</strong>
                </div>
            </div>
        </section>
    )
}