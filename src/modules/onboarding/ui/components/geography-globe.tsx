"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  StyleSpecification,
} from "maplibre-gl";
import {
  GlobeIcon,
  MinusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  COUNTRY_SHAPES_ATTRIBUTION,
  CITY_POINTS_ROUTE,
  COUNTRY_SHAPES_ROUTE,
  COUNTRY_SHAPES_VERSION,
  PLACE_DATA_ATTRIBUTION,
} from "@/modules/geography/constants/places";
import type {
  GeographyMapMode,
  GeographyPickTool,
} from "@/modules/onboarding/@types";
import {
  GLOBE_COLORS,
  GLOBE_LAYER_IDS,
  GLOBE_SOURCE_IDS,
  GLOBE_VIEW,
} from "@/modules/onboarding/constants/geography";
import {
  countryRoleOf,
  wrapLongitude,
  type GeographyDraftValues,
  type LocationRole,
} from "@/modules/onboarding/hooks/geography-draft";
import {
  areaCollectionOf,
  graticuleOf,
  markersOf,
  type GlobeMarker,
} from "@/modules/onboarding/ui/components/globe-geometry";

export type GlobeFocus = {
  key: number;
  latitude: number;
  longitude: number;
  kind: keyof typeof GLOBE_VIEW.focusZoom;
};

type GeographyGlobeProps = {
  values: GeographyDraftValues;
  mode: GeographyMapMode;
  tool: GeographyPickTool;
  focus: GlobeFocus | null;
  reducedMotion: boolean;
  selectedLocationId: string | null;
  onCountryPick: (code: string) => void;
  onCityPick: (city: GlobeCity) => void;
  onPointPick: (latitude: number, longitude: number) => void;
  onMarkerSelect: (role: LocationRole, locationId: string) => void;
  countryName: (code: string) => string;
  className?: string;
};

type GlobeStatus = "loading" | "ready" | "unavailable";

const MAP_MODE_COLORS: Record<GeographyMapMode, string> = {
  include: GLOBE_COLORS.include,
  remote: GLOBE_COLORS.remote,
  exclude: GLOBE_COLORS.exclude,
};

const RADAR_RINGS: Record<string, number> = {
  primary: 3,
  preferred: 2,
  acceptable: 1,
};

const EMPTY_COLLECTION = { type: "FeatureCollection" as const, features: [] };

type CountryShapes = {
  type: "FeatureCollection";
  features: {
    properties: { code: string; labelLongitude: number; labelLatitude: number; labelRank: number };
  }[];
};

export type GlobeCity = {
  placeId: string;
  name: string;
  countryCode: string;
  latitude: number;
  longitude: number;
};

type CityPoints = {
  type: "FeatureCollection";
  features: {
    properties: { placeId: string; name: string; countryCode: string; tier: number; population: number };
    geometry: { type: "Point"; coordinates: [number, number] };
  }[];
};

const CITY_LAYER_IDS = ([1, 2, 3] as const).map((tier) => `${GLOBE_LAYER_IDS.cities}-${tier}`);

const EMPTY_CITIES: CityPoints = { type: "FeatureCollection", features: [] };

async function loadCityPoints(): Promise<CityPoints> {
  try {
    const response = await fetch(`${CITY_POINTS_ROUTE}?v=${COUNTRY_SHAPES_VERSION}`);
    return response.ok ? ((await response.json()) as CityPoints) : EMPTY_CITIES;
  } catch {
    return EMPTY_CITIES;
  }
}

function cityLabelElement(name: string) {
  const element = document.createElement("span");
  element.setAttribute("aria-hidden", "true");
  element.className =
    "pointer-events-none pl-2 text-[11px] font-medium whitespace-nowrap text-white/85 select-none [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]";
  element.textContent = name;
  return element;
}

type CountryLabel = { code: string; longitude: number; latitude: number; rank: number };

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

