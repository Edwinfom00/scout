"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  StyleSpecification,
} from "maplibre-gl";
import { FocusIcon, MapIcon, MinusIcon, PlusIcon } from "lucide-react";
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
  MAP_LAYER_IDS,
  MAP_SOURCE_IDS,
  MAP_VIEW,
  type MapPalette,
} from "@/modules/onboarding/constants/geography";
import { useMapPalette } from "@/modules/onboarding/hooks/use-map-palette";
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
  onCountryPick: (code: string) => void;
  sidePanels: MapSidePanels;
  className?: string;
  controlsClassName?: string;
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

const CONTROL_CLASS = "border bg-background/80 shadow-sm backdrop-blur hover:bg-muted";

const MAP_PADDING = {
  compact: { top: 120, bottom: 48, left: 48, right: 72 },
  wide: { top: 130, bottom: 64, left: 368, right: 416 },
  widest: { top: 130, bottom: 64, left: 400, right: 464 },
};

export type MapSidePanels = { left: boolean; right: boolean };

function mapPadding(panels: MapSidePanels) {
  const compact = MAP_PADDING.compact;
  const wide = window.matchMedia("(min-width: 96rem)").matches
    ? MAP_PADDING.widest
    : window.matchMedia("(min-width: 80rem)").matches
      ? MAP_PADDING.wide
      : null;
  if (!wide) return compact;
  return {
    top: wide.top,
    bottom: wide.bottom,
    left: panels.left ? wide.left : compact.left,
    right: panels.right ? wide.right : compact.right,
  };
}

type Bounds = [[number, number], [number, number]];

function boundsOf(points: [number, number][]): Bounds | null {
  if (points.length === 0) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [longitude, latitude] of points) {
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return [
    [west, south],
    [east, north],
  ];
}

function placePointsOf(values: GeographyDraftValues, anchors: Map<string, [number, number]>) {
  const points: [number, number][] = markersOf(values).map((marker) => [marker.longitude, marker.latitude]);
  for (const code of countryRoles(values).keys()) {
    const anchor = anchors.get(code);
    if (anchor) points.push(anchor);
  }
  return points;
}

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
    "pointer-events-none font-medium tracking-wide whitespace-nowrap text-slate-500 uppercase select-none [text-shadow:0_1px_2px_rgba(255,255,255,0.95)] dark:text-white/75 dark:[text-shadow:0_1px_3px_rgba(0,0,0,0.95)]",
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

function hoverColor(palette: MapPalette) {
  return [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    palette.landHover,
    palette.land,
  ] as unknown as string;
}

function countriesFillColor(palette: MapPalette) {
  return roleColor(hoverColor(palette), {
    include: palette.includeFill,
    remote: palette.remoteFill,
    exclude: palette.excludeFill,
  });
}

function areaColor(palette: MapPalette) {
  return ["match", ["get", "role"], "exclude", palette.exclude, palette.include] as unknown as string;
}

function applyPalette(map: MapLibreMap, palette: MapPalette) {
  map.setPaintProperty("ocean", "background-color", palette.ocean);
  map.setPaintProperty(MAP_LAYER_IDS.graticule, "line-color", palette.graticule);
  map.setPaintProperty(MAP_LAYER_IDS.countriesFill, "fill-color", countriesFillColor(palette));
  map.setPaintProperty(MAP_LAYER_IDS.countriesLine, "line-color", roleColor(palette.border, palette));
  map.setPaintProperty(MAP_LAYER_IDS.areasFill, "fill-color", areaColor(palette));
  map.setPaintProperty(MAP_LAYER_IDS.areasLine, "line-color", areaColor(palette));
}

