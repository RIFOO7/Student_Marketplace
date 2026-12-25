import { useEffect, useRef } from 'react';
import L from 'leaflet';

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
}: {
  courier: LatLngPoint | null;
  accuracy?: number;
  isSharing?: boolean;
  dropoff?: LatLngPoint | null;
  allowDropoffPick?: boolean;
  onPickDropoff?: (lat: number, lng: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const courierMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);
  const hasFittedRef = useRef(false);
  const pickCbRef = useRef(onPickDropoff);
  pickCbRef.current = onPickDropoff;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const defaultCenter: [number, number] = courier
      ? [courier.lat, courier.lng]
      : dropoff
      ? [dropoff.lat, dropoff.lng]
      : [23.7654, 90.4063]; // SEU Tejgaon area, Dhaka

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (allowDropoffPick && pickCbRef.current) {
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
          isSharing ? '#10B981' : '#64748B'
        };border:3px solid #ffffff;box-shadow:0 2px 10px rgba(6,78,59,0.45);"></div>`,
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
            color: '#087F5B',
            fillColor: '#10B981',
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
        html: `<div style="width:20px;height:20px;border-radius:6px 6px 6px 0;transform:rotate(-45deg);background:#064E3B;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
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
          color: '#087F5B',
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
      className={`h-[360px] sm:h-[440px] w-full rounded-xl overflow-hidden border border-[#E2E8E5] dark:border-[#344A40] z-0 ${
        allowDropoffPick ? 'cursor-crosshair' : ''
      }`}
    />
  );
}