function globeStyle(countries: CountryShapes, cities: CityPoints): StyleSpecification {
  return {
    version: 8,
    projection: { type: "globe" },
    sky: {
      "sky-color": GLOBE_COLORS.sky,
      "horizon-color": GLOBE_COLORS.horizon,
      "fog-color": GLOBE_COLORS.fog,
      "sky-horizon-blend": 0.7,
      "horizon-fog-blend": 0.6,
      "fog-ground-blend": 0.9,
      "atmosphere-blend": [
        "interpolate",
        ["linear"],
        ["zoom"],
        0,
        1,
        4,
        0.9,
        7,
        0,
      ],
    },
    sources: {
      [GLOBE_SOURCE_IDS.countries]: {
        type: "geojson",
        data: countries as unknown as GeoJSON.FeatureCollection,
        promoteId: "code",
        attribution: `${COUNTRY_SHAPES_ATTRIBUTION} · ${PLACE_DATA_ATTRIBUTION}`,
      },
      [GLOBE_SOURCE_IDS.graticule]: { type: "geojson", data: graticuleOf() },
      [GLOBE_SOURCE_IDS.areas]: { type: "geojson", data: EMPTY_COLLECTION },
      [GLOBE_SOURCE_IDS.cities]: { type: "geojson", data: cities as unknown as GeoJSON.FeatureCollection },
    },
    layers: [
      {
        id: "ocean",
        type: "background",
        paint: { "background-color": GLOBE_COLORS.ocean },
      },
      {
        id: GLOBE_LAYER_IDS.graticule,
        type: "line",
        source: GLOBE_SOURCE_IDS.graticule,
        paint: { "line-color": GLOBE_COLORS.graticule, "line-width": 0.6 },
      },
      {
        id: GLOBE_LAYER_IDS.countriesFill,
        type: "fill",
        source: GLOBE_SOURCE_IDS.countries,
        paint: {
          "fill-color": [
            "case",
            ["==", ["feature-state", "role"], "exclude"],
            GLOBE_COLORS.excludeFill,
            ["==", ["feature-state", "role"], "include"],
            GLOBE_COLORS.includeFill,
            ["==", ["feature-state", "role"], "remote"],
            GLOBE_COLORS.remoteFill,
            ["boolean", ["feature-state", "hover"], false],
            GLOBE_COLORS.landHover,
            GLOBE_COLORS.land,
          ],
        },
      },
      {
        id: GLOBE_LAYER_IDS.countriesLine,
        type: "line",
        source: GLOBE_SOURCE_IDS.countries,
        paint: {
          "line-color": [
            "case",
            ["==", ["feature-state", "role"], "exclude"],
            GLOBE_COLORS.exclude,
            ["==", ["feature-state", "role"], "include"],
            GLOBE_COLORS.include,
            ["==", ["feature-state", "role"], "remote"],
            GLOBE_COLORS.remote,
            GLOBE_COLORS.border,
          ],
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            0,
            0.4,
            5,
            1.1,
            9,
            1.6,
          ],
        },
      },
      {
        id: GLOBE_LAYER_IDS.areasFill,
        type: "fill",
        source: GLOBE_SOURCE_IDS.areas,
        paint: {
          "fill-color": [
            "match",
            ["get", "role"],
            "exclude",
            GLOBE_COLORS.exclude,
            GLOBE_COLORS.include,
          ],
          "fill-opacity": 0.2,
        },
      },
      {
        id: GLOBE_LAYER_IDS.areasLine,
        type: "line",
        source: GLOBE_SOURCE_IDS.areas,
        paint: {
          "line-color": [
            "match",
            ["get", "role"],
            "exclude",
            GLOBE_COLORS.exclude,
            GLOBE_COLORS.include,
          ],
          "line-width": 1.5,
          "line-opacity": 0.9,
        },
      },
      ...([1, 2, 3] as const).map((tier) => ({
        id: `${GLOBE_LAYER_IDS.cities}-${tier}`,
        type: "circle" as const,
        source: GLOBE_SOURCE_IDS.cities,
        minzoom: GLOBE_VIEW.cityZoom[tier],
        filter: ["==", ["get", "tier"], tier] as ["==", ["get", string], number],
        paint: {
          "circle-color": GLOBE_COLORS.city,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 4 - tier * 0.6, 8, 6 - tier] as unknown as number,
          "circle-opacity": 0.9,
          "circle-stroke-color": GLOBE_COLORS.ocean,
          "circle-stroke-width": 1,
        },
      })),
    ],
  };
}

function countryRoles(values: GeographyDraftValues, codes: Iterable<string>) {
  const roles = new Map<string, string>();
  for (const code of codes) {
    const role = countryRoleOf(values, code);
    if (role) roles.set(code, role);
  }
  return roles;
}

function candidateCountryCodes(values: GeographyDraftValues) {
  const codes = new Set(values.remoteCountries);
  for (const location of [...values.includes, ...values.excludes]) {
    if (location.place.kind === "country" && location.place.countryCode)
      codes.add(location.place.countryCode);
  }
  return codes;
}

