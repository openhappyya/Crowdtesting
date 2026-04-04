<template>
  <div class="relative w-full h-full overflow-hidden">
    <!-- 背景模糊层 -->
    <div 
      class="absolute inset-0 bg-cover bg-center transition-all duration-1000"
      :style="{
        backgroundImage: currentSong ? `url(${currentSong.cover})` : 'none',
        filter: 'blur(50px) brightness(0.6)',
        transform: 'scale(1.1)'
      }"
    ></div>
    
    <!-- 渐变遮罩 -->
    <div class="absolute inset-0 bg-gradient-to-b from-transparent via-black/30 to-black/80"></div>
    
    <!-- 主内容区 -->
    <div class="relative z-10 flex flex-col h-full">
      <!-- 顶部标题 -->
      <header class="flex items-center justify-between px-8 py-6">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
            <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
            </svg>
          </div>
          <h1 class="text-2xl font-bold text-white">网易云音乐</h1>
        </div>
        <div class="text-white/70 text-sm">
          {{ currentTimeFormatted }} / {{ durationFormatted }}
        </div>
      </header>
      
      <!-- 中间内容区 -->
      <main class="flex-1 flex gap-8 px-8 pb-8 overflow-hidden">
        <!-- 左侧：歌曲列表 -->
        <div class="w-80 bg-black/30 backdrop-blur-xl rounded-2xl p-4 overflow-hidden flex flex-col fade-in">
          <h2 class="text-white font-semibold mb-4 px-2">播放列表</h2>
          <div class="flex-1 overflow-y-auto space-y-1">
            <div
              v-for="(song, index) in musicList"
              :key="song.id"
              @click="playSong(index)"
              class="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-300 hover:bg-white/10"
              :class="{
                'bg-white/20': currentIndex === index
              }"
            >
              <div class="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                <img 
                  :src="song.cover" 
                  :alt="song.title"
                  class="w-full h-full object-cover"
                />
                <div 
                  v-if="currentIndex === index && isPlaying"
                  class="absolute inset-0 bg-black/40 flex items-center justify-center"
                >
                  <div class="flex gap-0.5">
                    <div class="w-1 h-4 bg-white rounded-full animate-pulse" style="animation-delay: 0s"></div>
                    <div class="w-1 h-4 bg-white rounded-full animate-pulse" style="animation-delay: 0.2s"></div>
                    <div class="w-1 h-4 bg-white rounded-full animate-pulse" style="animation-delay: 0.4s"></div>
                  </div>
                </div>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-white font-medium truncate" :class="{ 'text-red-400': currentIndex === index }">
                  {{ song.title }}
                </p>
                <p class="text-white/60 text-sm truncate">{{ song.artist }}</p>
              </div>
              <span class="text-white/50 text-xs">{{ formatTime(song.duration) }}</span>
            </div>
          </div>
        </div>
        
        <!-- 中间：封面和播放控制 -->
        <div class="flex-1 flex flex-col items-center justify-center min-h-0 overflow-hidden fade-in">
          <!-- 封面容器 - 使用动态计算的样式 -->
          <div class="relative flex-shrink-0" :style="coverStyle">
            <!-- 外圈光晕 -->
            <div 
              class="absolute inset-0 rounded-full transition-all duration-1000"
              :style="{
                boxShadow: isPlaying 
                  ? '0 0 60px 20px rgba(239, 68, 68, 0.3)' 
                  : '0 0 30px 10px rgba(255, 255, 255, 0.1)'
              }"
            ></div>
            
            <!-- 唱片 -->
            <div class="relative w-full h-full">
              <!-- 唱片背景 -->
              <div class="absolute inset-0 rounded-full bg-gradient-to-br from-gray-800 to-gray-900 shadow-2xl">
                <div class="absolute inset-4 rounded-full bg-gradient-to-br from-gray-700 to-gray-800"></div>
                <div class="absolute inset-8 rounded-full bg-gradient-to-br from-gray-600 to-gray-700"></div>
              </div>
              
              <!-- 封面图片 -->
              <div 
                class="absolute inset-12 rounded-full overflow-hidden transition-transform duration-1000"
                :class="{
                  'cover-rotating': isPlaying,
                  'cover-paused': !isPlaying
                }"
              >
                <img 
                  v-if="currentSong"
                  :src="currentSong.cover" 
                  :alt="currentSong.title"
                  class="w-full h-full object-cover"
                />
              </div>
              
              <!-- 中心圆点 -->
              <div class="absolute inset-0 flex items-center justify-center">
                <div class="w-6 h-6 md:w-8 md:h-8 rounded-full bg-gray-900 border-2 md:border-4 border-gray-700"></div>
              </div>
            </div>
          </div>
          
          <!-- 歌曲信息 -->
          <div class="text-center mt-2 md:mt-4 flex-shrink-0">
            <h2 class="text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold text-white mb-0.5 md:mb-1">
              {{ currentSong?.title || '未选择歌曲' }}
            </h2>
            <p class="text-white/70 text-xs md:text-sm lg:text-base">
              {{ currentSong?.artist || '-' }} · {{ currentSong?.album || '-' }}
            </p>
          </div>
          
          <!-- 进度条 -->
          <div class="w-full max-w-md mt-2 md:mt-4 flex-shrink-0 px-2 md:px-4">
            <div 
              class="relative h-1.5 md:h-2 bg-white/20 rounded-full cursor-pointer group"
              @click="seekTo"
              ref="progressBar"
            >
              <!-- 已播放进度 -->
              <div 
                class="absolute left-0 top-0 h-full bg-gradient-to-r from-red-500 to-red-400 rounded-full transition-all duration-100"
                :style="{ width: `${progressPercent}%` }"
              ></div>
              
              <!-- 进度点 -->
              <div 
                class="absolute top-1/2 -translate-y-1/2 w-3 h-3 md:w-4 md:h-4 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                :style="{ left: `calc(${progressPercent}% - 6px)` }"
              ></div>
            </div>
          </div>
          
          <!-- 播放控制 -->
          <div class="flex items-center gap-3 md:gap-4 lg:gap-6 xl:gap-8 mt-2 md:mt-4 flex-shrink-0">
            <!-- 随机播放 -->
            <button 
              @click="toggleShuffle"
              class="p-2 md:p-3 rounded-full transition-all duration-300 hover:bg-white/10"
              :class="{ 'text-red-400': isShuffle, 'text-white/60': !isShuffle }"
            >
              <svg class="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/>
              </svg>
            </button>
            
            <!-- 上一首 -->
            <button 
              @click="playPrev"
              class="p-2.5 md:p-3 lg:p-4 rounded-full bg-white/10 hover:bg-white/20 transition-all duration-300 text-white"
            >
              <svg class="w-5 h-5 md:w-6 md:h-6 lg:w-8 lg:h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
              </svg>
            </button>
            
            <!-- 播放/暂停 -->
            <button 
              @click="togglePlay"
              class="p-4 md:p-5 lg:p-6 rounded-full bg-gradient-to-br from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 transition-all duration-300 text-white shadow-lg shadow-red-500/30 hover:shadow-red-500/50 transform hover:scale-105"
            >
              <svg v-if="!isPlaying" class="w-6 h-6 md:w-8 md:h-8 lg:w-10 lg:h-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <svg v-else class="w-6 h-6 md:w-8 md:h-8 lg:w-10 lg:h-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            </button>
            
            <!-- 下一首 -->
            <button 
              @click="playNext"
              class="p-2.5 md:p-3 lg:p-4 rounded-full bg-white/10 hover:bg-white/20 transition-all duration-300 text-white"
            >
              <svg class="w-5 h-5 md:w-6 md:h-6 lg:w-8 lg:h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
              </svg>
            </button>
            
            <!-- 循环播放 -->
            <button 
              @click="toggleLoop"
              class="p-2 md:p-3 rounded-full transition-all duration-300 hover:bg-white/10"
              :class="{ 'text-red-400': loopMode !== 'none', 'text-white/60': loopMode === 'none' }"
            >
              <svg v-if="loopMode === 'none' || loopMode === 'all'" class="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/>
              </svg>
              <svg v-else class="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/>
                <text x="12" y="14" text-anchor="middle" font-size="8" fill="currentColor">1</text>
              </svg>
            </button>
          </div>
        </div>
        
        <!-- 右侧：歌词 -->
        <div class="w-96 bg-black/30 backdrop-blur-xl rounded-2xl p-6 overflow-hidden flex flex-col fade-in">
          <h2 class="text-white font-semibold mb-4 flex items-center gap-2">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
            </svg>
            歌词
          </h2>
          <div 
            class="flex-1 overflow-y-auto overflow-x-hidden lyrics-container"
            ref="lyricsContainer"
          >
            <div class="space-y-4 py-8">
              <div
                v-for="(line, index) in currentSong?.lyrics || []"
                :key="index"
                class="text-center py-2 transition-all duration-500 cursor-pointer"
                :class="{
                  'text-red-400 text-xl font-bold scale-110': currentLyricIndex === index,
                  'text-white/50': currentLyricIndex !== index
                }"
                @click="seekToLyric(line.time)"
              >
                {{ line.text || '...' }}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
    
    <!-- 隐藏的音频元素 -->
    <audio 
      ref="audioElement"
      @timeupdate="onTimeUpdate"
      @ended="onSongEnded"
      @loadedmetadata="onLoadedMetadata"
    ></audio>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'

