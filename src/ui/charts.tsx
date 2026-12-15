import type { HistoricalPoint } from "../data/rates";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAnimatedNumber } from "../hooks/useAnimatedNumber";


export interface PriceHistoryChartProps {
  points: HistoricalPoint[];
  currencyCode: string;
}

export function PriceHistoryChart({
  points, currencyCode
}: PriceHistoryChartProps) {
  if (points.length < 2) {
    return (
      <p className="subtitle">Sem dados suficientes para exibir o histórico</p>
    );
  }

  const rates = points.map((p) => p.rate);
  const min = Math.min(...rates);
  const max = Math.max(...rates);

  // Valores com animação
  const animatedMin = useAnimatedNumber(min);
  const animatedMax = useAnimatedNumber(max);

  return (
    <div>
      <div style={{ width: "100%", height: 160 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="goldChartArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--gold)" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <XAxis dataKey="date" hide />
            <YAxis domain={[min, max]} hide />

            <Tooltip formatter={(value: unknown) => {
              if (typeof value === "number") {
                return [`R$ ${value.toFixed(4)}`, currencyCode];
              }
              const numeric = Number(value);
              return [Number.isFinite(numeric) 
                  ? `R$ ${numeric.toFixed(4)}` 
                  : "", currencyCode]
            }}
            labelFormatter={(label) => `Data: ${label}`}/>

            <Area 
                type="monotone" 
                dataKey="rate" 
                stroke="var(--gold)" 
                strokeWidth={2.2} 
                fill="url(#goldChartArea)" 
                isAnimationActive={true} 
                animationBegin={0} 
                animationDuration={500} 
                animationEasing="ease-out"
              />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="breakdown-row" style={{ marginTop: 8, fontSize: "0.78rem" }}>
        <span>Mín: R$ {animatedMin.toFixed(4)}</span>
        <span>Máx: R$ {animatedMax.toFixed(4)}</span>
      </div>
    </div>
  );
}