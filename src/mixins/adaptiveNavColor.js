import { colorBehind, perceivedBrightness } from "../utils/adaptive-nav-color.js";

/**
 * 네비 글자색을 뒤 배경 밝기에 맞춰 검은색/흰색으로 자동 전환하는 믹스인.
 *
 * 사용하는 컴포넌트가 구현해야 하는 것:
 *  - navRootEl(): Element|null       제외할 네비 루트 요소
 *  - navSampleTargets(): Element[]   밝기를 측정할 텍스트 요소들 (각 요소 중심을 샘플링)
 * 선택적으로 구현:
 *  - shouldSkipNavColor(): boolean   true면 자동 전환을 끄고 기본(검은색)으로 둠
 *
 * 제공하는 상태:
 *  - navTextLight: boolean           true면 글자색을 흰색으로 해야 함
 */
export default {
  data() {
    return {
      navTextLight: false,
    };
  },
  mounted() {
    this._navColorRaf = null;
    this._onNavColorEvent = () => this.scheduleNavColorUpdate();
    window.addEventListener("scroll", this._onNavColorEvent, { passive: true });
    window.addEventListener("resize", this._onNavColorEvent, { passive: true });
    this.$nextTick(() => this.scheduleNavColorUpdate());
  },
  beforeUnmount() {
    window.removeEventListener("scroll", this._onNavColorEvent);
    window.removeEventListener("resize", this._onNavColorEvent);
    if (this._navColorRaf) {
      cancelAnimationFrame(this._navColorRaf);
    }
  },
  watch: {
    // 페이지 전환 시 배경이 바뀌므로 다시 측정
    $route() {
      this.$nextTick(() => this.scheduleNavColorUpdate());
    },
  },
  methods: {
    scheduleNavColorUpdate() {
      // 스크롤 중 과다 호출 방지: 프레임당 한 번만 측정
      if (this._navColorRaf) {
        return;
      }
      this._navColorRaf = requestAnimationFrame(() => {
        this._navColorRaf = null;
        this.updateNavTextColor();
      });
    },
    updateNavTextColor() {
      if (typeof this.shouldSkipNavColor === "function" && this.shouldSkipNavColor()) {
        this.navTextLight = false;
        return;
      }
      if (typeof this.navSampleTargets !== "function") {
        return;
      }

      const navEl = typeof this.navRootEl === "function" ? this.navRootEl() : null;
      const targets = this.navSampleTargets() || [];
      if (!targets.length) {
        return;
      }

      const onReady = () => this.scheduleNavColorUpdate();
      let totalBrightness = 0;
      let count = 0;

      for (const target of targets) {
        if (!target) {
          continue;
        }
        const rect = target.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          continue;
        }
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        // 화면 밖 지점은 건너뜀 (스크롤로 숨겨진 모바일 바 등)
        if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
          continue;
        }
        const rgb = colorBehind(x, y, navEl, onReady);
        if (!rgb) {
          continue; // 이미지 로딩 대기 → onReady 로 재측정됨
        }
        totalBrightness += perceivedBrightness(rgb);
        count += 1;
      }

      if (count === 0) {
        return;
      }
      // 평균 밝기가 어두우면 흰 글자
      this.navTextLight = totalBrightness / count < 128;
    },
  },
};
