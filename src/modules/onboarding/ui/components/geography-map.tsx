"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  StyleSpecification,
} from "maplibre-gl";
import { MapIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  COUNTRY_SHAPES_ATTRIBUTION,
  COUNTRY_SHAPES_ROUTE,
  COUNTRY_SHAPES_VERSION,
  PLACE_DATA_ATTRIBUTION,
} from "@/modules/geography/constants/places";
import {
  MAP_COLORS,
  MAP_LAYER_IDS,
  MAP_SOURCE_IDS,
  MAP_VIEW,
} from "@/modules/onboarding/constants/geography";
import {
  countryRoleOf,
  type GeographyDraftValues,
} from "@/modules/onboarding/hooks/geography-draft";
import {
  areaCollectionOf,
  graticuleOf,
  markersOf,
  type MapMarker,
} from "@/modules/onboarding/ui/components/map-geometry";

export type MapFocus = {
  key: number;
  latitude: number;
  longitude: number;
  kind: keyof typeof MAP_VIEW.focusZoom;
};

type GeographyMapProps = {
  values: GeographyDraftValues;
  focus: MapFocus | null;
  reducedMotion: boolean;
  selectedLocationId: string | null;
  countryName: (code: string) => string;
  className?: string;
};

type MapStatus = "loading" | "ready" | "unavailable";

type CountryShapes = {
  type: "FeatureCollection";
  features: {
    properties: { code: string; labelLongitude: number; labelLatitude: number; labelRank: number };
  }[];
};

type CountryLabel = { code: string; longitude: number; latitude: number; rank: number };

const EMPTY_COLLECTION = { type: "FeatureCollection" as const, features: [] };

const CONTROL_CLASS = "border bg-background/70 shadow-xs backdrop-blur hover:bg-muted";

function countryLabelsOf(shapes: CountryShapes): CountryLabel[] {
  return shapes.features
    .filter(
      ({ properties }) =>
        properties.code !== "" &&
        Number.isFinite(properties.labelLongitude) &&
        Number.isFinite(properties.labelLatitude),
    )
    .map(({ properties }) => ({
      code: properties.code,
      longitude: properties.labelLongitude,
      latitude: properties.labelLatitude,
      rank: properties.labelRank,
    }));
}

function isOnScreen(point: { x: number; y: number }, width: number, height: number) {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    point.x >= 0 &&
    point.y >= 0 &&
    point.x <= width &&
    point.y <= height
  );
}

function labelElement(name: string, rank: number) {
  const element = document.createElement("span");
  element.setAttribute("aria-hidden", "true");
  element.className = cn(
    "pointer-events-none font-medium tracking-wide whitespace-nowrap text-white/75 uppercase select-none [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]",
    rank === 1 ? "text-[11px]" : "text-[10px]",
  );
  element.textContent = name;
  return element;
}

function roleColor(fallback: string, colors: { include: string; remote: string; exclude: string }) {
  return [
    "case",
    ["==", ["feature-state", "role"], "exclude"],
    colors.exclude,
    ["==", ["feature-state", "role"], "include"],
    colors.include,
    ["==", ["feature-state", "role"], "remote"],
    colors.remote,
    fallback,
  ] as unknown as string;
}

function mapStyle(countries: CountryShapes): StyleSpecification {
  return {
    version: 8,
    projection: { type: "mercator" },
    sources: {
      [MAP_SOURCE_IDS.countries]: {
        type: "geojson",
        data: countries as unknown as GeoJSON.FeatureCollection,
        promoteId: "code",
        attribution: `${COUNTRY_SHAPES_ATTRIBUTION} · ${PLACE_DATA_ATTRIBUTION}`,
      },
      [MAP_SOURCE_IDS.graticule]: { type: "geojson", data: graticuleOf() },
      [MAP_SOURCE_IDS.areas]: { type: "geojson", data: EMPTY_COLLECTION },
    },
    layers: [
      {
        id: "ocean",
        type: "background",
        paint: { "background-color": MAP_COLORS.ocean },
      },
      {
        id: MAP_LAYER_IDS.graticule,
        type: "line",
        source: MAP_SOURCE_IDS.graticule,
        paint: { "line-color": MAP_COLORS.graticule, "line-width": 0.6 },
      },
      {
        id: MAP_LAYER_IDS.countriesFill,
        type: "fill",
        source: MAP_SOURCE_IDS.countries,
        paint: {
          "fill-color": roleColor(MAP_COLORS.land, {
            include: MAP_COLORS.includeFill,
            remote: MAP_COLORS.remoteFill,
            exclude: MAP_COLORS.excludeFill,
          }),
        },
      },
      {
        id: MAP_LAYER_IDS.countriesLine,
        type: "line",
        source: MAP_SOURCE_IDS.countries,
        paint: {
          "line-color": roleColor(MAP_COLORS.border, MAP_COLORS),
          "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 5, 1.1, 9, 1.6],
        },
      },
      {
        id: MAP_LAYER_IDS.areasFill,
        type: "fill",
        source: MAP_SOURCE_IDS.areas,
        paint: {
          "fill-color": ["match", ["get", "role"], "exclude", MAP_COLORS.exclude, MAP_COLORS.include],
          "fill-opacity": 0.2,
        },
      },
      {
        id: MAP_LAYER_IDS.areasLine,
        type: "line",
        source: MAP_SOURCE_IDS.areas,
        paint: {
          "line-color": ["match", ["get", "role"], "exclude", MAP_COLORS.exclude, MAP_COLORS.include],
          "line-width": 1.5,
          "line-opacity": 0.9,
        },
      },
    ],
  };
}

