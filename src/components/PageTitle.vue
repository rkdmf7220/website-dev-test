<template>
  <div :class="[{'is-main': this.$route.name === 'Main'}, {'is-light': navTextLight}]" class="header">
    <h1>{{ detailTitle }}</h1>
    <SearchWrap />
    <div class="lang-container">
      <div class="vertical-bar"></div>
      <LangContainer />
    </div>
  </div>
</template>

<script>
import Constants from "../contants/constants";
import {useStore} from "../stores/index.js";
import SearchBarWrap from "./search/SearchBarWrap.vue";
import LangContainer from "./LangContainer.vue";
import adaptiveNavColor from "../mixins/adaptiveNavColor.js";

export default {
  name: "PageTitle",
  mixins: [adaptiveNavColor],
  components: {LangContainer, SearchWrap: SearchBarWrap},
  props: {
    title: String
  },
  computed: {
    currentLang() {
      return useStore().lang;
    },
    detailTitle() {
      return this.title || this.$route.name
    }
  },
  data() {
    return {
      Constants
    }
  },
  methods: {
    navRootEl() {
      return this.$el;
    },
    navSampleTargets() {
      const root = this.navRootEl();
      if (!root || !root.querySelectorAll) {
        return [];
      }
      return Array.from(root.querySelectorAll("h1, .search-icon, .lang-container button"));
    },
    onClickLang(lang) {
      useStore().setLang(lang)
    }
  }
}
</script>

<style scoped lang="scss">
.header {
  display: flex;
  margin-bottom: 32px;
  width: calc(100% - 80px);

  h1 {
    line-height: 1.4em;
  }

  .lang-container {
    display: flex;
    align-items: center;
    margin-right: 2%;
    flex-shrink: 0;

    .vertical-bar {
      width: 2px;
      height: 16px;
      background-color: #666;
      margin-right: 10px;
    }

    button {
      border: none;
      background: transparent;
      font-size: 1em;
      line-height: 1em;
      cursor: pointer;
      padding: 0 4px;
      color: #bbb;

      &:last-child {
        margin-left: 4px;
        margin-right: -8px;  // 라인을 맞추기 위해 버튼의 오른쪽 padding 크기 만큼 보정
      }

      span {
        border-bottom: 1px solid transparent;
      }

      &.active {
        color: #000;

        span {
          border-color: #000;
        }
      }
    }
  }
}

.is-main {
  width: calc(100% - 320px);
  position: absolute;
  top: 116px;
  left: 240px;

  h1 {
    display: none;
  }
}

// 배경이 어두울 때 헤더 요소(타이틀/검색/언어)를 흰색으로 전환
.header {
  h1 {
    transition: color 0.3s;
  }

  :deep(.lang-container .vertical-bar),
  :deep(.lang-container button),
  :deep(.search-icon) {
    transition: color 0.3s, background-color 0.3s, border-color 0.3s, filter 0.3s;
  }

  // search-input은 열림 애니메이션(width/margin)을 유지한 채 색만 추가 전환
  :deep(.search-input) {
    transition: width 0.3s, margin 0.3s, color 0.3s, border-color 0.3s;
  }
}

.header.is-light {
  h1 {
    color: #fff;
  }

  :deep(.search-icon) {
    filter: invert(1); // 검은색 고정 SVG를 흰색으로
  }

  :deep(.search-input) {
    color: #fff;
    border-bottom-color: #fff;

    &::placeholder {
      color: rgba(255, 255, 255, 0.6);
    }
  }

  :deep(.lang-container) {
    .vertical-bar {
      background-color: #fff;
    }

    button {
      color: #aaa;

      &.active {
        color: #fff;
      }
    }
  }
}

@media screen and (max-width: 767px) {
  .header .lang-container {
    display: none;
  }
}
</style>