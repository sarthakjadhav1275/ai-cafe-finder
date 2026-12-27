"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";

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

function makePinIcon(selected: boolean, hasFriends: boolean): L.DivIcon {
  const bg = selected ? "#9a5b13" : hasFriends ? "#1f5143" : "#3f3a34";
  const size = selected ? 20 : 14;
  const ring = selected ? "0 0 0 4px rgba(154,91,19,0.22)" : "0 2px 6px rgba(0,0,0,0.25)";
  return L.divIcon({
    className: "roastline-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid #ffffff;box-shadow:${ring};transition:transform 120ms;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 2],
  });
}

export function CafeMap({
  cafes,
  selectedId = null,
  onSelect,
  heightClass = "h-[460px]",
}: CafeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: MUMBAI_CENTER,
      zoom: 12,
      scrollWheelZoom: false,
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
      const marker = L.marker([cafe.latitude, cafe.longitude], {
        icon: makePinIcon(isSelected, cafe.uniqueFriendsCount > 0),
        zIndexOffset: isSelected ? 500 : cafe.uniqueFriendsCount > 0 ? 100 : 0,
      });

      const friendsLine =
        cafe.uniqueFriendsCount > 0
          ? `<div style="color:#1f5143;font-weight:600;margin-top:4px;">${cafe.uniqueFriendsCount} friend ${
              cafe.uniqueFriendsCount === 1 ? "pick" : "picks"
            }</div>`
          : "";

      marker.bindPopup(
        `<div style="min-width:170px;font-size:12px;line-height:1.4;">
          <div style="font-weight:600;color:#1c1917;">${escapeHtml(cafe.name)}</div>
          <div style="color:#57534e;margin-bottom:4px;">${escapeHtml(cafe.neighborhood)}</div>
          <div style="font-family:monospace;font-size:11px;color:#1c1917;">
            Wi-Fi ${cafe.wifiRating}/5 &middot; Noise ${cafe.noiseLevel}/5 &middot; ${
              cafe.hasOutlets ? "Outlets" : "No outlets"
            }
          </div>
          ${friendsLine}
          <a href="/cafes/${encodeURIComponent(
            cafe.slug
          )}" style="display:inline-block;margin-top:6px;color:#1f5143;font-weight:600;text-decoration:underline;">View details</a>
        </div>`
      );

      marker.on("click", () => {
        onSelect?.(cafe.id);
      });

      marker.addTo(layer);
      markerMapRef.current.set(cafe.id, marker);
      bounds.push([cafe.latitude, cafe.longitude]);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 14, { animate: false });
    } else if (bounds.length > 1 && !selectedId) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [cafes, selectedId, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const marker = markerMapRef.current.get(selectedId);
    if (marker) {
      map.panTo(marker.getLatLng(), { animate: true, duration: 0.35 });
    }
  }, [selectedId]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-border bg-surface-muted ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" aria-label="Mumbai cafe map" />
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] flex items-center gap-3 rounded-lg border border-border bg-surface/95 px-2.5 py-1.5 text-[11px] text-muted-foreground backdrop-blur-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Friend pick
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#3f3a34]" /> Match
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber" /> Selected
        </span>
      </div>
    </div>
  );
}
