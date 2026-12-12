/**
 * 네비게이션 뒤에 깔린 "실제 배경"의 밝기를 계산하기 위한 유틸.
 *
 * 배경은 다음 세 가지로 나뉜다.
 *  1. 배경 이미지(div.spot 처럼 background-image: cover) → 캔버스에 그려 픽셀을 샘플링
 *  2. <img> (object-fit) → 동일하게 캔버스 샘플링
 *  3. 단색 background-color → 그대로 사용 (투명하면 뒤 요소로 내려감)
 *
 * 이미지는 url 기준으로 캔버스를 1회만 만들어 캐싱한다.
 */

const imageCanvasCache = new Map();

/** 이미지를 로드해 (다운스케일된) 캔버스로 캐싱한다. */
function getCanvasEntry(url, onReady) {
  let entry = imageCanvasCache.get(url);
  if (entry) {
    // 이미 로드 중인 이미지라면, 뒤늦게 요청한 구독자의 콜백도 추가로 등록한다.
    // (여러 네비 컴포넌트가 같은 배경 이미지를 공유하므로 모두에게 통지되어야 함)
    if (!entry.ready && !entry.error && typeof onReady === "function") {
      entry.callbacks.add(onReady);
    }
    return entry;
  }
  entry = { ready: false, error: false, canvas: null, ctx: null, natW: 0, natH: 0, callbacks: new Set() };
  if (typeof onReady === "function") {
    entry.callbacks.add(onReady);
  }
  imageCanvasCache.set(url, entry);

  const img = new Image();
  img.onload = () => {
    // 픽셀 1개만 읽으면 되므로 큰 이미지는 축소해 메모리/비용을 줄인다.
    const maxSide = 400;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    entry.canvas = canvas;
    entry.ctx = ctx;
    entry.natW = img.naturalWidth;
    entry.natH = img.naturalHeight;
    entry.ready = true;
    // 이 이미지를 기다리던 모든 구독자에게 재측정을 통지
    entry.callbacks.forEach((cb) => cb());
    entry.callbacks.clear();
  };
  img.onerror = () => {
    entry.error = true;
    entry.callbacks.clear();
  };
  img.src = url;
  return entry;
}

