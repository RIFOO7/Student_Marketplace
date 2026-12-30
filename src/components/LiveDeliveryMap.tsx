import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  SEU_CAMPUS_CENTER,
  SEU_CAMPUS_RADIUS_METERS,
  isInsideSeuCampus,
} from '../lib/constants';

interface LatLngPoint {
  lat: number;
  lng: number;
}

export function LiveDeliveryMap({
  courier,
  accuracy = 0,
  isSharing = false,
  dropoff,
  allowDropoffPick = false,
  onPickDropoff,
  onPickOutsideCampus,
}: {
  courier: LatLngPoint | null;
  accuracy?: number;
  isSharing?: boolean;
  dropoff?: LatLngPoint | null;
  allowDropoffPick?: boolean;
  onPickDropoff?: (lat: number, lng: number) => void;
  onPickOutsideCampus?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const courierMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);
  const hasFittedRef = useRef(false);
  const pickCbRef = useRef(onPickDropoff);
  const outsideCbRef = useRef(onPickOutsideCampus);
  pickCbRef.current = onPickDropoff;
  outsideCbRef.current = onPickOutsideCampus;

  // Initialize Leaflet map once, centered and bounded on Southeast University Campus
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const defaultCenter: [number, number] = courier && isInsideSeuCampus(courier.lat, courier.lng)
      ? [courier.lat, courier.lng]
      : dropoff && isInsideSeuCampus(dropoff.lat, dropoff.lng)
      ? [dropoff.lat, dropoff.lng]
      : [SEU_CAMPUS_CENTER.lat, SEU_CAMPUS_CENTER.lng];

    const campusBounds = L.latLngBounds(
      [SEU_CAMPUS_CENTER.lat - 0.006, SEU_CAMPUS_CENTER.lng - 0.006],
      [SEU_CAMPUS_CENTER.lat + 0.006, SEU_CAMPUS_CENTER.lng + 0.006],
    );

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 17,
      minZoom: 15,
      maxZoom: 19,
      maxBounds: campusBounds,
      maxBoundsViscosity: 0.85,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    // Highlight the allowed Southeast University Campus delivery zone
    L.circle([SEU_CAMPUS_CENTER.lat, SEU_CAMPUS_CENTER.lng], {
      radius: SEU_CAMPUS_RADIUS_METERS,
      color: '#5E7361',
      fillColor: '#D4C4A8',
      fillOpacity: 0.08,
      weight: 2,
      dashArray: '6 6',
    })
      .addTo(map)
      .bindTooltip('Southeast University Campus delivery zone', { direction: 'top' });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (allowDropoffPick && pickCbRef.current) {
        if (!isInsideSeuCampus(e.latlng.lat, e.latlng.lng)) {
          outsideCbRef.current?.();
          return;
        }
        pickCbRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      courierMarkerRef.current = null;
      accuracyCircleRef.current = null;
      dropoffMarkerRef.current = null;
      lineRef.current = null;
      hasFittedRef.current = false;
    };
  }, [allowDropoffPick]);

  // Sync live markers, accuracy ring, and route line
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (courier) {
      const courierIcon = L.divIcon({
        className: 'nirvor-courier-icon',
        html: `<div style="width:22px;height:22px;border-radius:9999px;background:${
          isSharing ? '#D4C4A8' : '#5E7361'
        };border:3px solid #ffffff;box-shadow:0 2px 10px rgba(47,62,50,0.42);"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      if (!courierMarkerRef.current) {
        courierMarkerRef.current = L.marker([courier.lat, courier.lng], { icon: courierIcon })
          .addTo(map)
          .bindTooltip(isSharing ? 'Solver (Live)' : 'Solver (Last pin)', { direction: 'top', offset: [0, -10] });
      } else {
        courierMarkerRef.current.setLatLng([courier.lat, courier.lng]);
        courierMarkerRef.current.setIcon(courierIcon);
        courierMarkerRef.current.setTooltipContent(isSharing ? 'Solver (Live)' : 'Solver (Last pin)');
      }

      if (accuracy > 0 && accuracy <= 2000) {
        if (!accuracyCircleRef.current) {
          accuracyCircleRef.current = L.circle([courier.lat, courier.lng], {
            radius: accuracy,
            color: '#5E7361',
            fillColor: '#D4C4A8',
            fillOpacity: 0.12,
            weight: 1,
          }).addTo(map);
        } else {
          accuracyCircleRef.current.setLatLng([courier.lat, courier.lng]);
          accuracyCircleRef.current.setRadius(accuracy);
        }
      } else if (accuracyCircleRef.current) {
        accuracyCircleRef.current.remove();
        accuracyCircleRef.current = null;
      }
    }

    if (dropoff) {
      const dropIcon = L.divIcon({
        className: 'nirvor-dropoff-icon',
        html: `<div style="width:20px;height:20px;border-radius:6px 6px 6px 0;transform:rotate(-45deg);background:#2F3E32;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 20],
      });
      if (!dropoffMarkerRef.current) {
        dropoffMarkerRef.current = L.marker([dropoff.lat, dropoff.lng], { icon: dropIcon })
          .addTo(map)
          .bindTooltip('Drop-off', { direction: 'top', offset: [0, -18] });
      } else {
        dropoffMarkerRef.current.setLatLng([dropoff.lat, dropoff.lng]);
      }
    } else if (dropoffMarkerRef.current) {
      dropoffMarkerRef.current.remove();
      dropoffMarkerRef.current = null;
    }

    if (courier && dropoff) {
      const pts: [number, number][] = [
        [courier.lat, courier.lng],
        [dropoff.lat, dropoff.lng],
      ];
      if (!lineRef.current) {
        lineRef.current = L.polyline(pts, {
          color: '#5E7361',
          weight: 3,
          dashArray: '6 8',
          opacity: 0.85,
        }).addTo(map);
      } else {
        lineRef.current.setLatLngs(pts);
      }
    } else if (lineRef.current) {
      lineRef.current.remove();
      lineRef.current = null;
    }

    if (!hasFittedRef.current) {
      if (courier && dropoff) {
        map.fitBounds(
          L.latLngBounds([courier.lat, courier.lng], [dropoff.lat, dropoff.lng]),
          { padding: [48, 48], maxZoom: 16 },
        );
        hasFittedRef.current = true;
      } else if (courier) {
        map.setView([courier.lat, courier.lng], 15);
        hasFittedRef.current = true;
      } else if (dropoff) {
        map.setView([dropoff.lat, dropoff.lng], 15);
        hasFittedRef.current = true;
      }
    }
  }, [courier, accuracy, isSharing, dropoff]);

  return (
    <div
      ref={containerRef}
      className={`h-[360px] sm:h-[440px] w-full rounded-xl overflow-hidden border border-[#D4C4A8] dark:border-[#4A564A] z-0 ${
        allowDropoffPick ? 'cursor-crosshair' : ''
      }`}
    />
  );
}
