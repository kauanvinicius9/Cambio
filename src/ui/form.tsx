import { useEffect, useState } from "react";
import type { WorldCurrency } from "../data/rates";
import type { ModalityIOF, SimulationDirection, SimulationParams } from "../core/types";
import { IofComparisonCard } from "../components/IofComparisonCard";

const priorityCodes = ["USD", "EUR", "GBP", "ARS", "CLP", "CAD", "JPY"];

export interface ConversorFormProps {
  currencies: WorldCurrency[];
  onChange: (params: SimulationParams) => void;
  ratesInBRL: Record<string, number>;
}

export function ConversorForm({ currencies, onChange, ratesInBRL }: ConversorFormProps) {
  const [direction, setDirection] = useState<SimulationDirection>("foreign_to_brl");
  const [currency, setCurrency] = useState<string>("USD");
  const [amountText, setAmountText] = useState<string>("1000");
  const [iofText, setIofText] = useState<string>("1.1");
  const [spreadText, setSpreadText] = useState<string>("2.0");
  const [feeText, setFeeText] = useState<string>("0");
  const [denominationText, setDenominationText] = useState<string>("10");
  const [modality, setModality]  = useState<ModalityIOF>("cash");

  // Limitações
  const maxAmount = 100_000_000;
  const maxSpread = 100;
  const maxFee = 1_000_000;
  const maxDenom = 100_000;

  // Corta valor acima do máximo
  const limitNumberText = (rawValue: string, max: number, min = 0) => {
    if (rawValue === "") return "";

    const parsed = parseFloat(rawValue);

    if (Number.isNaN(parsed)) return "";
    if (parsed > max) return String(max);
    if (parsed < min) return String(min);
    return rawValue;
  }
  
  const amount = Math.min(maxAmount, Math.max(0, parseFloat(amountText) || 0));
  const spread = Math.min(maxSpread, Math.max(0, parseFloat(spreadText) || 0));
  const fee = Math.min(maxFee, Math.max(0, parseFloat(feeText) || 0));
  const denomination = Math.min(maxDenom, Math.max(1, parseFloat(denominationText) || 10));
  const iof = parseFloat(iofText);
  const iofPercent = Number.isNaN(iof) ? 1.1 : iof;
  const paymentMethod = iofPercent === 1.1 
    ? "cash_money" 
    : "prepaid_card";
  
  const commercialCotation = ratesInBRL?.[currency] ?? 5.7637;

  const priority = currencies.filter(
    (currency) => priorityCodes.includes(currency.code)
  );

  const others = currencies.filter(
    (currency) => !priorityCodes.includes(currency.code)
  );

  useEffect(() => {
    onChange({ 
      currency, 
      amount, 
      direction, 
      paymentMethod, 
      exchangeHouseSpread: spread, 
      iofPercent, 
      operationalFeeBRL: fee, 
      banknoteDenomination: denomination
     });
  }, [
      currency, 
      amountText, 
      direction, 
      iofText, 
      spreadText, 
      onChange, 
      feeText, 
      denominationText
  ]);

  const amountLabel = direction === "foreign_to_brl" 
    ? `Valor em ${currency}` 
    : "Valor em Reais (BRL)";
    
  const isCash = parseFloat(iofText) === 1.1;

  return (
    <form className="form-grid" onSubmit={(e) => e.preventDefault()}>
      <div className="direction-toggle">
        <button 
          type="button" 
          id="dir-foreign-to-brl" 
          className={`dir-btn ${direction === "foreign_to_brl" ? "active" : ""}`} 
          onClick={() => setDirection("foreign_to_brl")}
        >
          Vender (Moeda → BRL)
        </button>

        <button 
          type="button" 
          id="dir-brl-to-foreign" className={`dir-btn ${direction === "brl_to_foreign" ? "active" : ""}`}
          onClick={() => setDirection("brl_to_foreign")}
        >
          Comprar (BRL → Moeda)
        </button>
      </div>

      <div className="input-group">
        <label htmlFor="amount-input" id="amount-label">{amountLabel}</label>
        <div className="amount-row">
          <input type="number" id="amount-input" value={amountText} min="1" step="any" required onChange={
            (event) => setAmountText(
              limitNumberText(event.target.value, maxAmount, 0)
            )
          }/>
          <select 
            id="currency-select" 
            aria-label="Selecionar moeda" 
            value={currency} 
            onChange={
              (event) => setCurrency(event.target.value)
            }>

            <optgroup label="Principais">
              {priority.map((currency) => (
                <option 
                  key={currency.code} 
                  value={currency.code}
                >
                  {currency.code} — {currency.name}
                </option>
              ))}
            </optgroup>

            <optgroup label="Todas as Moedas">
              {others.map((currency) => (
                <option
                  key={currency.code} 
                  value={currency.code}
                >
                  {currency.code} — {currency.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      <div className="settings-row">
        <div className="input-group">
          <label htmlFor="iof-select">Modalidade (IOF)</label>
          <select id="iof-select" value={iofText} onChange={
            (event) => setIofText(event.target.value)
          }>
            <option value="1.1">Espécie (1,1%)</option>
            <option value="3.5">Cartão / Pré-pago (3,5%)</option>
          </select>
        </div>

        <div className="input-group">
          <label htmlFor="spread-input">Spread Casa (%)</label>
          <input type="number" id="spread-input" value={spreadText} min="0" max={maxSpread} step="0.1" onChange={
            (event) => setSpreadText(limitNumberText(event.target.value, maxSpread, 0))
          }/>
        </div>

        <div className="input-group">
          <label htmlFor="fee-input">Tarifa Operacional (R$)</label>
          <input type="number" id="fee-input" value={feeText} min="0" max={maxFee} step="0.5" onChange={
            (event) => setFeeText(limitNumberText(event.target.value, maxFee, 0))
          }/>
        </div>

        {isCash && direction === "brl_to_foreign" && (
          <div className="input-group">
            <label htmlFor="denom-input">Múltiplo de cédula ({currency})</label>
            <input type="number" id="denom-input" value={denominationText} min="1" step="1" onChange={
              (event) => setDenominationText(limitNumberText(event.target.value, maxDenom, 0))
            } />
          </div>
        )}
      </div>

      <IofComparisonCard
        currency={currency}
        selectedModality={modality}
        onSelectModality={setModality}
        input={{ 
          valueBRL: amount,
          direction,
          commercialCotation,
          spreadPercent: spread / 100,
          operationalFee: fee,
          smallerSchedule: denomination
        }}/>
    </form>
  );
}