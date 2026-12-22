import { useEffect, useMemo, useState } from "react";

import L from "leaflet";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { formatPriceWithUnitINR } from "@/lib/utils";
import type { Property } from "@/types/property";
import MapPopup from "./MapPopup";

interface MapViewProps {
  properties: Property[];
  selectedId?: string;
  hoveredId?: string;
  selectedCity?: string;
  onSelect: (id: string | null) => void;
  onMarkerSelect?: (id: string) => void;
  onClusterSelect?: (city: string) => void;
}

interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

function getBoundsFromProperties(properties: Property[]): Bounds | null {
  if (!properties.length) return null;

  const longitudes = properties.map((property) => property.coordinates.lng);
  const latitudes = properties.map((property) => property.coordinates.lat);

  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);

  const lngSpan = maxLng - minLng;
  const latSpan = maxLat - minLat;

  const lngPad = Math.max(0.12, lngSpan * 0.35);
  const latPad = Math.max(0.12, latSpan * 0.35);

  return {
    west: minLng - lngPad,
    south: minLat - latPad,
    east: maxLng + lngPad,
    north: maxLat + latPad,
  };
}

function createPriceIcon(
  property: Property,
  isSelected: boolean,
  isHovered: boolean,
) {
  const label = formatPriceWithUnitINR(property.price, property.priceUnit);
  const dotColor =
    isSelected || isHovered
      ? "#ffffff"
      : property.status === "for-rent"
        ? "#10B981"
        : "#0F766E";

  return L.divIcon({
    className: "property-price-marker",
    html: `<div class="map-price-pin ${isSelected ? "map-price-pin--selected" : isHovered ? "map-price-pin--hovered" : ""}"><span class="map-price-pin__dot" style="background:${dotColor};"></span><span>${label}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createClusterIcon(city: string, count: number) {
  return L.divIcon({
    className: "property-price-marker",
    html: `<div class="map-cluster-pin"><span>${city}</span><span class="map-cluster-pin__count">${count}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function FitBoundsController({
  bounds,
  selectedCity,
}: {
  bounds: Bounds | null;
  selectedCity?: string;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selectedCity) {
      map.setView([20.5937, 78.9629], 5, { animate: true });
      return;
    }
    if (!bounds) return;

    map.fitBounds(
      [
        [bounds.south, bounds.west],
        [bounds.north, bounds.east],
      ],
      {
        padding: [56, 56],
        maxZoom: 13,
        animate: true,
      },
    );
  }, [bounds, map, selectedCity]);

  return null;
}

function SelectedPropertyFlyTo({
  properties,
  selectedId,
}: {
  properties: Property[];
  selectedId?: string;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selectedId) return;
    const target = properties.find((p) => p.id === selectedId);
    if (
      !target ||
      !Number.isFinite(target.coordinates?.lat) ||
      !Number.isFinite(target.coordinates?.lng)
    ) {
      return;
    }

    const currentZoom = map.getZoom();
    const nextZoom = Number.isFinite(currentZoom)
      ? Math.max(currentZoom, 12)
      : 12;

    map.whenReady(() => {
      try {
        map.flyTo(
          [target.coordinates.lat, target.coordinates.lng],
          nextZoom,
          { duration: 0.6 },
        );
      } catch {
        // Ignore flyTo if map container is currently hidden/unmounted
      }
    });
  }, [map, properties, selectedId]);

  return null;
}

function DeselectOnMapClick({
  onSelect,
  onZoomChange,
}: {
  onSelect: (id: string | null) => void;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    click: () => onSelect(null),
    zoomend: () => onZoomChange(map.getZoom()),
  });

  return null;
}

