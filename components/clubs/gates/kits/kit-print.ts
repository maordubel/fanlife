/** Render the displayed side of the actual studio SVG into a portrait social card. */
async function embeddedImage(href: string) {
  const url = new URL(href, location.href)
  if (url.origin !== location.origin) throw new Error('Unknown kit asset')
  const response = await fetch(url)
  if (!response.ok) throw new Error('Missing kit asset')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function kitPrint(svg: SVGSVGElement, club: string, title: string, name: string, side: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  const theme = getComputedStyle(svg)
  clone.removeAttribute('class')
  clone.setAttribute('width', '950')
  clone.setAttribute('height', '930')
  for (const node of [clone, ...Array.from(clone.querySelectorAll('*'))]) {
    for (const attribute of Array.from(node.attributes)) {
      if (attribute.value.includes('var(')) {
        node.setAttribute(attribute.name, attribute.value.replace(/var\((--[\w-]+)\)/g,
          (value, key: string) => theme.getPropertyValue(key).trim() || value))
      }
    }
  }
  await Promise.all(Array.from(clone.querySelectorAll('image'), async image => {
    const href = image.href.baseVal
    if (href && !href.startsWith('data:')) image.setAttribute('href', await embeddedImage(href))
  }))
  const image = new Image()
  const markup = new XMLSerializer().serializeToString(clone)
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.fillStyle = theme.getPropertyValue('--mag-paper').trim()
  ctx.fillRect(0, 0, 1080, 1350)
  ctx.fillStyle = theme.getPropertyValue('--mag-ink').trim()
  ctx.fillRect(36, 36, 1008, 132)
  ctx.fillStyle = theme.getPropertyValue('--mag-white').trim()
  ctx.font = 'bold 48px sans-serif'
  ctx.fillText('FAN LIFE', 66, 119)
  ctx.textAlign = 'right'
  ctx.font = 'bold 30px sans-serif'
  ctx.fillText(side, 1008, 116, 530)
  ctx.drawImage(image, 65, 180, 950, 930)
  ctx.fillStyle = theme.getPropertyValue('--mag-ink').trim()
  ctx.fillRect(60, 1115, 960, 3)
  ctx.textAlign = 'left'
  ctx.font = 'bold 60px sans-serif'
  ctx.fillText(title, 60, 1210, 960)
  ctx.font = '32px sans-serif'
  ctx.fillText(name, 60, 1280, 960)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
    value => value ? resolve(value) : reject(new Error('PNG unavailable')), 'image/png'))
  return new File([blob], club + '-fan-design.png', {type: 'image/png'})
}
