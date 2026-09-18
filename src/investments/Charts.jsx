import { money, sum, recurring, PALETTES } from './model';

export function Panel({ title, children, className = '', action }) {
  return <section className={`inv-panel ${className}`}><div className="inv-panel-heading">{title && <h3>{title}</h3>}{action}</div>{children}</section>;
}
export function Stats({ data, currency }) {
  const income = sum(data.income), expenses = sum(data.investments);
  return <div className="inv-stats">{[['Net Savings',income-expenses,'#60a5fa'],['Expenses',expenses,'#f472b6'],['Income',income,'#34d399'],['Recurring / month',recurring(data.subscriptions),'#fb923c']].map(([label,value,color]) => <Panel key={label}><p className="inv-muted">{label}</p><strong style={{color}}>{money(value,currency)}</strong></Panel>)}</div>;
}
export function MiniChart({ labels, series, type = 'bar', palette, currency }) {
  if (!labels.length || series.every(s => s.values.every(v => v === 0))) return <p className="inv-empty">No data for this period yet.</p>;
  const values = series.flatMap(s => s.values);
  const min = Math.min(0,...values), max = Math.max(1,...values), range = max-min;
  const y = value => 155 - (value-min)/range*135;
  const step = 530/labels.length;
  const colors = palette || PALETTES.vibrant;
  return <>
    <svg className="inv-chart" viewBox="0 0 580 190" role="img" aria-label={`${type === 'line' ? 'Line' : 'Bar'} chart. Exact values are available below.`}>
      <line x1="28" x2="565" y1={y(0)} y2={y(0)} stroke="currentColor" opacity=".2" />
      {series.map((s,si) => type === 'line' ? <polyline key={s.name} fill="none" stroke={colors[si%colors.length]} strokeWidth="3" points={s.values.map((v,i) => `${30+(i+.5)*step},${y(v)}`).join(' ')} /> : s.values.map((v,i) => <rect key={`${si}-${i}`} x={30+i*step+si*step/(series.length+1)} y={Math.min(y(v),y(0))} width={Math.max(1,step/(series.length+1)-3)} height={Math.max(0,Math.abs(y(v)-y(0)))} rx="3" fill={colors[si%colors.length]}><title>{`${labels[i]} · ${s.name}: ${money(v,currency)}`}</title></rect>))}
      {labels.map((label,i) => <text key={i} x={30+(i+.5)*step} y="180" textAnchor="middle" fill="currentColor" fontSize="10">{label.slice(0,8)}</text>)}
    </svg>
    <div className="inv-legend">{series.map((s,i) => <span key={s.name}><i style={{background:colors[i%colors.length]}} />{s.name}</span>)}</div>
    <details className="inv-chart-values"><summary>View exact values</summary><div className="inv-table-scroll"><table><thead><tr><th>Period</th>{series.map(s => <th key={s.name}>{s.name}</th>)}</tr></thead><tbody>{labels.map((label,i) => <tr key={i}><td>{label}</td>{series.map(s => <td key={s.name}>{money(s.values[i],currency)}</td>)}</tr>)}</tbody></table></div></details>
  </>;
}
export function Breakdown({ items, settings }) {
  const total = sum(items), colors = PALETTES[settings.chartTheme];
  if (!items.length) return <p className="inv-empty">No records for this period.</p>;
  const positiveTotal = items.reduce((s,item)=>s+Math.max(0,Number(item.amount)),0);
  const { stops } = items.reduce((state,item,i)=>{
    const end = state.angle + (positiveTotal ? Math.max(0,Number(item.amount))/positiveTotal*360 : 0);
    return { angle:end, stops:[...state.stops,`${colors[i%colors.length]} ${state.angle}deg ${end}deg`] };
  },{angle:0,stops:[]});
  return <div className="inv-breakdown"><div aria-hidden="true" className="inv-donut" style={{background:`conic-gradient(${stops.join(',')})`}}><span>{money(total,settings.currency)}</span></div><ul>{items.map((item,i) => <li key={item.id || i}><i style={{background:colors[i%colors.length]}} /><span>{item.name}</span><strong>{money(item.amount,settings.currency)}</strong></li>)}</ul></div>;
}
