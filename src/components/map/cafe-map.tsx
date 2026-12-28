"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { getCafePhoto } from "@/lib/cafe-photos";

export interface MapCafePin {
  id: string;
  slug: string;
  name: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  wifiRating: number;
  noiseLevel: number;
  hasOutlets: boolean;
  vibes?: string[];
  seating?: string[];
  score: number;
  uniqueFriendsCount: number;
  labels: string[];
}

interface CafeMapProps {
  cafes: MapCafePin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  heightClass?: string;
}

const MUMBAI_CENTER: [number, number] = [19.04, 72.845];

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function makePillIcon(cafe: MapCafePin, selected: boolean): L.DivIcon {
  const hasFriends = cafe.uniqueFriendsCount > 0;
  const label = hasFriends
    ? `${cafe.uniqueFriendsCount} friend${cafe.uniqueFriendsCount === 1 ? "" : "s"}`
    : `Wi-Fi ${cafe.wifiRating}`;

  const bg = selected ? "#261d16" : hasFriends ? "#92400e" : "#fdfbf7";
  const fg = selected || hasFriends ? "#fdfbf7" : "#261d16";
  const border = selected ? "#261d16" : hasFriends ? "#92400e" : "rgba(38,29,22,0.16)";
  const shadow = selected
    ? "0 4px 12px rgba(38,29,22,0.22)"
    : "0 1px 3px rgba(38,29,22,0.12)";
  const dot = hasFriends
    ? `<span style="width:5px;height:5px;border-radius:9999px;background:#fdfbf7;display:inline-block;margin-right:5px;"></span>`
    : "";

  return L.divIcon({
    className: "roastline-pill-pin",
    html: `<div style="display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;padding:4px 8px;border-radius:8px;background:${bg};color:${fg};border:1px solid ${border};font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;box-shadow:${shadow};transition:background-color 150ms cubic-bezier(0.22,1,0.36,1),border-color 150ms cubic-bezier(0.22,1,0.36,1);cursor:pointer;">${dot}${label}</div>`,
    iconSize: [64, 24],
    iconAnchor: [32, 12],
    popupAnchor: [0, -14],
  });
}

export function CafeMap({
  cafes,
  selectedId = null,
  onSelect,
  heightClass = "h-[520px]",
}: CafeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());
  const fittedRef = useRef<string>("");

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: MUMBAI_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
      zoomControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const markers = markerMapRef.current;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markers.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerMapRef.current.clear();

    const bounds: [number, number][] = [];

    for (const cafe of cafes) {
      const isSelected = cafe.id === selectedId;
      const photo = getCafePhoto(cafe.slug, cafe.vibes, cafe.seating);
      const marker = L.marker([cafe.latitude, cafe.longitude], {
        icon: makePillIcon(cafe, isSelected),
        zIndexOffset: isSelected ? 600 : cafe.uniqueFriendsCount > 0 ? 200 : 0,
      });

      const friendsLine =
        cafe.uniqueFriendsCount > 0
          ? `<div style="display:flex;align-items:center;gap:6px;color:#92400e;font-weight:500;margin-top:6px;font-size:12px;"><span style="width:6px;height:6px;border-radius:9999px;background:#92400e;display:inline-block;"></span>${cafe.uniqueFriendsCount} friend ${
              cafe.uniqueFriendsCount === 1 ? "pick" : "picks"
            }</div>`
          : "";

      marker.bindPopup(
        `<a href="/cafes/${encodeURIComponent(cafe.slug)}" style="display:block;text-decoration:none;color:inherit;">
          <img src="${photo}" alt="${escapeHtml(cafe.name)}" style="width:100%;height:120px;object-fit:cover;display:block;" />
          <div style="padding:12px;">
            <div style="font-weight:500;font-size:14px;color:#261d16;line-height:1.25;">${escapeHtml(cafe.name)}</div>
            <div style="font-size:12px;color:#706256;margin-top:2px;">${escapeHtml(cafe.neighborhood)}</div>
            <div style="font-family:monospace;font-size:11px;color:#5c4f43;margin-top:6px;font-variant-numeric:tabular-nums;">
              Wi-Fi ${cafe.wifiRating}/5 · Noise ${cafe.noiseLevel}/5 · ${
                cafe.hasOutlets ? "Outlets" : "No outlets"
              }
            </div>
            ${friendsLine}
          </div>
        </a>`
      );

      marker.on("click", () => {
        onSelect?.(cafe.id);
      });

      marker.addTo(layer);
      markerMapRef.current.set(cafe.id, marker);
      bounds.push([cafe.latitude, cafe.longitude]);
    }

    const fitKey = cafes.map((c) => c.id).sort().join(",");
    if (fitKey !== fittedRef.current) {
      fittedRef.current = fitKey;
      if (bounds.length === 1) {
        map.setView(bounds[0], 14, { animate: false });
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
      }
    }
  }, [cafes, selectedId, onSelect]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-border bg-surface-muted ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" aria-label="Mumbai cafe map" />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex items-center gap-3 rounded-lg border border-border bg-surface/95 px-3 py-2 text-xs text-secondary-foreground shadow-[0_1px_2px_rgba(38,29,22,0.06)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" /> Friend pick
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full border border-border bg-surface" /> Match
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-foreground" /> Selected
        </span>
      </div>
    </div>
  );
}
