import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Marker } from "react-leaflet";
import { calculateValueToSqftStats, getColor } from "@/lib/dashboard.util";

export function ValueSqftVisualization() {
    const [stats, setStats] = useState(calculateValueToSqftStats());

    useEffect(() => {
        setStats(calculateValueToSqftStats());
    }, []);

    return (
        <div>
            <MapContainer
                center={[7.8731, 80.7718]}
                zoom={7}
                scrollWheelZoom={false}
                style={{ height: '420px', width: '420px' }}
                maxBounds={[
                    [6.5, 79.2],
                    [9.2, 82.2],
                ]}
            >
                <TileLayer
                    url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png"
                />
                {stats.map((town) => (
                    <CircleMarker
                        key={town.town}
                        center={[town.lat, town.lng]}
                        color={getColor(town.valueToSqft)}
                        fillColor={getColor(town.valueToSqft)}
                        fillOpacity={0.7}
                        radius={Math.sqrt(town.valueToSqft) / 1.5}
                    >
                        <Popup className="rounded-lg font-sans">
                            <div className="min-w-[220px]">
                                <h3 className="mb-3 border-b pb-2 text-lg font-semibold text-slate-800">
                                    {town.town}
                                </h3>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Value / sq.ft</span>
                                        <span className="rounded bg-blue-100 px-2 py-1 text-sm font-semibold text-blue-700">
                                            Rs. {town.valueToSqft.toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Total Value</span>
                                        <span className="font-medium text-slate-700">
                                            Rs. {town.totalValue.toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Total Area</span>
                                        <span className="font-medium text-slate-700">
                                            {town.totalSqFt.toLocaleString()} sq.ft
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Popup>
                    </CircleMarker>
                ))}
            </MapContainer>
        </div>
    )
}



