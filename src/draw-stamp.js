// 翻頁和下載共用同一枚透明圓章。勾選放在右上角，保留底部的熊掌。
export function drawStamp(ctx, image, check, x, y, size) {
  if (image?.naturalWidth) ctx.drawImage(image, x, y, size, size)
  if (check?.naturalWidth) ctx.drawImage(check, x + size * .76, y + size * .04, size * .2, size * .2)
}
