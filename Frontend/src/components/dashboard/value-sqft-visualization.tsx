import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import type { CircleMarker as LeafletCircleMarker } from "leaflet";
import { Search, TrendingUp, TrendingDown, LayoutGrid } from "lucide-react";
import { calculateValueToSqftStats } from "@/lib/dashboard.util";

type TownStat = ReturnType<typeof calculateValueToSqftStats>[number];
type MetricKey = "valueToSqft" | "totalValue" | "totalSqFt";

const METRICS: Record<
  MetricKey,
  { label: string; short: string; format: (v: number) => string }
> = {
  valueToSqft: {
    label: "Value / Sq.ft",
    short: "Rs / sqft",
    format: (v) => `Rs. ${v.toFixed(2)}`,
  },
  totalValue: {
    label: "Total Value",
    short: "Value",
    format: (v) => `Rs. ${v.toLocaleString()}`,
  },
  totalSqFt: {
    label: "Total Area",
    short: "Area",
    format: (v) => `${v.toLocaleString()} sq.ft`,
  },
};

const SCALE_LOW = { r: 99, g: 102, b: 241 }; // indigo-500
const SCALE_HIGH = { r: 245, g: 158, b: 11 }; // amber-500

function scaleColor(t: number) {
  const c = Math.min(1, Math.max(0, t));
  const r = Math.round(SCALE_LOW.r + (SCALE_HIGH.r - SCALE_LOW.r) * c);
  const g = Math.round(SCALE_LOW.g + (SCALE_HIGH.g - SCALE_LOW.g) * c);
  const b = Math.round(SCALE_LOW.b + (SCALE_HIGH.b - SCALE_LOW.b) * c);
  return `rgb(${r}, ${g}, ${b})`;
}

