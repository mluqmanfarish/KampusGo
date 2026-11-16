import { createContext, useContext } from 'react';

export const MapsAvailabilityContext = createContext<boolean>(false);

export function useGoogleMapsAvailable(): boolean {
  return useContext(MapsAvailabilityContext);
}