function markerElement(
  marker: GlobeMarker,
  selected: boolean,
  reducedMotion: boolean,
  label: string,
  tooltip: { title: string; detail: string | null },
) {
  const element = document.createElement("button");
  element.type = "button";
  element.setAttribute("aria-label", label);
  element.className = cn(
    "group/marker relative flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white",
    marker.role === "exclude"
      ? "text-(--globe-exclude)"
      : "text-(--globe-include)",
  );
  const rings =
    marker.role === "exclude"
      ? 0
      : (RADAR_RINGS[marker.priority ?? "acceptable"] ?? 1);
  for (let ring = 0; ring < rings; ring += 1) {
    const span = document.createElement("span");
    span.setAttribute("aria-hidden", "true");
    span.className = cn(
      "absolute inset-2 rounded-full border border-current opacity-60",
      reducedMotion ? "scale-125" : "animate-ping",
    );
    span.style.animationDuration = `${2.4 + ring * 0.6}s`;
    span.style.animationDelay = `${ring * 0.7}s`;
    span.style.transform = reducedMotion ? `scale(${1 + ring * 0.45})` : "";
    element.append(span);
  }
  if (marker.role === "include" && marker.priority === "primary") {
    const sweep = document.createElement("span");
    sweep.setAttribute("aria-hidden", "true");
    sweep.className = cn(
      "absolute inset-0 rounded-full opacity-50",
      reducedMotion ? "" : "animate-spin",
    );
    sweep.style.background =
      "conic-gradient(from 0deg, transparent 0deg, currentColor 50deg, transparent 90deg)";
    sweep.style.animationDuration = "3.2s";
    sweep.style.maskImage =
      "radial-gradient(circle, black 35%, transparent 72%)";
    element.append(sweep);
  }
  const dot = document.createElement("span");
  dot.setAttribute("aria-hidden", "true");
  dot.className = cn(
    "relative size-3 rounded-full border-2 border-white/90 bg-current shadow-[0_0_12px_currentColor] transition-transform group-hover/marker:scale-125",
    selected && "scale-150",
    marker.role === "exclude" && "rounded-[3px] rotate-45",
  );
  element.append(dot);
  if (selected) {
    const card = document.createElement("span");
    card.setAttribute("aria-hidden", "true");
    card.className =
      "pointer-events-none absolute bottom-full left-1/2 mb-1.5 flex -translate-x-1/2 flex-col rounded-lg border bg-popover/95 px-2.5 py-1.5 text-left whitespace-nowrap text-popover-foreground shadow-md backdrop-blur";
    const title = document.createElement("span");
    title.className = "text-xs font-semibold";
    title.textContent = tooltip.title;
    card.append(title);
    if (tooltip.detail) {
      const detail = document.createElement("span");
      detail.className = "text-[11px] text-muted-foreground";
      detail.textContent = tooltip.detail;
      card.append(detail);
    }
    element.append(card);
  }
  return element;
}

