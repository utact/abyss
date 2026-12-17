import { start } from './main.js'

start().catch((error) => {
  document.querySelector('#status').textContent =
    '바다를 불러올 수 없다. WebGL 2 지원 여부와 파일 경로를 확인한다.'
  console.error(error)
})
