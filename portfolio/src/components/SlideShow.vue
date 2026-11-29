<template>
  <div class="container" v-if="slides.length">
    <div class="slide-wrapper">
      <div
        class="slide-track"
        :style="{ transform: `translateX(-${activeSlide * 100}%)` }"
      >
        <div class="slide" v-for="slide in slides" :key="slide.id">
          <img :src="slide.src" :alt="slide.alt" />
        </div>
      </div>
    </div>
    <div class="slide-controls" role="group" aria-label="Choose a slide">
      <button
        v-for="(slide, index) in slides"
        :key="slide.id"
        class="btn"
        type="button"
        :aria-label="`Show slide ${index + 1}`"
        :aria-pressed="activeSlide === index"
        @click="activeSlide = index"
      ></button>
    </div>
  </div>
</template>

<script>
import slideData from "../assets/json/slides.json";
import slide1 from "../assets/img/slide-1.jpeg";
import slide2 from "../assets/img/slide-2.jpeg";
import slide3 from "../assets/img/slide-3.jpeg";
import slide4 from "../assets/img/slide-4.jpeg";

const slideSources = {
  "slide-1.jpeg": slide1,
  "slide-2.jpeg": slide2,
  "slide-3.jpeg": slide3,
  "slide-4.jpeg": slide4,
};

const slides = slideData.map((slide) => {
  const src = slideSources[slide.image];

  if (!src) {
    throw new Error(`Unknown slideshow image: ${slide.image}`);
  }

  return { ...slide, src };
});

export default {
  data() {
    return {
      activeSlide: 0,
      slides,
    };
  },
};
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.container {
  height: 100vh;
  width: 100%;
  padding: 2em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1em;
}

.slide-wrapper {
  width: 40%;
  height: 80%;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 1px 2px 0 rgb(53, 53, 53);
}

.slide-track {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 0.5s cubic-bezier(0.455, 0.03, 0.515, 0.955);
}

.slide {
  flex: 0 0 100%;
  height: 100%;
}

.slide img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.slide-controls {
  display: flex;
  justify-content: center;
  gap: 1em;
}

.btn {
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.281);
  background: rgb(255, 255, 255);
  box-shadow: 0 2px 2px rgba(56, 56, 56, 0.822);
  cursor: pointer;
  transition: transform 0.2s ease;
}

.btn:hover {
  transform: scale(1.15);
}

.btn::after {
  content: "";
  display: block;
  border: 1px solid white;
  background: #7fa5ec;
  width: 20px;
  height: 20px;
  margin: 4px;
  border-radius: 50%;
  transform: scale(0.5);
  box-shadow: 0 1px 5px rgba(56, 56, 56, 0.822);
  transition: transform 0.2s ease;
}

.btn[aria-pressed="true"] {
  transform: scale(1.1);
  border: 1px solid rgba(53, 53, 53, 0.308);
}

.btn[aria-pressed="true"]::after {
  transform: scale(1);
  background: #7fa5ec;
}

@media (prefers-reduced-motion: reduce) {
  .slide-track,
  .btn,
  .btn::after {
    transition: none;
  }
}

@media (max-width: 1200px) {
  .slide-wrapper {
    width: 90%;
  }
}

@media (max-width: 500px) {
  .container {
    height: 70vh;
  }
}
</style>
