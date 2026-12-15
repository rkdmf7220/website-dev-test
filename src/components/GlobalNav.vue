<template>
  <nav id="nav" v-if="this.$route.name !== 'Intro'" :class="{ 'nav-light': navTextLight }">
    <router-link :to="`/${useStore().lang}/main`" class="logo">Wonhyuk Son</router-link>
    <ul>
      <li v-for="item in menu" :key="item.name" :class="item?.meta?.cssClass">
        <router-link :to="`/${useStore().lang}/${item.name.toLowerCase()}`">{{ item.name }}</router-link>
      </li>
      <li class="contact-wrap margin-to-infos">
        <h4>Contact</h4>
        <div class="contact-icon-list">
          <div @click="onClickEmailIcon(useStore().lang)" :style="{maskImage: 'url(' + svgIcon.get('emailIcon') + ')', WebkitMaskImage: 'url(' + svgIcon.get('emailIcon') + ')'}" class="contact-icon-item contact-email-icon"></div>
          <a :style="{maskImage: 'url(' + svgIcon.get('instagramIcon') + ')', WebkitMaskImage: 'url(' + svgIcon.get('instagramIcon') + ')'}" href="https://www.instagram.com/wonhyuk_son/"  target="_blank" class="contact-icon-item contact-instagram-icon"></a>
        </div>
      </li>
    </ul>
  </nav>
</template>

<script>
import svgIcon from "../../public/img/svgIcon";
import Constants from "../contants/constants.js";
import {useStore} from "../stores/index.js";
import adaptiveNavColor from "../mixins/adaptiveNavColor.js";
export default {
  name: "GlobalNav",
  mixins: [adaptiveNavColor],
  computed: {
    svgIcon() {
      return svgIcon
    },
  },
  mounted() {
    this.menu = this.$router.options.gnb;
    // 메뉴가 그려진 뒤 배경 밝기 측정
    this.$nextTick(() => this.scheduleNavColorUpdate());
  },
  data() {
    return {
      menu: []
    }
  },
  methods: {
    useStore,
    navRootEl() {
      return document.getElementById("nav");
    },
    navSampleTargets() {
      const root = this.navRootEl();
      if (!root) {
        return [];
      }
      return Array.from(root.querySelectorAll(".logo, ul li > a, .contact-wrap h4"));
    },
     onClickEmailIcon(lang) {
       navigator.clipboard.writeText("xg60333@gmail.com")
       if (lang === Constants.lang.ko) {
         alert('이메일 주소가 복사되었습니다.')
       } else {
         alert('Email address copied.')
       }
     }
  }
}
</script>

<style scoped lang="scss">
#nav {
  width: 240px;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  padding: 100px 0 0 32px;
  box-sizing: border-box;
  z-index: 99;

  .logo {
    font-weight: 700;
    font-size: 1.25em;
    line-height: 1.4em;
    padding: 16px;
    display: inline-block;
  }

  // 배경 밝기에 따라 글자색 자동 전환 (기본: 검은색 / 어두운 배경: 흰색)
  .logo,
  ul li > a,
  .contact-wrap h4 {
    transition: color 0.3s;
  }

  &.nav-light {
    .logo,
    ul li > a,
    .contact-wrap h4 {
      color: #fff;
    }

    // 기본 아이콘 규칙이 깊게 중첩돼 특이도가 높으므로 동일 깊이로 맞춰 덮어씀
    .contact-wrap .contact-icon-list .contact-icon-item {
      background-color: #fff;
    }
  }

  ul {
    font-size: 1em;
    margin-top: 16px;

    li > a {
      padding-left: 16px;
      padding-bottom: 12px;
      line-height: 1.25em;
      display: block;
    }

    .contact-wrap {
      padding-left: 13px;
      display: flex;
      flex-direction: column;

      h4 {
        padding-left: 3px;
        line-height: 1.25em;
        font-weight: 400;
      }

      .contact-icon-list {
        display: flex;
        flex-direction: row;

        .contact-icon-item {
          width: 30px;
          height: 30px;
          // SVG를 background가 아닌 mask로 사용해, 아이콘 색(background-color)을
          // 텍스트처럼 부드럽게 transition 할 수 있게 함
          background-color: #000;
          mask-size: contain;
          mask-repeat: no-repeat;
          -webkit-mask-size: contain;
          -webkit-mask-repeat: no-repeat;
          transition: background-color 0.3s;
          cursor: pointer;

          &.contact-email-icon {
            margin-right: 5px;
          }
        }
      }
    }

    .margin-to-works, .margin-to-infos {
      margin-top: 48px;
    }
  }
}

@media screen and (max-width: 767px) {
  #nav {
    display: none;
  }
}
</style>