function countryRoles(values: GeographyDraftValues) {
  const codes = new Set(values.remoteCountries);
  for (const location of [...values.includes, ...values.excludes]) {
    if (location.place.kind === "country" && location.place.countryCode)
      codes.add(location.place.countryCode);
  }
  const roles = new Map<string, string>();
  for (const code of codes) {
    const role = countryRoleOf(values, code);
    if (role) roles.set(code, role);
  }
  return roles;
}

function markerElement(marker: MapMarker, selected: boolean, title: string, detail: string | null) {
  const element = document.createElement("span");
  element.setAttribute("aria-hidden", "true");
  element.className = cn(
    "pointer-events-none relative flex size-6 items-center justify-center",
    marker.role === "exclude" ? "text-(--map-exclude)" : "text-(--map-include)",
  );
  const dot = document.createElement("span");
  dot.className = cn(
    "size-3 rounded-full border-2 border-white/90 bg-current shadow-[0_0_10px_currentColor]",
    selected && "scale-150",
    marker.role === "exclude" && "rotate-45 rounded-[3px]",
  );
  element.append(dot);
  if (selected) {
    const card = document.createElement("span");
    card.className =
      "absolute bottom-full left-1/2 mb-1.5 flex -translate-x-1/2 flex-col rounded-lg border bg-popover/95 px-2.5 py-1.5 text-left whitespace-nowrap text-popover-foreground shadow-md backdrop-blur";
    const heading = document.createElement("span");
    heading.className = "text-xs font-semibold";
    heading.textContent = title;
    card.append(heading);
    if (detail) {
      const line = document.createElement("span");
      line.className = "text-[11px] text-muted-foreground";
      line.textContent = detail;
      card.append(line);
    }
    element.append(card);
  }
  return element;
}

