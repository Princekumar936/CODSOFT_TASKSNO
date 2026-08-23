(function(){
  const songs = [
    { title:"Midnight Static", artist:"The Analog Room", album:"Late Night Sessions", hue:38,  src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { title:"Amber Skyline",   artist:"Nova Wren",        album:"City Lights",         hue:200, src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { title:"Velvet Groove",   artist:"Sable & Co.",      album:"Velvet Groove EP",    hue:350, src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
    { title:"Paper Moon",      artist:"Callum Reyes",     album:"Paper Moon",          hue:95,  src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
    { title:"Slow Burn",       artist:"The Analog Room",  album:"Late Night Sessions", hue:270, src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3" }
  ];

  const audio = document.getElementById('audio');
  const vinyl = document.getElementById('vinyl');
  const tonearm = document.getElementById('tonearm');
  const label = document.getElementById('label');
  const playBtn = document.getElementById('playBtn');
  const playIcon = document.getElementById('playIcon');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const repeatBtn = document.getElementById('repeatBtn');
  const repeatPip = document.getElementById('repeatPip');
  const favBtn = document.getElementById('favBtn');
  const seek = document.getElementById('seek');
  const curTime = document.getElementById('curTime');
  const durTime = document.getElementById('durTime');
  const volume = document.getElementById('volume');
  const muteBtn = document.getElementById('muteBtn');
  const volIcon = document.getElementById('volIcon');
  const autoplayBtn = document.getElementById('autoplayBtn');
  const autoplayCheck = document.getElementById('autoplayCheck');
  const trackTitle = document.getElementById('trackTitle');
  const trackArtist = document.getElementById('trackArtist');
  const trackAlbum = document.getElementById('trackAlbum');
  const trackNo = document.getElementById('trackNo');
  const statusLine = document.getElementById('statusLine');
  const playlistEl = document.getElementById('playlist');
  const playlistToggle = document.getElementById('playlistToggle');
  const plCount = document.getElementById('plCount');

  let current = 0;
  let isPlaying = false;
  let isSeeking = false;
  let shuffle = false;
  let repeatMode = 0; // 0 off, 1 all, 2 one
  let autoplay = true;
  let lastVolume = 70;
  const favorites = new Set();

  function fmt(t){
    if(!isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t/60);
    const s = Math.floor(t%60).toString().padStart(2,'0');
    return m+':'+s;
  }

  function initials(str){
    return str.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
  }

  function renderPlaylist(){
    playlistEl.innerHTML = '';
    plCount.textContent = songs.length;
    songs.forEach((song, i)=>{
      const li = document.createElement('li');
      li.tabIndex = 0;
      if(i === current) li.classList.add('playing');
      li.innerHTML = `
        <div class="pl-swatch" style="background:hsl(${song.hue} 55% 62%)">${initials(song.title)}</div>
        <div class="pl-meta">
          <div class="pl-title">${song.title}</div>
          <div class="pl-artist">${song.artist}</div>
        </div>
        ${i===current && isPlaying ? '<div class="pl-eq"><span></span><span></span><span></span></div>' : ''}
        <span class="pl-fav ${favorites.has(i)?'active':''}" data-fav="${i}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="${favorites.has(i)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.6 6.9 4.3 5.3c2.2-1.3 4.9-.7 6.3 1.2l1.4 1.9 1.4-1.9c1.4-1.9 4.1-2.5 6.3-1.2 2.7 1.6 3.3 4.9 1.6 7.6C18.7 16.65 12 21 12 21z"/></svg>
        </span>
        <span class="pl-dur">${song._durLabel || '--:--'}</span>
      `;
      li.addEventListener('click', (e)=>{
        if(e.target.closest('[data-fav]')){
          toggleFav(i);
          return;
        }
        loadSong(i, true);
      });
      li.addEventListener('keydown', (e)=>{
        if(e.key === 'Enter') loadSong(i, true);
      });
      playlistEl.appendChild(li);
    });
  }

  function toggleFav(i){
    if(favorites.has(i)) favorites.delete(i); else favorites.add(i);
    if(i === current) favBtn.classList.toggle('active', favorites.has(i));
    renderPlaylist();
  }

  function loadSong(i, autoplayNow){
    current = i;
    const song = songs[i];
    audio.src = song.src;
    trackTitle.textContent = song.title;
    trackArtist.textContent = song.artist;
    trackAlbum.textContent = song.album;
    trackNo.textContent = 'TRACK ' + String(i+1).padStart(2,'0');
    label.textContent = initials(song.title);
    label.style.background = `radial-gradient(circle at 35% 30%, hsl(${song.hue} 60% 70%), hsl(${song.hue} 55% 45%))`;
    favBtn.classList.toggle('active', favorites.has(i));
    seek.value = 0;
    seek.style.setProperty('--fill','0%');
    curTime.textContent = '0:00';
    durTime.textContent = '--:--';
    document.getElementById('playlistName').textContent = song.album;
    renderPlaylist();
    if(autoplayNow){
      audio.play().catch(()=>{});
    }
  }

  function setPlaying(p){
    isPlaying = p;
    vinyl.classList.toggle('spinning', p);
    tonearm.classList.toggle('down', p);
    statusLine.textContent = p ? 'Now Playing' : 'Paused';
    playIcon.innerHTML = p
      ? '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'
      : '<path d="M8 5v14l11-7z"/>';
    renderPlaylist();
  }

  playBtn.addEventListener('click', ()=>{
    if(audio.paused){ audio.play().catch(()=>{}); } else { audio.pause(); }
  });
  audio.addEventListener('play', ()=> setPlaying(true));
  audio.addEventListener('pause', ()=> setPlaying(false));

  function pickNextIndex(dir){
    if(shuffle){
      if(songs.length === 1) return 0;
      let r;
      do{ r = Math.floor(Math.random()*songs.length); } while(r === current);
      return r;
    }
    let n = current + dir;
    if(n >= songs.length) n = 0;
    if(n < 0) n = songs.length - 1;
    return n;
  }

  nextBtn.addEventListener('click', ()=> loadSong(pickNextIndex(1), true));
  prevBtn.addEventListener('click', ()=>{
    if(audio.currentTime > 3){ audio.currentTime = 0; return; }
    loadSong(pickNextIndex(-1), true);
  });

  shuffleBtn.addEventListener('click', ()=>{
    shuffle = !shuffle;
    shuffleBtn.classList.toggle('active', shuffle);
  });

  const repeatLabels = ['Repeat off', 'Repeat all', 'Repeat one'];
  repeatBtn.addEventListener('click', ()=>{
    repeatMode = (repeatMode + 1) % 3;
    repeatBtn.classList.toggle('active', repeatMode !== 0);
    repeatPip.style.display = repeatMode === 2 ? 'flex' : 'none';
    repeatBtn.title = repeatLabels[repeatMode];
  });

  favBtn.addEventListener('click', ()=> toggleFav(current));

  autoplayBtn.addEventListener('click', ()=>{
    autoplay = !autoplay;
    autoplayCheck.style.display = autoplay ? 'block' : 'none';
    autoplayBtn.style.color = autoplay ? 'var(--gold)' : '';
  });
  autoplayCheck.style.display = 'block'; // default on

  audio.addEventListener('loadedmetadata', ()=>{
    durTime.textContent = fmt(audio.duration);
    songs[current]._durLabel = fmt(audio.duration);
    renderPlaylist();
  });

  audio.addEventListener('timeupdate', ()=>{
    if(isSeeking) return;
    curTime.textContent = fmt(audio.currentTime);
    if(audio.duration){
      const pct = (audio.currentTime/audio.duration)*1000;
      seek.value = pct;
      seek.style.setProperty('--fill', (pct/10)+'%');
    }
  });

  seek.addEventListener('input', ()=>{
    isSeeking = true;
    seek.style.setProperty('--fill', (seek.value/10)+'%');
    if(audio.duration){
      curTime.textContent = fmt((seek.value/1000)*audio.duration);
    }
  });
  seek.addEventListener('change', ()=>{
    if(audio.duration){
      audio.currentTime = (seek.value/1000)*audio.duration;
    }
    isSeeking = false;
  });

  audio.addEventListener('ended', ()=>{
    if(repeatMode === 2){
      audio.currentTime = 0;
      audio.play().catch(()=>{});
      return;
    }
    const isLast = current === songs.length - 1 && !shuffle;
    if(repeatMode === 1){
      loadSong(pickNextIndex(1), true);
      return;
    }
    if(autoplay && !(isLast)){
      loadSong(pickNextIndex(1), true);
      return;
    }
    if(autoplay && isLast){
      loadSong(pickNextIndex(1), false); // load first, stay paused
      return;
    }
    setPlaying(false);
  });

  function applyVolume(v){
    audio.volume = v/100;
    volume.value = v;
    volume.style.setProperty('--fill', v+'%');
    volIcon.innerHTML = v == 0
      ? '<path d="M16.5 12L20 8.5M20 12l-3.5-3.5M4 9v6h4l5 5V4L8 9H4z"/>'
      : v < 50
        ? '<path d="M4 9v6h4l5 5V4L8 9H4zM17 8.5c1 1 1 6 0 7"/>'
        : '<path d="M4 9v6h4l5 5V4L8 9H4zM16.5 8c1.8 2 1.8 6 0 8M19.5 5.5c3 3 3 10 0 13"/>';
    volIcon.setAttribute('fill', v===0 ? 'none' : 'currentColor');
    volIcon.setAttribute('stroke', 'currentColor');
    volIcon.setAttribute('stroke-width', v===0 ? '1.8' : '0');
    if(v === 0) volIcon.setAttribute('fill','none'); 
  }
  applyVolume(70);

  volume.addEventListener('input', ()=>{
    applyVolume(volume.value);
    if(volume.value > 0) lastVolume = volume.value;
  });

  muteBtn.addEventListener('click', ()=>{
    if(audio.volume > 0){
      lastVolume = volume.value;
      applyVolume(0);
    } else {
      applyVolume(lastVolume > 0 ? lastVolume : 70);
    }
  });

  playlistToggle.addEventListener('click', ()=>{
    const open = playlistEl.classList.toggle('open');
    playlistToggle.classList.toggle('open', open);
    playlistToggle.setAttribute('aria-expanded', open);
  });

  audio.addEventListener('error', ()=>{
    statusLine.textContent = 'Playback unavailable';
  });

  // init
  loadSong(0, false);
  setPlaying(false);
})();
