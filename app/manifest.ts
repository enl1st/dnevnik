import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Дневник',
    short_name: 'Дневник',
    description: 'Личный офлайн-трекер. Данные не покидают устройство.',
    start_url: '/today/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0b0e12',
    theme_color: '#0b0e12',
    lang: 'ru',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  };
}
