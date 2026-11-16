import { createContext, useContext } from 'react';

export const MapsApiKeyContext = createContext<string>('');

export function useGoogleMapsApiKey(): string {
  return useContext(MapsApiKeyContext);
}

export function useGoogleMapsAvailable(): boolean {
  return Boolean(useContext(MapsApiKeyContext));
}