export function GeographyGlobe({
  values,
  mode,
  tool,
  focus,
  reducedMotion,
  selectedLocationId,
  onCountryPick,
  onCityPick,
  onPointPick,
  onMarkerSelect,
  countryName,
  className,
}: GeographyGlobeProps) {
  const t = useTranslations("onboarding.geography.globe");
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerClassRef = useRef<typeof Marker | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const labelsRef = useRef(new Map<string, Marker>());
  const cityLabelsRef = useRef(new Map<string, Marker>());
  const rolesRef = useRef(new Map<string, string>());
  const hoverRef = useRef<string | null>(null);
  const interactingRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<GlobeStatus>("loading");
  const [spinning, setSpinning] = useState(!reducedMotion);
  const spinActive = spinning && !reducedMotion;
  const latest = useRef({
    tool,
    onCountryPick,
    onCityPick,
    onPointPick,
    onMarkerSelect,
    spinActive,
    t,
    countryName,
  });

  useEffect(() => {
    latest.current = {
      tool,
      onCountryPick,
      onCityPick,
      onPointPick,
      onMarkerSelect,
      spinActive,
      t,
      countryName,
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let map: MapLibreMap | null = null;

    const spin = () => {
      const current = mapRef.current;
      if (!current || !latest.current.spinActive || interactingRef.current)
        return;
      if (current.getZoom() > GLOBE_VIEW.spinMaxZoom) return;
      const center = current.getCenter();
      center.lng -= GLOBE_VIEW.spinDegreesPerSecond;
      current.easeTo({
        center,
        duration: 1000,
        easing: (progress) => progress,
      });
    };

    const pause = () => {
      interactingRef.current = true;
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };

    const resume = () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = setTimeout(() => {
        interactingRef.current = false;
        spin();
      }, GLOBE_VIEW.spinResumeDelayMs);
    };

    async function start() {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled || !container) return;
        maplibre.setWorkerUrl(
          new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url)
            .href,
        );
        markerClassRef.current = maplibre.Marker;
        const [response, cities] = await Promise.all([
          fetch(`${COUNTRY_SHAPES_ROUTE}?v=${COUNTRY_SHAPES_VERSION}`),
          loadCityPoints(),
        ]);
        if (!response.ok) throw new Error("country_shapes_unavailable");
        const shapes = (await response.json()) as CountryShapes;
        if (cancelled) return;
        const countryLabels = countryLabelsOf(shapes);
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        map = new maplibre.Map({
          container,
          style: globeStyle(shapes, cities),
          center: GLOBE_VIEW.center,
          zoom: GLOBE_VIEW.zoom,
          minZoom: GLOBE_VIEW.minZoom,
          maxZoom: GLOBE_VIEW.maxZoom,
          attributionControl: { compact: true },
          reduceMotion: reducedMotion,
          cooperativeGestures: coarse,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          locale: {
            "CooperativeGesturesHandler.MobileHelpText": latest.current.t("twoFingers"),
            "CooperativeGesturesHandler.WindowsHelpText": latest.current.t("ctrlScroll"),
            "CooperativeGesturesHandler.MacHelpText": latest.current.t("cmdScroll"),
          },
        });
        mapRef.current = map;

        map.on("load", () => {
          if (cancelled) return;
          setStatus("ready");
          spin();
        });
        map.on("error", (event) => {
          if (
            "sourceId" in event &&
            event.sourceId === GLOBE_SOURCE_IDS.countries
          )
            setStatus("unavailable");
        });
        map.on("moveend", spin);
        const updateLabels = () => {
          if (!map) return;
          const zoom = map.getZoom();
          const width = map.getContainer().clientWidth;
          const height = map.getContainer().clientHeight;
          for (const label of countryLabels) {
            const minZoom = GLOBE_VIEW.labelZoom[label.rank as 1 | 2 | 3] ?? GLOBE_VIEW.labelZoom[3];
            const visible = zoom >= minZoom && isOnScreen(map.project([label.longitude, label.latitude]), width, height);
            const existing = labelsRef.current.get(label.code);
            if (visible && !existing) {
              const element = labelElement(latest.current.countryName(label.code), label.rank);
              labelsRef.current.set(
                label.code,
                new maplibre.Marker({ element, opacityWhenCovered: 0 })
                  .setLngLat([label.longitude, label.latitude])
                  .addTo(map),
              );
            } else if (!visible && existing) {
              existing.remove();
              labelsRef.current.delete(label.code);
            }
          }
        };
        const updateCityLabels = () => {
          if (!map) return;
          const zoom = map.getZoom();
          const width = map.getContainer().clientWidth;
          const height = map.getContainer().clientHeight;
          const wanted = new Set<string>();
          for (const city of cities.features) {
            if (wanted.size >= GLOBE_VIEW.cityLabelLimit) break;
            const tier = city.properties.tier as 1 | 2 | 3;
            if (zoom < (GLOBE_VIEW.cityZoom[tier] ?? GLOBE_VIEW.cityZoom[3])) continue;
            if (!isOnScreen(map.project(city.geometry.coordinates), width, height)) continue;
            wanted.add(city.properties.placeId);
            if (cityLabelsRef.current.has(city.properties.placeId)) continue;
            cityLabelsRef.current.set(
              city.properties.placeId,
              new maplibre.Marker({
                element: cityLabelElement(city.properties.name),
                anchor: "left",
                opacityWhenCovered: 0,
              })
                .setLngLat(city.geometry.coordinates)
                .addTo(map),
            );
          }
          for (const [placeId, marker] of cityLabelsRef.current) {
            if (wanted.has(placeId)) continue;
            marker.remove();
            cityLabelsRef.current.delete(placeId);
          }
        };
        map.on("load", updateCityLabels);
        map.on("moveend", updateCityLabels);
        for (const layer of CITY_LAYER_IDS) {
          map.on("mousemove", layer, () => {
            if (map && latest.current.tool !== "pin") map.getCanvas().style.cursor = "pointer";
          });
        }
        map.on("load", updateLabels);
        map.on("moveend", updateLabels);
        map.on("mousedown", pause);
        map.on("touchstart", pause);
        map.on("wheel", () => {
          pause();
          resume();
        });
        map.on("mouseup", resume);
        map.on("touchend", resume);
        map.on("dragend", resume);

        map.on("mousemove", GLOBE_LAYER_IDS.countriesFill, (event) => {
          const code = String(event.features?.[0]?.id ?? "");
          if (!map) return;
          map.getCanvas().style.cursor =
            latest.current.tool === "pin" ? "crosshair" : code ? "pointer" : "";
          if (hoverRef.current === code) return;
          if (hoverRef.current)
            map.setFeatureState(
              { source: GLOBE_SOURCE_IDS.countries, id: hoverRef.current },
              { hover: false },
            );
          hoverRef.current = code || null;
          if (code)
            map.setFeatureState(
              { source: GLOBE_SOURCE_IDS.countries, id: code },
              { hover: true },
            );
        });
        map.on("mouseleave", GLOBE_LAYER_IDS.countriesFill, () => {
          if (!map) return;
          map.getCanvas().style.cursor =
            latest.current.tool === "pin" ? "crosshair" : "";
          if (hoverRef.current)
            map.setFeatureState(
              { source: GLOBE_SOURCE_IDS.countries, id: hoverRef.current },
              { hover: false },
            );
          hoverRef.current = null;
        });
        map.on("click", (event) => {
          if (!map) return;
          if (latest.current.tool === "pin") {
            latest.current.onPointPick(
              event.lngLat.lat,
              wrapLongitude(event.lngLat.lng),
            );
            return;
          }
          const [city] = map.queryRenderedFeatures(
            [
              [event.point.x - 6, event.point.y - 6],
              [event.point.x + 6, event.point.y + 6],
            ],
            { layers: CITY_LAYER_IDS.filter((layer) => map?.getLayer(layer)) },
          );
          if (city && city.geometry.type === "Point") {
            const [longitude, latitude] = city.geometry.coordinates;
            latest.current.onCityPick({
              placeId: String(city.properties.placeId),
              name: String(city.properties.name),
              countryCode: String(city.properties.countryCode),
              latitude,
              longitude,
            });
            return;
          }
          const [feature] = map.queryRenderedFeatures(event.point, {
            layers: [GLOBE_LAYER_IDS.countriesFill],
          });
          const code = String(feature?.id ?? "");
          if (/^[A-Z]{2}$/.test(code)) latest.current.onCountryPick(code);
        });
      } catch {
        if (!cancelled) setStatus("unavailable");
      }
    }

    void start();
    const markers = markersRef.current;
    const roles = rolesRef.current;
    const labels = labelsRef.current;
    const cityLabels = cityLabelsRef.current;

    return () => {
      cancelled = true;
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      markers.forEach((marker) => marker.remove());
      markers.clear();
      labels.forEach((label) => label.remove());
      labels.clear();
      cityLabels.forEach((label) => label.remove());
      cityLabels.clear();
      roles.clear();
      map?.remove();
      mapRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    const previous = rolesRef.current;
    const next = countryRoles(values, candidateCountryCodes(values));
    for (const code of previous.keys()) {
      if (!next.has(code))
        map.setFeatureState(
          { source: GLOBE_SOURCE_IDS.countries, id: code },
          { role: null },
        );
    }
    for (const [code, role] of next) {
      if (previous.get(code) !== role)
        map.setFeatureState(
          { source: GLOBE_SOURCE_IDS.countries, id: code },
          { role },
        );
    }
    rolesRef.current = next;
    map
      .getSource<GeoJSONSource>(GLOBE_SOURCE_IDS.areas)
      ?.setData(areaCollectionOf(values));
  }, [values, status]);

  useEffect(() => {
    const map = mapRef.current;
    const MarkerClass = markerClassRef.current;
    if (!map || !MarkerClass || status !== "ready") return;
    const markers = markersRef.current;
    const wanted = markersOf(values);
    const wantedKeys = new Set(wanted.map((marker) => marker.key));
    for (const [key, marker] of markers) {
      marker.remove();
      if (!wantedKeys.has(key)) markers.delete(key);
    }
    for (const marker of wanted) {
      const name = marker.name || t("pinnedArea");
      const label = t(
        marker.role === "exclude" ? "markerExcluded" : "markerIncluded",
        { name },
      );
      const element = markerElement(
        marker,
        marker.locationId === selectedLocationId,
        reducedMotion,
        label,
        {
          title: name,
          detail:
            marker.radiusKm === null
              ? null
              : t("markerRadius", { radius: marker.radiusKm }),
        },
      );
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        latest.current.onMarkerSelect(marker.role, marker.locationId);
      });
      markers.set(
        marker.key,
        new MarkerClass({ element })
          .setLngLat([marker.longitude, marker.latitude])
          .addTo(map),
      );
    }
  }, [values, status, selectedLocationId, reducedMotion, t]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || focus === null) return;
    interactingRef.current = true;
    const camera = {
      center: [focus.longitude, focus.latitude] as [number, number],
      zoom: GLOBE_VIEW.focusZoom[focus.kind],
    };
    if (reducedMotion) map.jumpTo(camera);
    else
      map.flyTo({
        ...camera,
        duration: GLOBE_VIEW.flyDurationMs,
        essential: false,
      });
  }, [focus, status, reducedMotion]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    map.getCanvas().style.cursor = tool === "pin" ? "crosshair" : "";
  }, [tool, status]);

  useEffect(() => {
    if (spinActive && status === "ready" && mapRef.current) {
      interactingRef.current = false;
      const map = mapRef.current;
      const center = map.getCenter();
      if (map.getZoom() <= GLOBE_VIEW.spinMaxZoom) {
        center.lng -= GLOBE_VIEW.spinDegreesPerSecond;
        map.easeTo({ center, duration: 1000, easing: (progress) => progress });
      }
    }
  }, [spinActive, status]);

  const zoomBy = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    interactingRef.current = true;
    map.easeTo({
      zoom: map.getZoom() + delta,
      duration: reducedMotion ? 0 : 300,
    });
  };

  const resetView = () => {
    const map = mapRef.current;
    if (!map) return;
    interactingRef.current = false;
    const camera = { center: GLOBE_VIEW.center, zoom: GLOBE_VIEW.zoom };
    if (reducedMotion) map.jumpTo(camera);
    else
      map.flyTo({
        ...camera,
        duration: GLOBE_VIEW.flyDurationMs,
        essential: false,
      });
  };

  return (
    <div
      className={cn("relative isolate -mx-5 h-[24rem] sm:mx-0 sm:h-[30rem]", className)}
      style={
        {
          "--globe-include": GLOBE_COLORS.include,
          "--globe-exclude": GLOBE_COLORS.exclude,
          "--globe-mode": MAP_MODE_COLORS[mode],
        } as React.CSSProperties
      }>
      <div className="absolute inset-0">
        <div
          ref={containerRef}
          role="region"
          aria-label={t("label")}
          aria-describedby="geography-globe-help"
          className="size-full bg-transparent! [&_.maplibregl-canvas]:outline-none [&_.maplibregl-ctrl-attrib]:bg-background/70! [&_.maplibregl-ctrl-attrib]:text-muted-foreground!"
        />
      </div>
      <p id="geography-globe-help" className="sr-only">
        {t("help")}
      </p>
      {status === "loading" ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          {t("loading")}
        </div>
      ) : null}
      {status === "unavailable" ? (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <GlobeIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">{t("unavailableTitle")}</p>
          <p className="max-w-sm text-sm text-pretty text-muted-foreground">
            {t("unavailableBody")}
          </p>
        </div>
      ) : null}
      {status === "ready" ? (
        <div className="absolute right-3 bottom-10 flex flex-col gap-1.5 sm:right-0">
          {!reducedMotion ? (
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              className="border bg-background/70 shadow-xs backdrop-blur hover:bg-muted"
              aria-pressed={spinning}
              aria-label={spinning ? t("pauseRotation") : t("resumeRotation")}
              onClick={() => setSpinning((value) => !value)}>
              {spinning ? <PauseIcon /> : <PlayIcon />}
            </Button>
          ) : null}
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="border bg-background/70 shadow-xs backdrop-blur hover:bg-muted"
            aria-label={t("zoomIn")}
            onClick={() => zoomBy(1)}>
            <PlusIcon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="border bg-background/70 shadow-xs backdrop-blur hover:bg-muted"
            aria-label={t("zoomOut")}
            onClick={() => zoomBy(-1)}>
            <MinusIcon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="border bg-background/70 shadow-xs backdrop-blur hover:bg-muted"
            aria-label={t("resetView")}
            onClick={resetView}>
            <GlobeIcon />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
