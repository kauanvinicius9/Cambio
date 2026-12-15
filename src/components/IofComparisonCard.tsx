import React, { useMemo } from "react";
import { iofCalculateComparison } from "../utils/exchangeComparison";
import type { SimulationInput, ModalityIOF } from "../core/types";

function formatForeignCurrency(
  value: number, currencyCode: string
): string {
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: currencyCode
    }).format(value);
  } catch {
    return `${currencyCode} ${value.toFixed(2)}`
  }
}

interface IOFComparisonCardProps {
  currency: string;
  input: SimulationInput;
  selectedModality: ModalityIOF;
  onSelectModality: (modality: ModalityIOF) => void;
}

const formatBRL = (
  value: number, decimals = 2
) => value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
});

export const IofComparisonCard: React.FC<IOFComparisonCardProps> = ({ 
  input, currency, selectedModality 
}) => {
  const result = useMemo(() => iofCalculateComparison(input), [input]);
  const { cash, card } = result;
  const isSelling = input.direction === "foreign_to_brl";

  const lines = [
    {
      indicator: `Cotação Comercial (1 ${currency})`,
      cash: formatBRL(cash.commercialCotation, 4),
      card: formatBRL(card.commercialCotation, 4),
      difference: "-",
      highlight: false,
    },
    {
      indicator: "Cotação Efetiva (c/ Spread)",
      cash: formatBRL(cash.effectiveCotation, 4),
      card: formatBRL(card.effectiveCotation, 4),
      difference: "-",
      highlight: false,
    },
    {
      indicator: "Custo do Spread",
      cash: formatBRL(cash.costSpreadBRL, 4),
      card: formatBRL(card.costSpreadBRL, 4),
      difference: formatBRL(card.costSpreadBRL - cash.costSpreadBRL, 2),
      highlight: false,
    },
    {
      indicator: "IOF Aplicado",
      cash: `${formatBRL(cash.appliedIOFBRL)} (1,1%)`,
      card: `${formatBRL(card.appliedIOFBRL)} (3,5%)`,
      difference: `+ ${formatBRL(result.IOFBRLdifference)}`,
      highlight: false,
    },
    {
      indicator: "Tarifa Operacional",
      cash: formatBRL(cash.operationalFeeBRL),
      card: formatBRL(card.operationalFeeBRL),
      difference: "R$ 0,00",
      highlight: false,
    },
    {
      indicator: "Valor Final Recebido",
      cash: isSelling 
        ? formatBRL(cash.foreignCurrencyValue) 
        : `${formatForeignCurrency(cash.foreignCurrencyValue, currency)} (cédulas)`,

      card: isSelling 
        ? formatBRL(card.foreignCurrencyValue) 
        : `${formatForeignCurrency(card.foreignCurrencyValue, currency)} (exato)`,

      difference: isSelling 
        ? `${result.cashReceivedDifference >= 0 
          ? "-" 
          : "+"} ${formatBRL(Math.abs(result.cashReceivedDifference))}` 

        : `${result.cashReceivedDifference >= 0 
          ? "-" 
          : "+"} ${formatForeignCurrency(
          Math.abs(result.cashReceivedDifference),
          currency
        )
      }`,
      highlight: false,
    },
    {
      indicator: `VET (Valor Efetivo Total / ${currency})`,
      cash: formatBRL(cash.vet, 4),
      card: formatBRL(card.vet, 4),
      difference: `+ ${formatBRL(result.vetDifference, 4)} / ${currency}`,
      highlight: true,
    },
  ];

  return (
    <section className="iof-comparison-card">
      <div className="iof-comparison-header">
        <div>
          <h3 className="iof-comparison-title">Comparativo de Modalidade IOF</h3>
          <p className="iof-comparison-subtitle">Simulação lado a lado entre papel-moeda e cartão pré-pago internacional.</p>
        </div>
      </div>

      <div className="iof-table-wrapper">
        <table className="iof-table">
          <thead>
            <tr>
              <th>Indicador</th>
              <th className={selectedModality === "cash" 
                ? "is-selected" 
                : ""
              }>Espécie (1,1%){result.betterOption === "cash" && (
                  <span className="iof-badge">Menor VET</span>
                )}
              </th>
              <th className={selectedModality === "card" 
                ? "is-selected" 
                : ""
              }>Cartão Pré-Pago (3,5%)</th>
              <th className="iof-th-diff">Impacto (Cartão vs. Espécie)</th>
            </tr>
          </thead>

          <tbody>
            {lines.map((line) => (
              <tr key={line.indicator} className={line.highlight ? "is-highlight" : ""}>
                <td className="iof-td-label">{line.indicator}</td>
                <td className="iof-td-mono">{line.cash}</td>
                <td className="iof-td-mono">{line.card}</td>
                <td className="iof-td-diff">{line.difference}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="iof-diagnosis-box">
        <div className="iof-diagnosis-header">
          <span className="iof-diagnosis-title">Análise de Custo-Benefício (Baseada no VET)</span>
          <span className="iof-diagnosis-economy">Economia: {result.percentEconomyVET.toFixed(2)}%</span>
        </div>

        <p className="iof-diagnosis-text">{result.textAnalysis}</p>
      </div>
    </section>
  );
};