export default function MapView({
  properties,
  selectedId,
  hoveredId,
  selectedCity,
  onSelect,
  onMarkerSelect,
  onClusterSelect,
}: MapViewProps) {
  const [zoom, setZoom] = useState(5);
  const validProperties = useMemo(
    () =>
      properties.filter(
        (p) =>
          Number.isFinite(p.coordinates?.lat) &&
          Number.isFinite(p.coordinates?.lng),
      ),
    [properties],
  );
  const bounds = useMemo(
    () => getBoundsFromProperties(validProperties),
    [validProperties],
  );

  const cityClusters = useMemo(() => {
    const groups = new Map<string, Property[]>();
    for (const property of validProperties) {
      const list = groups.get(property.city) ?? [];
      list.push(property);
      groups.set(property.city, list);
    }
    return Array.from(groups.entries()).map(([city, items]) => {
      const avgLat =
        items.reduce((sum, item) => sum + item.coordinates.lat, 0) /
        items.length;
      const avgLng =
        items.reduce((sum, item) => sum + item.coordinates.lng, 0) /
        items.length;
      return { city, items, lat: avgLat, lng: avgLng };
    });
  }, [validProperties]);

  const showClusters = zoom < 9 && !selectedCity && validProperties.length > 1;

  if (!properties.length) {
    return (
      <div className="flex h-full min-h-[520px] items-center justify-center rounded-3xl border bg-white p-8 text-center text-sm text-slate-500 dark:bg-slate-900">
        No properties found for the current filters.
      </div>
    );
  }

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
  const hasMapbox =
    Boolean(mapboxToken) && mapboxToken !== "your_mapbox_token_here";

  return (
    <div className="h-full min-h-[520px] w-full overflow-hidden rounded-3xl border">
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        className="h-full w-full"
        style={{ height: "100%", minHeight: "520px", width: "100%" }}
        zoomControl={true}
      >
        {hasMapbox ? (
          <TileLayer
            attribution='&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url={`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/512/{z}/{x}/{y}@2x?access_token=${mapboxToken}`}
            tileSize={512}
            zoomOffset={-1}
          />
        ) : (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        )}
        <FitBoundsController bounds={bounds} selectedCity={selectedCity} />
        <SelectedPropertyFlyTo
          properties={validProperties}
          selectedId={selectedId}
        />
        <DeselectOnMapClick onSelect={onSelect} onZoomChange={setZoom} />
        {showClusters
          ? cityClusters.map((cluster) =>
              cluster.items.length > 1 ? (
                <Marker
                  key={`cluster-${cluster.city}`}
                  position={[cluster.lat, cluster.lng]}
                  icon={createClusterIcon(cluster.city, cluster.items.length)}
                  eventHandlers={{
                    click: (event) => {
                      event.originalEvent.stopPropagation();
                      onClusterSelect?.(cluster.city);
                    },
                  }}
                />
              ) : (
                <Marker
                  key={cluster.items[0].id}
                  position={[
                    cluster.items[0].coordinates.lat,
                    cluster.items[0].coordinates.lng,
                  ]}
                  icon={createPriceIcon(
                    cluster.items[0],
                    selectedId === cluster.items[0].id,
                    hoveredId === cluster.items[0].id,
                  )}
                  zIndexOffset={
                    selectedId === cluster.items[0].id
                      ? 1000
                      : hoveredId === cluster.items[0].id
                        ? 900
                        : 0
                  }
                  eventHandlers={{
                    click: (event) => {
                      event.originalEvent.stopPropagation();
                      onSelect(cluster.items[0].id);
                      onMarkerSelect?.(cluster.items[0].id);
                    },
                  }}
                >
                  {selectedId === cluster.items[0].id ? (
                    <Popup closeButton={false} closeOnClick={false}>
                      <MapPopup
                        property={cluster.items[0]}
                        onClose={() => onSelect(null)}
                      />
                    </Popup>
                  ) : null}
                </Marker>
              ),
            )
          : validProperties.map((property) => (
              <Marker
                key={property.id}
                position={[property.coordinates.lat, property.coordinates.lng]}
                icon={createPriceIcon(
                  property,
                  selectedId === property.id,
                  hoveredId === property.id,
                )}
                zIndexOffset={
                  selectedId === property.id
                    ? 1000
                    : hoveredId === property.id
                      ? 900
                      : 0
                }
                eventHandlers={{
                  click: (event) => {
                    event.originalEvent.stopPropagation();
                    onSelect(property.id);
                    onMarkerSelect?.(property.id);
                  },
                }}
              >
                {selectedId === property.id ? (
                  <Popup closeButton={false} closeOnClick={false}>
                    <MapPopup
                      property={property}
                      onClose={() => onSelect(null)}
                    />
                  </Popup>
                ) : null}
              </Marker>
            ))}
      </MapContainer>
    </div>
  );
}
