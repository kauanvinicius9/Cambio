import type { SimulationInput, ScenarioResult, ComparisonIOFResult, ModalityIOF } from "../core/types";

function buildModalityScenario(
  modality: ModalityIOF,
  label: string,
  rateIOF: number,
  isCash: boolean,
  params: {
    direction: "brl_to_foreign" | "foreign_to_brl";
    amount: number;
    commercialCotation: number;
    spreadPercent: number;
    operationalFee: number;
    smallerSchedule: number;
  },
): ScenarioResult {
  const {
    direction,
    amount,
    commercialCotation,
    spreadPercent,
    operationalFee,
    smallerSchedule,
  } = params;

  if (direction === "foreign_to_brl") {
    const effectiveCotation = Math.max(
      1e-8,
      commercialCotation * (1 - spreadPercent),
    );
    const grossBRL = amount * effectiveCotation;
    const appliedIOFBRL = grossBRL * rateIOF;
    const netBRL = Math.max(0, grossBRL - appliedIOFBRL - operationalFee);
    const costSpreadBRL = Math.abs(
      amount * (commercialCotation - effectiveCotation),
    );
    const vet = amount > 0 ? (grossBRL + operationalFee) / amount : 0;

    return {
      modality,
      label,
      rateIOF,
      commercialCotation,
      effectiveCotation,
      baseValueBRL: grossBRL,
      costSpreadBRL,
      appliedIOFBRL,
      operationalFeeBRL: operationalFee,
      foreignCurrencyValue: Number(netBRL.toFixed(2)),
      changeNotConvertedBRL: 0,
      vet,
    };
  }

  const effectiveCotation = commercialCotation * (1 + spreadPercent);
  const availableValueAfterFee = Math.max(0, amount - operationalFee);
  const grossBase = availableValueAfterFee / (1 + rateIOF);
  const rawForeign = effectiveCotation > 0 ? grossBase / effectiveCotation : 0;

  const foreignCurrencyValue = isCash 
    ? Math.floor((rawForeign + 1e-9) / Math.max(1, smallerSchedule)) * Math.max(1, smallerSchedule) 
    : Number(rawForeign.toFixed(2));

  const effectiveBase = foreignCurrencyValue * effectiveCotation;
  const appliedIOFBRL = effectiveBase * rateIOF;
  const costSpreadBRL = foreignCurrencyValue * (effectiveCotation - commercialCotation);
  const totalExpense = effectiveBase + appliedIOFBRL + (foreignCurrencyValue > 0 ? operationalFee : 0);
  const changeNotConvertedBRL = isCash ? Math.max(0, amount - totalExpense) : 0;
  const vet = foreignCurrencyValue > 0 ? totalExpense / foreignCurrencyValue : 0;

  return {
    modality,
    label,
    rateIOF,
    commercialCotation,
    effectiveCotation,
    baseValueBRL: effectiveBase,
    costSpreadBRL,
    appliedIOFBRL,
    operationalFeeBRL: operationalFee,
    foreignCurrencyValue,
    changeNotConvertedBRL,
    vet,
  };
}

export function iofCalculateComparison(
  input: SimulationInput,
): ComparisonIOFResult {
  const {
    valueBRL,
    commercialCotation,
    spreadPercent,
    operationalFee,
    smallerSchedule = 1,
    direction = "brl_to_foreign",
  } = input;

  const baseParams = {
    direction,
    amount: valueBRL,
    commercialCotation,
    spreadPercent,
    operationalFee,
    smallerSchedule,
  };

  const cash = buildModalityScenario( "cash", "Espécie (1,1%)", 0.011, true, baseParams );
  const card = buildModalityScenario( "card", "Cartão Pré-Pago (3,5%)", 0.035, false, baseParams );

  const IOFBRLdifference = card.appliedIOFBRL - cash.appliedIOFBRL;
  const vetDifference = card.vet - cash.vet;
  const receivedCurrencyDifference = cash.foreignCurrencyValue - card.foreignCurrencyValue;
  const vetPercentEconomy = card.vet > 0 ? (Math.abs(card.vet - cash.vet) / card.vet) * 100 : 0;
  const betterOption: ModalityIOF = direction === "foreign_to_brl"
      ? cash.foreignCurrencyValue >= card.foreignCurrencyValue
        ? "cash"
        : "card"
      : cash.vet <= card.vet
        ? "cash"
        : "card";

  const textAnalysis = generateDiagnosis(
    direction,
    cash,
    card,
    IOFBRLdifference,
    vetDifference,
    receivedCurrencyDifference,
    vetPercentEconomy,
  );

  return {
    cash,
    card,
    IOFBRLdifference,
    vetDifference,
    cashReceivedDifference: receivedCurrencyDifference,
    percentEconomyVET: vetPercentEconomy,
    betterOption,
    textAnalysis,
  };
}

function generateDiagnosis(
  direction: "brl_to_foreign" | "foreign_to_brl",
  cash: ScenarioResult,
  card: ScenarioResult,
  IOFBRLdifference: number,
  vetDifference: number,
  receivedCurrencyDifference: number,
  percentEconomyVET: number,
): string {
  if (direction === "foreign_to_brl") {
    const diffBRL = Math.abs(receivedCurrencyDifference).toFixed(2);
    const winner = cash.foreignCurrencyValue >= card.foreignCurrencyValue
        ? "Espécie (1,1%)"
        : "Cartão Pré-Pago (3,5%)";

    return `Na venda, ${winner} entrega R$ ${diffBRL} a mais líquido em reais em comparação à outra modalidade (diferença de IOF de R$ ${Math.abs(IOFBRLdifference).toFixed(2)}).`;
  }
  if (cash.foreignCurrencyValue === 0 && card.foreignCurrencyValue > 0) {
    return `O valor informado não atinge a cédula mínima em espécie. Nesse caso, o Cartão Pré-Pago (3,5%) é a única opção viável, convertendo ${card.foreignCurrencyValue.toFixed(2)} diretamente sem exigir múltiplo de notas.`;
  }

  const impactCentsPerUnit = (vetDifference * 100).toFixed(2);
  const textChange = cash.changeNotConvertedBRL > 0.05
      ? ` Vale notar que, em espécie, R$ ${cash.changeNotConvertedBRL.toFixed(2)} voltam como troco por conta do múltiplo de cédulas.`
      : "";

  return `A modalidade em Espécie (1,1%) oferece o menor VET (R$ ${cash.vet.toFixed(4)} contra R$ ${card.vet.toFixed(4)}), economizando ${impactCentsPerUnit} centavos por unidade adquirida (${percentEconomyVET.toFixed(2)}% mais eficiente). Mesmo pagando R$ ${Math.abs(IOFBRLdifference).toFixed(2)} a menos de IOF na espécie, você recebe ${receivedCurrencyDifference >= 0 ? `${receivedCurrencyDifference.toFixed(2)} a mais` : `${Math.abs(receivedCurrencyDifference).toFixed(2)} a menos`} na conversão final.${textChange}`;
}
