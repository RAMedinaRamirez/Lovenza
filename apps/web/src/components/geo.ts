'use client';

/** Pide la ubicación del navegador. Nunca se envía a terceros: solo a update_my_location (servidor). */
export function getBrowserPosition(timeoutMs = 10000): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 });
  });
}