export function ValueSqftVisualization() {
  const [stats, setStats] = useState<TownStat[]>(calculateValueToSqftStats());
  const [metric, setMetric] = useState<MetricKey>("valueToSqft");
  const [selectedTown, setSelectedTown] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const markerRefs = useRef<Record<string, LeafletCircleMarker>>({});

  useEffect(() => {
    setStats(calculateValueToSqftStats());
  }, [metric]);

  const { min, max, avg, maxTotalValue, sortedDesc, top, bottom } = useMemo(() => {
    if (stats.length === 0) {
      return { min: 0, max: 0, avg: 0, maxTotalValue: 0, sortedDesc: [] as TownStat[], top: null, bottom: null };
    }
    const values = stats.map((s) => s[metric] as number);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const maxTotalValue = Math.max(...stats.map((s) => s.totalValue));
    const sortedDesc = [...stats].sort((a, b) => (b[metric] as number) - (a[metric] as number));
    return { min, max, avg, maxTotalValue, sortedDesc, top: sortedDesc[0], bottom: sortedDesc[sortedDesc.length - 1] };
  }, [stats, metric]);

  const filteredRanked = useMemo(
    () => sortedDesc.filter((t) => t.town.toLowerCase().includes(query.trim().toLowerCase())),
    [sortedDesc, query]
  );

  useEffect(() => {
    if (selectedTown && markerRefs.current[selectedTown]) {
      markerRefs.current[selectedTown].openPopup();
    }
  }, [selectedTown]);

  function radiusFor(town: TownStat) {
    if (maxTotalValue === 0) return 8;
    return 7 + Math.sqrt(town.totalValue / maxTotalValue) * 17; // 7–24px, weighted by total value
  }

  function colorFor(town: TownStat) {
    const span = max - min || 1;
    return scaleColor(((town[metric] as number) - min) / span);
  }

  if (stats.length === 0) {
    return (
      <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">
        No lease location data available yet.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border p-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <LayoutGrid className="size-4 text-primary" />
            Portfolio Value Distribution
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">By town, across all active leases</p>
        </div>

        {/* Metric toggle */}
        <div className="flex rounded-lg border bg-muted/40 p-0.5">
          {(Object.keys(METRICS) as MetricKey[]).map((key) => (
            <button
              key={key}
              onClick={() => setMetric(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                metric === key
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-muted-foreground hover:text-slate-700"
              }`}
            >
              {METRICS[key].short}
            </button>
          ))}
        </div>
      </div>

      {/* Quick-read stat strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-muted/40 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TrendingUp className="size-3.5 text-emerald-600" />
            Top: {top?.town ?? "--"}
          </div>
          <div className="mt-1 text-sm font-semibold text-slate-800">
            {top ? METRICS[metric].format(top[metric] as number) : "--"}
          </div>
        </div>
        <div className="rounded-xl bg-muted/40 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TrendingDown className="size-3.5 text-rose-500" />
            Lowest: {bottom?.town ?? "--"}
          </div>
          <div className="mt-1 text-sm font-semibold text-slate-800">
            {bottom ? METRICS[metric].format(bottom[metric] as number) : "--"}
          </div>
        </div>
        <div className="rounded-xl bg-muted/40 p-3 col-span-2 sm:col-span-1">
          <div className="text-xs text-muted-foreground">Portfolio average</div>
          <div className="mt-1 text-sm font-semibold text-slate-800">{METRICS[metric].format(avg)}</div>
        </div>
      </div>

      {/* Map + ranking panel */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        {/* Map */}
        <div className="relative overflow-hidden rounded-xl border" style={{ height: 420 }}>
          <MapContainer
            key={metric} // force re-render when metric changes, so the color scale updates
            center={[7.8731, 80.7718]}
            zoom={7}
            scrollWheelZoom={false}
            style={{ height: "100%", width: "100%" }}
            maxBounds={[
              [5.8, 79.2],
              [10.2, 82.2],
            ]}
          >
            <TileLayer url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png" />
            {stats.map((town) => {
              const isSelected = selectedTown === town.town;
              return (
                <CircleMarker
                  key={town.town}
                  ref={(instance) => {
                    if (instance) markerRefs.current[town.town] = instance;
                  }}
                  center={[town.lat, town.lng]}
                  color={isSelected ? "#1e293b" : colorFor(town)}
                  weight={isSelected ? 3 : 1.5}
                  fillColor={colorFor(town)}
                  fillOpacity={selectedTown && !isSelected ? 0.35 : 0.75}
                  radius={radiusFor(town)}
                  eventHandlers={{ click: () => setSelectedTown(town.town) }}
                >
                  <Popup className="rounded-lg font-sans">
                    <div className="min-w-[220px]">
                      <h3 className="mb-3 border-b pb-2 text-lg font-semibold text-slate-800">{town.town}</h3>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-500">Value / sq.ft</span>
                          <span className="rounded bg-blue-100 px-2 py-1 text-sm font-semibold text-blue-700">
                            Rs. {town.valueToSqft.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-500">Total Value</span>
                          <span className="font-medium text-slate-700">Rs. {town.totalValue.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-500">Total Area</span>
                          <span className="font-medium text-slate-700">{town.totalSqFt.toLocaleString()} sq.ft</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>

          {/* Legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-lg border bg-white/90 px-3 py-2 shadow-sm backdrop-blur">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {METRICS[metric].label}
            </div>
            <div
              className="mt-1 h-1.5 w-28 rounded-full"
              style={{ background: `linear-gradient(to right, ${scaleColor(0)}, ${scaleColor(1)})` }}
            />
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
              <span>{METRICS[metric].format(min)}</span>
              <span>{METRICS[metric].format(max)}</span>
            </div>
          </div>
        </div>

        {/* Ranking panel */}
        <div className="flex flex-col rounded-xl border">
          <div className="border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search towns..."
                className="h-8 pl-8 text-sm"
              />
            </div>
          </div>

          <div className="max-h-[356px] overflow-y-auto">
            {filteredRanked.length === 0 && (
              <div className="p-4 text-center text-sm text-muted-foreground">No towns match "{query}"</div>
            )}
            {filteredRanked.map((town, i) => {
              const isSelected = selectedTown === town.town;
              const barWidth = max > 0 ? Math.max(6, ((town[metric] as number) / max) * 100) : 0;
              return (
                <button
                  key={town.town}
                  onClick={() => setSelectedTown(isSelected ? null : town.town)}
                  className={`flex w-full items-center gap-3 border-b px-3 py-2.5 text-left transition-colors last:border-b-0 ${
                    isSelected ? "bg-primary/5" : "hover:bg-muted/40"
                  }`}
                >
                  <span className="w-4 shrink-0 text-xs font-medium text-muted-foreground">{i + 1}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-800">{town.town}</span>
                    <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${barWidth}%`, backgroundColor: colorFor(town) }}
                      />
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-xs font-semibold text-slate-700">
                    {METRICS[metric].format(town[metric] as number)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}