function mapStyle(countries: CountryShapes, palette: MapPalette): StyleSpecification {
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
        paint: { "background-color": palette.ocean },
      },
      {
        id: MAP_LAYER_IDS.graticule,
        type: "line",
        source: MAP_SOURCE_IDS.graticule,
        paint: { "line-color": palette.graticule, "line-width": 0.6 },
      },
      {
        id: MAP_LAYER_IDS.countriesFill,
        type: "fill",
        source: MAP_SOURCE_IDS.countries,
        paint: {
          "fill-color": countriesFillColor(palette),
        },
      },
      {
        id: MAP_LAYER_IDS.countriesLine,
        type: "line",
        source: MAP_SOURCE_IDS.countries,
        paint: {
          "line-color": roleColor(palette.border, palette),
          "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 5, 1.1, 9, 1.6],
        },
      },
      {
        id: MAP_LAYER_IDS.areasFill,
        type: "fill",
        source: MAP_SOURCE_IDS.areas,
        paint: {
          "fill-color": areaColor(palette),
          "fill-opacity": 0.2,
        },
      },
      {
        id: MAP_LAYER_IDS.areasLine,
        type: "line",
        source: MAP_SOURCE_IDS.areas,
        paint: {
          "line-color": areaColor(palette),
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
  const halo = document.createElement("span");
  halo.className = cn(
    "absolute inset-0 rounded-full bg-current opacity-25",
    selected && "-inset-1.5 opacity-35",
  );
  element.append(halo);
  const dot = document.createElement("span");
  dot.className = cn(
    "relative size-3 rounded-full border-2 border-white bg-current shadow-[0_0_10px_currentColor]",
    selected && "size-3.5",
    marker.role === "exclude" && "rotate-45 rounded-[3px]",
  );
  element.append(dot);
  if (!selected) {
    const name = document.createElement("span");
    name.className =
      "absolute top-1/2 left-full ml-0.5 -translate-y-1/2 text-[11px] font-semibold whitespace-nowrap text-slate-900 [text-shadow:0_1px_2px_rgba(255,255,255,0.95)] dark:text-white dark:[text-shadow:0_1px_3px_rgba(0,0,0,0.95)]";
    name.textContent = title;
    element.append(name);
  }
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
  onCountryPick,
  sidePanels,
  className,
  controlsClassName,
}: GeographyMapProps) {
  const t = useTranslations("onboarding.geography.map");
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerClassRef = useRef<typeof Marker | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const labelsRef = useRef(new Map<string, Marker>());
  const rolesRef = useRef(new Map<string, string>());
  const [anchors, setAnchors] = useState(() => new Map<string, [number, number]>());
  const [status, setStatus] = useState<MapStatus>("loading");
  const palette = useMapPalette();
  const latest = useRef({ t, countryName, values, onCountryPick, sidePanels, palette });

  useEffect(() => {
    latest.current = { t, countryName, values, onCountryPick, sidePanels, palette };
  });

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    applyPalette(map, palette);
  }, [palette, status]);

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
        const countryAnchors = new Map<string, [number, number]>(
          countryLabels.map((label) => [label.code, [label.longitude, label.latitude]]),
        );
        map = new maplibre.Map({
          container,
          style: mapStyle(shapes, latest.current.palette),
          bounds: MAP_VIEW.worldBounds,
          fitBoundsOptions: { padding: mapPadding(latest.current.sidePanels) },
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
          if (cancelled || !map) return;
          const places = boundsOf(placePointsOf(latest.current.values, countryAnchors));
          map.fitBounds(places ?? MAP_VIEW.worldBounds, {
            padding: mapPadding(latest.current.sidePanels),
            maxZoom: MAP_VIEW.fitMaxZoom,
            animate: false,
          });
          setAnchors(countryAnchors);
          setStatus("ready");
          updateLabels();
        });
        map.on("moveend", updateLabels);

        let hovered: string | null = null;
        const setHovered = (code: string | null) => {
          if (!map || hovered === code) return;
          if (hovered) map.setFeatureState({ source: MAP_SOURCE_IDS.countries, id: hovered }, { hover: false });
          hovered = code;
          if (code) map.setFeatureState({ source: MAP_SOURCE_IDS.countries, id: code }, { hover: true });
          map.getCanvas().style.cursor = code ? "pointer" : "";
        };
        map.on("mousemove", MAP_LAYER_IDS.countriesFill, (event) => {
          const code = String(event.features?.[0]?.id ?? "");
          setHovered(/^[A-Z]{2}$/.test(code) ? code : null);
        });
        map.on("mouseleave", MAP_LAYER_IDS.countriesFill, () => setHovered(null));
        map.on("click", MAP_LAYER_IDS.countriesFill, (event) => {
          const code = String(event.features?.[0]?.id ?? "");
          if (/^[A-Z]{2}$/.test(code)) latest.current.onCountryPick(code);
        });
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
      padding: mapPadding(latest.current.sidePanels),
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

  const frame = (bounds: Bounds) => {
    mapRef.current?.fitBounds(bounds, {
      padding: mapPadding(sidePanels),
      maxZoom: MAP_VIEW.fitMaxZoom,
      duration: reducedMotion ? 0 : MAP_VIEW.flyDurationMs,
    });
  };

  const placeBounds = boundsOf(placePointsOf(values, anchors));

  return (
    <div
      className={cn(
        "relative isolate -mx-5 h-[24rem] overflow-hidden shadow-sm sm:mx-0 sm:h-[30rem] sm:rounded-2xl sm:border",
        className,
      )}
      style={
        {
          "--map-include": palette.include,
          "--map-exclude": palette.exclude,
          backgroundColor: palette.ocean,
        } as React.CSSProperties
      }>
      <div className="absolute inset-0">
        <div
          ref={containerRef}
          role="region"
          aria-label={t("label")}
          aria-describedby="geography-map-help"
          className="size-full [&_.maplibregl-canvas]:outline-none [&_.maplibregl-ctrl-attrib]:bg-background/70! [&_.maplibregl-ctrl-attrib]:text-muted-foreground!"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-slate-900/10 to-transparent dark:from-black/45"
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
        <div className={cn("absolute right-3 bottom-10 z-10 flex flex-col gap-1.5", controlsClassName)}>
          <Button type="button" size="icon-sm" variant="outline" className={CONTROL_CLASS} aria-label={t("zoomIn")} onClick={() => zoomBy(1)}>
            <PlusIcon />
          </Button>
          <Button type="button" size="icon-sm" variant="outline" className={CONTROL_CLASS} aria-label={t("zoomOut")} onClick={() => zoomBy(-1)}>
            <MinusIcon />
          </Button>
          {placeBounds ? (
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              className={CONTROL_CLASS}
              aria-label={t("fitPlaces")}
              title={t("fitPlaces")}
              onClick={() => frame(placeBounds)}>
              <FocusIcon />
            </Button>
          ) : null}
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className={CONTROL_CLASS}
            aria-label={t("resetView")}
            title={t("resetView")}
            onClick={() => frame(MAP_VIEW.worldBounds)}>
            <MapIcon />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
