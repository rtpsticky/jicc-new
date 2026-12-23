"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useEffect } from "react";
import { withBase } from "@/lib/base-path";

export type MapPoint = { id: number; lat: number; lng: number; title: string; subtitle?: string; color: string; href?: string };

// พื้นที่ชายแดนไทย–เมียนมา
const DEFAULT_CENTER: [number, number] = [16.7, 98.6];

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 10 });
  }, [map, points]);
  return null;
}

export default function MapView({ points, zoom = 6, fit = false }: { points: MapPoint[]; zoom?: number; fit?: boolean }) {
  const center: [number, number] = points.length === 1 ? [points[0].lat, points[0].lng] : DEFAULT_CENTER;
  return (
    <MapContainer center={center} zoom={points.length === 1 ? zoom : 6} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {fit && <FitBounds points={points} />}
      {points.map((p) => (
        <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: p.color, fillOpacity: 0.95 }}>
          <Popup>
            <div className="font-sans">
              <div className="font-semibold text-slate-800">{p.title}</div>
              {p.subtitle && <div className="text-xs text-slate-500">{p.subtitle}</div>}
              {p.href && (
                <a href={withBase(p.href)} className="mt-1 inline-block text-xs font-medium text-brand-700">
                  ดูรายละเอียด →
                </a>
              )}
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)) });
  return null;
}

export function MapPicker({ lat, lng, onPick }: { lat: number | null; lng: number | null; onPick: (lat: number, lng: number) => void }) {
  const has = lat != null && lng != null;
  return (
    <MapContainer center={has ? [lat!, lng!] : DEFAULT_CENTER} zoom={has ? 12 : 6} scrollWheelZoom className="h-full w-full cursor-crosshair">
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <ClickHandler onPick={onPick} />
      {has && <CircleMarker center={[lat!, lng!]} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#d63a3a", fillOpacity: 1 }} />}
    </MapContainer>
  );
}
