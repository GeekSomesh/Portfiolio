// One picture for every stop but the first, for computers that cannot show the 3D world
const files = import.meta.glob('./stills/*.webp', { eager: true, query: '?url', import: 'default' });
export default Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([^/]+)\.webp/)[1], url]));
