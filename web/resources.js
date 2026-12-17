const manifest = document.getElementById('resources')
const urls = manifest ? JSON.parse(manifest.textContent) : {}
export const resource = (path) => urls[path] ?? path
