'use client';

import { useState, useCallback } from 'react';

export interface GeolocationCoordinatesState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: number | null;
}

export interface UseGeolocationResult {
  coordinates: GeolocationCoordinatesState;
  isLocating: boolean;
  error: string | null;
  requestLocation: () => Promise<GeolocationCoordinatesState>;
}

export function useGeolocation(): UseGeolocationResult {
  const [coordinates, setCoordinates] = useState<GeolocationCoordinatesState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    timestamp: null,
  });
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback((): Promise<GeolocationCoordinatesState> => {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !('geolocation' in navigator)) {
        const msg = 'Trình duyệt không hỗ trợ định vị GPS (Geolocation API).';
        setError(msg);
        reject(new Error(msg));
        return;
      }

      setIsLocating(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const nextCoords: GeolocationCoordinatesState = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          };
          setCoordinates(nextCoords);
          setIsLocating(false);
          resolve(nextCoords);
        },
        (geoError) => {
          let errMsg = 'Không thể lấy tọa độ GPS thiết bị.';
          if (geoError.code === geoError.PERMISSION_DENIED) {
            errMsg = 'Quyền truy cập vị trí GPS bị từ chối.';
          } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
            errMsg = 'Thông tin vị trí GPS hiện không khả dụng.';
          } else if (geoError.code === geoError.TIMEOUT) {
            errMsg = 'Hết thời gian chờ phản hồi định vị GPS.';
          }
          setError(errMsg);
          setIsLocating(false);
          reject(new Error(errMsg));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000,
        },
      );
    });
  }, []);

  return {
    coordinates,
    isLocating,
    error,
    requestLocation,
  };
}