// 响应式数据
const musicList = ref([])
const currentIndex = ref(0)
const isPlaying = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const isShuffle = ref(false)
const loopMode = ref('none') // 'none', 'all', 'one'
const currentLyricIndex = ref(0)

// DOM 引用
const audioElement = ref(null)
const progressBar = ref(null)
const lyricsContainer = ref(null)

// 计算属性
const currentSong = computed(() => musicList.value[currentIndex.value] || null)

const coverStyle = computed(() => {
  return {
    width: 'clamp(120px, 25vmin, 320px)',
    height: 'clamp(120px, 25vmin, 320px)'
  }
})

const progressPercent = computed(() => {
  if (duration.value === 0) return 0
  return (currentTime.value / duration.value) * 100
})

const currentTimeFormatted = computed(() => formatTime(currentTime.value))
const durationFormatted = computed(() => formatTime(duration.value))

// 方法
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

async function loadMusicList() {
  try {
    const response = await fetch('/music_list.json')
    musicList.value = await response.json()
    // 自动播放第一首
    if (musicList.value.length > 0) {
      playSong(0)
    }
  } catch (error) {
    console.error('Failed to load music list:', error)
  }
}

function playSong(index) {
  if (index < 0 || index >= musicList.value.length) return
  
  currentIndex.value = index
  currentTime.value = 0
  currentLyricIndex.value = 0
  
  if (audioElement.value && currentSong.value) {
    audioElement.value.src = currentSong.value.audio
    audioElement.value.play()
      .then(() => {
        isPlaying.value = true
      })
      .catch(err => {
        console.log('Playback prevented:', err)
        isPlaying.value = false
      })
  }
}