/** background-image 값에서 첫 번째 url(...) 을 뽑는다. */
function firstUrl(bgImage) {
  const match = /url\((['"]?)(.*?)\1\)/.exec(bgImage);
  return match ? match[2] : null;
}

/** "rgb(...)" / "rgba(...)" 문자열을 [r,g,b,a] 로 파싱한다. */
function parseRgba(value) {
  const match = /rgba?\(([^)]+)\)/.exec(value);
  if (!match) {
    return null;
  }
  const parts = match[1].split(",").map((part) => parseFloat(part));
  return [parts[0], parts[1], parts[2], parts[3] === undefined ? 1 : parts[3]];
}

/** background-size 로부터 실제로 그려진 이미지 크기를 구한다. (cover/contain 외엔 cover로 근사) */
function computeDisplaySize(size, cw, ch, iw, ih) {
  if (size.indexOf("contain") !== -1) {
    const s = Math.min(cw / iw, ch / ih);
    return [iw * s, ih * s];
  }
  // cover, auto, 그 외 값은 cover로 처리
  const s = Math.max(cw / iw, ch / ih);
  return [iw * s, ih * s];
}

/** background-position 한 축의 오프셋(px)을 구한다. (퍼센트는 "(컨테이너-이미지)*p%" 규칙) */
function parsePositionOffset(value, containerSize, displaySize) {
  if (!value) {
    return 0;
  }
  if (value.indexOf("%") !== -1) {
    return (containerSize - displaySize) * (parseFloat(value) / 100);
  }
  return parseFloat(value) || 0;
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/** 캐싱된 캔버스에서 컨테이너 내부 좌표(lx, ly)에 해당하는 픽셀 색을 읽는다. */
function sampleEntry(entry, dispW, dispH, posX, posY, lx, ly) {
  const sx = ((lx - posX) / dispW) * entry.natW;
  const sy = ((ly - posY) / dispH) * entry.natH;
  const canvasScale = entry.canvas.width / entry.natW; // 가로/세로 동일 비율로 축소됨
  const cx = clamp(Math.round(sx * canvasScale), 0, entry.canvas.width - 1);
  const cy = clamp(Math.round(sy * canvasScale), 0, entry.canvas.height - 1);
  const data = entry.ctx.getImageData(cx, cy, 1, 1).data;
  if (data[3] === 0) {
    return null;
  }
  return [data[0], data[1], data[2]];
}

/** background-image 를 가진 요소의 (x, y) 지점 색을 구한다. */
function colorFromBackgroundImage(el, url, x, y, onReady) {
  const entry = getCanvasEntry(url, onReady);
  if (!entry.ready) {
    return entry.error ? undefined : null; // null = 로딩 대기, undefined = 포기
  }
  const rect = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const [dispW, dispH] = computeDisplaySize(cs.backgroundSize, rect.width, rect.height, entry.natW, entry.natH);
  const posParts = cs.backgroundPosition.split(" ");
  const posX = parsePositionOffset(posParts[0], rect.width, dispW);
  const posY = parsePositionOffset(posParts[1] || "50%", rect.height, dispH);
  return sampleEntry(entry, dispW, dispH, posX, posY, x - rect.left, y - rect.top);
}

/** <img> 요소의 (x, y) 지점 색을 구한다. (object-fit, object-position 기본값 기준) */
function colorFromImgElement(el, x, y, onReady) {
  const entry = getCanvasEntry(el.currentSrc || el.src, onReady);
  if (!entry.ready) {
    return entry.error ? undefined : null;
  }
  const rect = el.getBoundingClientRect();
  const fit = getComputedStyle(el).objectFit || "fill";
  let dispW = rect.width;
  let dispH = rect.height;
  if (fit === "cover" || fit === "contain") {
    [dispW, dispH] = computeDisplaySize(fit, rect.width, rect.height, entry.natW, entry.natH);
  }
  const posX = (rect.width - dispW) / 2;
  const posY = (rect.height - dispH) / 2;
  return sampleEntry(entry, dispW, dispH, posX, posY, x - rect.left, y - rect.top);
}

/**
 * 화면의 (x, y) 지점에서 navEl(과 그 자식)을 제외한 "뒤에 있는 배경색"을 [r,g,b] 로 반환한다.
 *
 * @param {number} x viewport 기준 x
 * @param {number} y viewport 기준 y
 * @param {Element|null} navEl 제외할 네비 루트
 * @param {Function} onReady 배경 이미지가 뒤늦게 로드됐을 때 다시 샘플링을 요청하는 콜백
 * @returns {number[]|null} [r,g,b] / 이미지 로딩 대기 중이면 null
 */
export function colorBehind(x, y, navEl, onReady) {
  const stack = document.elementsFromPoint(x, y);
  for (const el of stack) {
    if (navEl && (el === navEl || navEl.contains(el))) {
      continue;
    }

    const cs = getComputedStyle(el);

    // 1. 배경 이미지
    if (cs.backgroundImage && cs.backgroundImage !== "none") {
      const url = firstUrl(cs.backgroundImage);
      if (url && url.indexOf("data:") !== 0) {
        const rgb = colorFromBackgroundImage(el, url, x, y, onReady);
        if (rgb === null) {
          return null; // 로딩 대기 → 로드 후 재샘플링
        }
        if (rgb) {
          return rgb;
        }
      }
    }

    // 2. <img>
    if (el.tagName === "IMG" && el.naturalWidth) {
      const rgb = colorFromImgElement(el, x, y, onReady);
      if (rgb === null) {
        return null;
      }
      if (rgb) {
        return rgb;
      }
    }

    // 3. 단색 배경 (불투명할 때만 채택, 투명하면 뒤 요소로)
    const rgba = parseRgba(cs.backgroundColor);
    if (rgba && rgba[3] > 0) {
      return [rgba[0], rgba[1], rgba[2]];
    }
  }

  // 아무 배경도 못 찾으면 기본 흰색(브라우저 기본 캔버스)
  return [255, 255, 255];
}

/** [r,g,b] 의 체감 밝기(0~255)를 구한다. */
export function perceivedBrightness(rgb) {
  return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
}
