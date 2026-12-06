import { createApplicationControls } from '../app/controls.js';
import { applicationServices } from '../services/application.js';
import { getStandaloneCatalog } from './catalog.js';
export function createStandaloneControls(options) {
  return createApplicationControls({
    catalog: options?.catalog ?? getStandaloneCatalog(),
    // NEPAL EYE opens over Nepal; the home control returns to this view.
    startView: { lon: 84.1, lat: 28.25, height: 1300000 },
    spotWeatherService: applicationServices.weather,
    ...options,
  });
}