function togglePlay() {
  if (!audioElement.value || !currentSong.value) return
  
  if (isPlaying.value) {
    audioElement.value.pause()
    isPlaying.value = false
  } else {
    audioElement.value.play()
      .then(() => {
        isPlaying.value = true
      })
      .catch(err => {
        console.log('Playback prevented:', err)
      })
  }
}

function playPrev() {
  let newIndex
  if (isShuffle.value) {
    newIndex = Math.floor(Math.random() * musicList.value.length)
  } else {
    newIndex = currentIndex.value - 1
    if (newIndex < 0) newIndex = musicList.value.length - 1
  }
  playSong(newIndex)
}

function playNext() {
  let newIndex
  if (isShuffle.value) {
    newIndex = Math.floor(Math.random() * musicList.value.length)
  } else {
    newIndex = currentIndex.value + 1
    if (newIndex >= musicList.value.length) newIndex = 0
  }
  playSong(newIndex)
}

function toggleShuffle() {
  isShuffle.value = !isShuffle.value
}

function toggleLoop() {
  if (loopMode.value === 'none') {
    loopMode.value = 'all'
  } else if (loopMode.value === 'all') {
    loopMode.value = 'one'
  } else {
    loopMode.value = 'none'
  }
}

function seekTo(event) {
  if (!progressBar.value || !audioElement.value) return
  
  const rect = progressBar.value.getBoundingClientRect()
  const percent = (event.clientX - rect.left) / rect.width
  currentTime.value = percent * duration.value
  audioElement.value.currentTime = currentTime.value
}

function seekToLyric(time) {
  if (!audioElement.value) return
  currentTime.value = time
  audioElement.value.currentTime = time
}

function onTimeUpdate() {
  if (!audioElement.value) return
  currentTime.value = audioElement.value.currentTime
  
  // 更新歌词索引
  if (currentSong.value && currentSong.value.lyrics) {
    const lyrics = currentSong.value.lyrics
    let newIndex = 0
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime.value >= lyrics[i].time) {
        newIndex = i
      }
    }
    
    if (newIndex !== currentLyricIndex.value) {
      currentLyricIndex.value = newIndex
      scrollToLyric()
    }
  }
}

function onLoadedMetadata() {
  if (!audioElement.value) return
  duration.value = audioElement.value.duration
}

function onSongEnded() {
  if (loopMode.value === 'one') {
    // 单曲循环
    audioElement.value.currentTime = 0
    audioElement.value.play()
  } else if (loopMode.value === 'all' || currentIndex.value < musicList.value.length - 1) {
    // 列表循环 或 不是最后一首
    playNext()
  } else {
    // 播放结束
    isPlaying.value = false
  }
}

function scrollToLyric() {
  nextTick(() => {
    if (!lyricsContainer.value) return
    
    const lyricElements = lyricsContainer.value.querySelectorAll('.text-center')
    if (lyricElements[currentLyricIndex.value]) {
      const containerHeight = lyricsContainer.value.clientHeight
      const elementTop = lyricElements[currentLyricIndex.value].offsetTop
      const elementHeight = lyricElements[currentLyricIndex.value].clientHeight
      
      const scrollTop = elementTop - containerHeight / 2 + elementHeight / 2
      
      lyricsContainer.value.scrollTo({
        top: scrollTop,
        behavior: 'smooth'
      })
    }
  })
}

// 生命周期
onMounted(() => {
  loadMusicList()
})
</script>