export function GeographyMap({
  values,
  focus,
  reducedMotion,
  selectedLocationId,
  countryName,
  className,
}: GeographyMapProps) {
  const t = useTranslations("onboarding.geography.map");
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerClassRef = useRef<typeof Marker | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const labelsRef = useRef(new Map<string, Marker>());
  const rolesRef = useRef(new Map<string, string>());
  const [status, setStatus] = useState<MapStatus>("loading");
  const latest = useRef({ t, countryName });

  useEffect(() => {
    latest.current = { t, countryName };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let map: MapLibreMap | null = null;

    async function start() {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled || !container) return;
        maplibre.setWorkerUrl(
          new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href,
        );
        markerClassRef.current = maplibre.Marker;
        const response = await fetch(`${COUNTRY_SHAPES_ROUTE}?v=${COUNTRY_SHAPES_VERSION}`);
        if (!response.ok) throw new Error("country_shapes_unavailable");
        const shapes = (await response.json()) as CountryShapes;
        if (cancelled) return;
        const countryLabels = countryLabelsOf(shapes);
        map = new maplibre.Map({
          container,
          style: mapStyle(shapes),
          center: MAP_VIEW.center,
          zoom: MAP_VIEW.zoom,
          minZoom: MAP_VIEW.minZoom,
          maxZoom: MAP_VIEW.maxZoom,
          attributionControl: { compact: true },
          reduceMotion: reducedMotion,
          cooperativeGestures: window.matchMedia("(pointer: coarse)").matches,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          renderWorldCopies: false,
          locale: {
            "CooperativeGesturesHandler.MobileHelpText": latest.current.t("twoFingers"),
            "CooperativeGesturesHandler.WindowsHelpText": latest.current.t("ctrlScroll"),
            "CooperativeGesturesHandler.MacHelpText": latest.current.t("cmdScroll"),
          },
        });
        map.touchZoomRotate.disableRotation();
        mapRef.current = map;

        const updateLabels = () => {
          if (!map) return;
          const zoom = map.getZoom();
          const width = map.getContainer().clientWidth;
          const height = map.getContainer().clientHeight;
          for (const label of countryLabels) {
            const minZoom = MAP_VIEW.labelZoom[label.rank as 1 | 2 | 3] ?? MAP_VIEW.labelZoom[3];
            const visible =
              zoom >= minZoom && isOnScreen(map.project([label.longitude, label.latitude]), width, height);
            const existing = labelsRef.current.get(label.code);
            if (visible && !existing) {
              labelsRef.current.set(
                label.code,
                new maplibre.Marker({ element: labelElement(latest.current.countryName(label.code), label.rank) })
                  .setLngLat([label.longitude, label.latitude])
                  .addTo(map),
              );
            } else if (!visible && existing) {
              existing.remove();
              labelsRef.current.delete(label.code);
            }
          }
        };

        map.on("load", () => {
          if (cancelled) return;
          setStatus("ready");
          updateLabels();
        });
        map.on("moveend", updateLabels);
        map.on("error", (event) => {
          if ("sourceId" in event && event.sourceId === MAP_SOURCE_IDS.countries) setStatus("unavailable");
        });
      } catch {
        if (!cancelled) setStatus("unavailable");
      }
    }

    void start();
    const markers = markersRef.current;
    const labels = labelsRef.current;
    const roles = rolesRef.current;

    return () => {
      cancelled = true;
      markers.forEach((marker) => marker.remove());
      markers.clear();
      labels.forEach((label) => label.remove());
      labels.clear();
      roles.clear();
      map?.remove();
      mapRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    const previous = rolesRef.current;
    const next = countryRoles(values);
    for (const code of previous.keys()) {
      if (!next.has(code)) map.setFeatureState({ source: MAP_SOURCE_IDS.countries, id: code }, { role: null });
    }
    for (const [code, role] of next) {
      if (previous.get(code) !== role) map.setFeatureState({ source: MAP_SOURCE_IDS.countries, id: code }, { role });
    }
    rolesRef.current = next;
    map.getSource<GeoJSONSource>(MAP_SOURCE_IDS.areas)?.setData(areaCollectionOf(values));
  }, [values, status]);

  useEffect(() => {
    const map = mapRef.current;
    const MarkerClass = markerClassRef.current;
    if (!map || !MarkerClass || status !== "ready") return;
    const markers = markersRef.current;
    markers.forEach((marker) => marker.remove());
    markers.clear();
    for (const marker of markersOf(values)) {
      const title = marker.name || t("pinnedArea");
      const detail = marker.radiusKm === null ? null : t("markerRadius", { radius: marker.radiusKm });
      markers.set(
        marker.key,
        new MarkerClass({ element: markerElement(marker, marker.locationId === selectedLocationId, title, detail) })
          .setLngLat([marker.longitude, marker.latitude])
          .addTo(map),
      );
    }
  }, [values, status, selectedLocationId, t]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || focus === null) return;
    const camera = {
      center: [focus.longitude, focus.latitude] as [number, number],
      zoom: MAP_VIEW.focusZoom[focus.kind],
    };
    if (reducedMotion) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: MAP_VIEW.flyDurationMs, essential: false });
  }, [focus, status, reducedMotion]);

  const zoomBy = (delta: number) => {
    mapRef.current?.easeTo({
      zoom: mapRef.current.getZoom() + delta,
      duration: reducedMotion ? 0 : 300,
    });
  };

  const resetView = () => {
    const camera = { center: MAP_VIEW.center, zoom: MAP_VIEW.zoom };
    if (reducedMotion) mapRef.current?.jumpTo(camera);
    else mapRef.current?.flyTo({ ...camera, duration: MAP_VIEW.flyDurationMs, essential: false });
  };

  return (
    <div
      className={cn("relative isolate -mx-5 h-[24rem] overflow-hidden sm:mx-0 sm:h-[30rem] sm:rounded-2xl sm:border", className)}
      style={
        {
          "--map-include": MAP_COLORS.include,
          "--map-exclude": MAP_COLORS.exclude,
          backgroundColor: MAP_COLORS.ocean,
        } as React.CSSProperties
      }>
      <div
        ref={containerRef}
        role="region"
        aria-label={t("label")}
        aria-describedby="geography-map-help"
        className="absolute inset-0 [&_.maplibregl-canvas]:outline-none [&_.maplibregl-ctrl-attrib]:bg-background/70! [&_.maplibregl-ctrl-attrib]:text-muted-foreground!"
      />
      <p id="geography-map-help" className="sr-only">
        {t("help")}
      </p>
      {status === "loading" ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          {t("loading")}
        </div>
      ) : null}
      {status === "unavailable" ? (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background p-6 text-center">
          <MapIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">{t("unavailableTitle")}</p>
          <p className="max-w-sm text-sm text-pretty text-muted-foreground">{t("unavailableBody")}</p>
        </div>
      ) : null}
      {status === "ready" ? (
        <div className="absolute right-3 bottom-10 flex flex-col gap-1.5">
          <Button type="button" size="icon-sm" variant="outline" className={CONTROL_CLASS} aria-label={t("zoomIn")} onClick={() => zoomBy(1)}>
            <PlusIcon />
          </Button>
          <Button type="button" size="icon-sm" variant="outline" className={CONTROL_CLASS} aria-label={t("zoomOut")} onClick={() => zoomBy(-1)}>
            <MinusIcon />
          </Button>
          <Button type="button" size="icon-sm" variant="outline" className={CONTROL_CLASS} aria-label={t("resetView")} onClick={resetView}>
            <MapIcon />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
