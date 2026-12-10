import type { SimulationInput, ScenarioResult, ComparisonIOFResult, ModalityIOF } from "../core/types";

export function iofCalculateComparison(input: SimulationInput): ComparisonIOFResult {
    const { valueBRL, commercialCotation, spreadPercent, operationalFee, smallerSchedule = 1 } = input;

    const effectiveCotation = commercialCotation * (1 + spreadPercent);
    const availableValueAfterFee = Math.max(0, valueBRL - operationalFee);

    // Cálculo para espécie
    const cashRate = 0.011;
    const cashGrossBase = availableValueAfterFee / (1 + cashRate);
    const grossCashUSD = cashGrossBase / effectiveCotation;

    // Arredonda pra baixo com a menor cédula disponível
    const cashUSD = Math.floor(grossCashUSD / smallerSchedule) * smallerSchedule;
    const cashEffectiveBase = cashUSD * effectiveCotation;
    const cashIOF = cashEffectiveBase * cashRate;
    const cashSpread = cashUSD * (effectiveCotation - commercialCotation);
    const totalCashExpense = cashEffectiveBase + cashIOF + (cashUSD > 0 ? operationalFee : 0);
    const cashChange = Math.max(0, valueBRL - totalCashExpense);
    const cashVET = cashUSD > 0 ? totalCashExpense / cashUSD : 0;

    // Cálculo pra cartão pré-pago
    const cardRate = 0.035;
    const cardEffectiveBase = availableValueAfterFee / (1 + cardRate);
    const cardUSD = Number((cardEffectiveBase / effectiveCotation).toFixed(2)) ;
    const cardFinalBase = cardUSD * effectiveCotation;
    const cardIOF = cardFinalBase * cardRate;
    const cardSpread = cardUSD * (effectiveCotation - commercialCotation);
    const totalCardExpense = cardFinalBase + cardIOF + (cardUSD > 0 ? operationalFee : 0);
    const cardVET = cardUSD > 0 ? totalCardExpense / cardUSD : 0;

    const cash: ScenarioResult = {
        modality: "cash",
        label: "Espécie (1,1%)",
        rateIOF: cashRate,
        commercialCotation,
        effectiveCotation,
        baseValueBRL: cashEffectiveBase,
        costSpreadBRL: cashSpread,
        appliedIOFBRL: cashIOF,
        operationalFeeBRL: operationalFee,
        foreignCurrencyValue: cashUSD,
        changeNotConvertedBRL: cashChange,
        vet: cashVET,
    };

    const card: ScenarioResult = {
        modality: "card",
        label: "Cartão Pré-Pago (3,5%)",
        rateIOF: cardRate,
        commercialCotation,
        effectiveCotation,
        baseValueBRL: cardEffectiveBase,
        costSpreadBRL: cardSpread,
        appliedIOFBRL: cardIOF,
        operationalFeeBRL: operationalFee,
        foreignCurrencyValue: cardUSD,
        changeNotConvertedBRL: 0,
        vet: cardVET,
    };

    const IOFBRLdifference = card.appliedIOFBRL - cash.appliedIOFBRL;
    const vetDifference = card.vet - cash.vet;
    const receivedCurrencyDifference = cash.foreignCurrencyValue - card.foreignCurrencyValue;
    const vetPercentEconomy = cardVET > 0 ? ((cardVET - cashVET) / cardVET) * 100 : 0;
    const betterOption: ModalityIOF = cashVET <= cardVET ? "cash" : "card";

    const textAnalysis = generateDiagnosis(
        cash, 
        card, 
        IOFBRLdifference, 
        vetDifference, 
        receivedCurrencyDifference, 
        vetPercentEconomy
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
    cash: ScenarioResult,
    card: ScenarioResult,
    IOFBRLdifference: number,
    vetDifference: number,
    receivedCurrencyDifference: number,
    percentEconomyVET: number
): string {
    if (cash.foreignCurrencyValue === 0 && card.foreignCurrencyValue > 0) {
        return `O valor informado não atinge a cédula mínima em espécie. Nesse caso, o Cartão Pré-Pago (3,5%) é a única opção viável, convertendo US$ ${card.foreignCurrencyValue.toFixed(2)} diretamente sem exigir múltiplo de notas.`;
    } 

    const impactCentsPerDolar = (vetDifference * 100).toFixed(2);
    const textChange = cash.changeNotConvertedBRL > 0.05
        ? ` Vale notar que, em espécie, R$ ${cash.changeNotConvertedBRL.toFixed(2)} voltam como troco por conta do múltiplo de cédulas.`
        : "";

    return `A modalidade em Espécie (1,1%) oferece o menor VET (R$ ${cash.vet.toFixed(4)} contra R$ ${card.vet.toFixed(4)}), economizando ${impactCentsPerDolar} centavos por dólar adquirido (${percentEconomyVET.toFixed(2)}% mais eficiente). Mesmo pagando R$ ${Math.abs(IOFBRLdifference).toFixed(2)} a menos de IOF na espécie, você recebe ${receivedCurrencyDifference >= 0 ? `US$ ${receivedCurrencyDifference.toFixed(2)} a mais` : `US$ ${Math.abs(receivedCurrencyDifference).toFixed(2)} a menos`} na conversão final.${textChange}.`;
}
