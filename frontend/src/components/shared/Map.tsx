import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapProps {
  center: [number, number];
  zoom?: number;
  markers?: Array<{
    id: string;
    position: [number, number];
    severity: string;
    address: string;
    status: string;
    onClick?: () => void;
  }>;
  clusters?: Array<{
    id: string;
    position: [number, number];
    count: number;
    onClick?: () => void;
  }>;
  onMapClick?: (lat: number, lng: number) => void;
  height?: string;
}

export const Map: React.FC<MapProps> = ({
  center,
  zoom = 13,
  markers = [],
  clusters = [],
  onMapClick,
  height = '500px'
}) => {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current).setView(center, zoom);

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19
    }).addTo(map);

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      attribution: '',
      maxZoom: 19
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);

    if (onMapClick) {
      map.on('click', (e) => {
        onMapClick(e.latlng.lat, e.latlng.lng);
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
    };
  }, []);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, zoom);
    }
  }, [center, zoom]);

  useEffect(() => {
    if (!markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    markers.forEach(marker => {
      const color = getSeverityColor(marker.severity);
      const icon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            background: ${color};
            width: 32px;
            height: 32px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 3px solid white;
            box-shadow: 0 3px 10px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="transform: rotate(45deg); color: white; font-size: 16px;">L</span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
      });

      const leafletMarker = L.marker(marker.position, { icon })
        .bindPopup(`
          <div style="min-width: 200px;">
            <div style="font-weight: bold; color: ${color}; margin-bottom: 8px;">
              ${marker.severity} LEAK
            </div>
            <div style="font-size: 14px; margin-bottom: 4px;">
              📍 ${marker.address}
            </div>
            <div style="font-size: 12px; color: #666;">
              Status: <span style="
                background: ${getStatusColor(marker.status)};
                color: white;
                padding: 2px 8px;
                border-radius: 4px;
                font-size: 11px;
              ">${marker.status}</span>
            </div>
          </div>
        `);

      if (marker.onClick) {
        leafletMarker.on('click', marker.onClick);
      }

      leafletMarker.addTo(markersLayerRef.current!);
    });

    clusters.forEach(cluster => {
      const icon = L.divIcon({
        className: 'custom-cluster',
        html: `
          <div style="
            background: linear-gradient(135deg, #0091ea 0%, #006db3 100%);
            width: 50px;
            height: 50px;
            border-radius: 50%;
            border: 4px solid white;
            box-shadow: 0 4px 15px rgba(0,145,234,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            color: white;
            font-size: 18px;
          ">
            ${cluster.count}
          </div>
        `,
        iconSize: [50, 50],
        iconAnchor: [25, 25]
      });

      const clusterMarker = L.marker(cluster.position, { icon })
        .bindPopup(`
          <div style="text-align: center; padding: 8px;">
            <div style="font-weight: bold; font-size: 16px; margin-bottom: 8px;">
              Cluster of ${cluster.count} leaks
            </div>
            <div style="font-size: 12px; color: #666;">
              Click marker for details
            </div>
          </div>
        `);

      if (cluster.onClick) {
        clusterMarker.on('click', cluster.onClick);
      }

      clusterMarker.addTo(markersLayerRef.current!);
    });
  }, [markers, clusters]);

  return (
    <div 
      ref={mapContainerRef} 
      style={{ height, width: '100%', borderRadius: '8px', overflow: 'hidden' }}
    />
  );
};

function getSeverityColor(severity: string): string {
  const colors: { [key: string]: string } = {
    MINOR: '#10b981',
    MODERATE: '#f59e0b',
    SEVERE: '#ef4444',
    CRITICAL: '#991b1b'
  };
  return colors[severity] || '#6b7280';
}

function getStatusColor(status: string): string {
  const colors: { [key: string]: string } = {
    REPORTED: '#3b82f6',
    VERIFIED: '#8b5cf6',
    IN_PROGRESS: '#f59e0b',
    RESOLVED: '#10b981',
    REJECTED: '#ef4444'
  };
  return colors[status] || '#6b7280';
}