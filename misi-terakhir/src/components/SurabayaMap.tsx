"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { SURABAYA, type LatLng } from "@/lib/maps";
import type { Destination } from "@/lib/types";

const pinClass = (d: Destination) =>
  `pin pin-${d.wantedBy.length > 1 ? "both" : d.wantedBy[0]} ${d.status === "wish" ? "" : `pin-${d.status}`}`;

export function SurabayaMap({ places, onPick, onSelect, focus }: {
  places: Destination[];
  onPick?: (p: LatLng) => void;
  onSelect?: (id: string) => void;
  focus?: LatLng | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [kit, setKit] = useState<{ L: typeof Leaflet; map: Leaflet.Map; layer: Leaflet.LayerGroup } | null>(null);
  const [offline, setOffline] = useState(false);
  const cb = useRef({ onPick, onSelect });
  useEffect(() => { cb.current = { onPick, onSelect }; });

  useEffect(() => {
    let map: Leaflet.Map | undefined;
    let gone = false;
    import("leaflet").then((m) => {
      const L = (m as unknown as { default?: typeof Leaflet }).default ?? m;
      if (gone || !box.current) return;
      map = L.map(box.current, { center: [SURABAYA.lat, SURABAYA.lng], zoom: 12, scrollWheelZoom: false,
        // A zoom still animating when the sheet closes would throw.
        zoomAnimation: false });
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      tiles.on("tileerror", () => setOffline(true));
      tiles.on("tileload", () => setOffline(false));
      map.on("click", (e) => cb.current.onPick?.({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) }));
      setKit({ L, map, layer: L.layerGroup().addTo(map) });
    });
    return () => {
      gone = true;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (!kit) return;
    const { L, map, layer } = kit;
    layer.clearLayers();
    const pts = places.filter((d) => d.lat !== null && d.lng !== null);
    pts.forEach((d, i) => {
      // Built as DOM nodes, never HTML strings: names can come from someone else's envelope.
      const el = document.createElement("div");
      el.className = pinClass(d);
      const n = document.createElement("span");
      n.textContent = String(i + 1);
      n.style.fontWeight = "800";
      el.append(n);
      L.marker([d.lat!, d.lng!], { icon: L.divIcon({ html: el, className: "", iconSize: [38, 38], iconAnchor: [19, 19] }), title: d.name, alt: d.name })
        .on("click", () => cb.current.onSelect?.(d.id)).addTo(layer);
    });
    if (focus) {
      L.circleMarker([focus.lat, focus.lng], { radius: 11, color: "#fff", weight: 3, fillColor: "#c8232c", fillOpacity: 1 }).addTo(layer);
      map.setView([focus.lat, focus.lng], 15, { animate: false });
    } else if (pts.length) map.fitBounds(L.latLngBounds(pts.map((d) => [d.lat!, d.lng!])), { padding: [45, 45], maxZoom: 14, animate: false });
  }, [kit, places, focus]);

  return (
    <div>
      <div ref={box} className="map" role="region" aria-label="Map of Surabaya" />
      {offline && <p role="status" className="mt-2">The map background isn&apos;t loading. Your pins still work, and you can add places by link or coordinates.</p>}
    </div>
  );
}
