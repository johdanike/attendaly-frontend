/** Where this device is, with a reason people can act on when it will not say. */
export function locate(): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator) || !window.isSecureContext) return reject(new Error('This browser cannot share your location here.'))
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (error) => reject(new Error(error.code === error.PERMISSION_DENIED ? 'Allow location for this site in your browser, then try again.' : 'Your device could not find its location. Move nearer to a window and try again.')),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    )
  })
}
