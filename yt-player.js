// Plays YouTube inside the app's own <video> spots, so the original design and subtitles stay.
(() => {
  // Before release: paste here the JSON from the console command copy(localStorage.ytLinks)
  const YT_LINKS = {"v20-lakko.mp4": {"id": "rfO09SLDM2Q"}, "v1.mp4": {"id": "ROBNNvHqxEE"}, "v2.mp4": {"id": "jjhTvbg1b0c"}, "v3.mp4": {"id": "LVzWRIkB_nU"}, "v4.mp4": {"id": "3T1TvjopXXc"}, "v5.mp4": {"id": "hCXeRyBGtdc"}, "v6.mp4": {"id": "HybJrTn_mRg"}, "v7.mp4": {"id": "o84urxuVtcg"}, "v8.mp4": {"id": "A7NFzROLkDw"}, "v9.mp4": {"id": "amicjGID91g"}, "v10.mp4": {"id": "j6_CY3MjVh8"}, "v12.mp4": {"id": "0B6FQPrdTs0"}, "v13.mp4": {"id": "5t_ZYmiGXfM"}, "v14.mp4": {"id": "U6NNAJa3byA"}, "v16.mp4": {"id": "RMZGKUAH59g"}, "v17.mp4": {"id": "tedT1xHD0L0"}, "v18.mp4": {"id": "PcDKEZwV7zg"}, "v19.mp4": {"id": "Vqmif3GyT38"}, "v21.mp4": {"id": "QPhPG2W-ZT0"}, "v22.mp4": {"id": "5_POlorvZNA"}, "v23.mp4": {"id": "LGlMeLZtdA0"}, "v24.mp4": {"id": "4zgg_8fLEUQ"}, "v25.mp4": {"id": "DXopLZRg7sg"}, "v26.mp4": {"id": "2qb1WtN4Kv4"}, "v27.mp4": {"id": "flgHbtpcxCo"}, "v28.mp4": {"id": "QALfwN5H5Vc"}, "v29.mp4": {"id": "kYJN-Y40pSI"}, "v30.mp4": {"id": "Bml1GAUUDAQ"}, "v31.mp4": {"id": "v-t9dM90Q2E"}, "TÄMÄ ON PARAS VR-PELI! (Beat Saber).mp4": {"id": "1h5Mxlv8UCs"}, "ITSETUHOISUUDEN ALKU (Crash Bandicoot).mp4": {"id": "p_GYOjWWUCI"}, "TRY NOT TO LAUGH CHALLENGE ft. Herba.mp4": {"id": "2xpyI4bZTc8"}, "10_SUOMEN_SUOJELLUINTA_IHMIST__.mp4": {"id": "NiMfSvNqKpY"}, "Miltä_Läheisyys_Näytti_Muinaisessa_Maailmassa-Animoidut_Tarinat.mp4": {"id": "SFKiGNO10-A"}, "DRAW_MY_LIFE_-_500K_SPECIAL.mp3": {"id": "DOS928D9xBs"}, "v32.mp3": {"id": "hpcqyLeVRQ0"}, "v33.mp3": {"id": "O76YRO6PzDU"}, "v34.mp3": {"id": "5gs-DaDhCfg"}, "Meid__n_aikamme_HUONOIN_peli_!_(GTA_6_osa_2).mp3": {"id": "ORSXa6RAb2c"}, "v35.mp3": {"id": "l94bqf_S3AI"}, "ASMR_SUOMI_tonttu_tarkistaa_joululahjatoiveet_christmas_elf_roleplay.mp3": {"id": "qfKWHyws4SQ"}, "ASMR_SUOMI_joululahjojen_esittely_what_i_got_for_christmas_kuiskailua_ja_triggereit__.mp3": {"id": "cETDGJZuBk0"}};
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('ytLinks')) || {}; } catch {}
  // file names may carry a channel suffix (v1-lakko.mp4), so compare only the video's number or title
  const key = f => {
    const base = String(f).normalize('NFC').replace(/\.mp4$/i, '');
    const short = base.match(/^v(\d+)(?!\d)/i);
    if (short) return 'v' + Number(short[1]);
    const cut = base.lastIndexOf('-');
    const title = /VR-PELI|^long1$/i.test(base) ? 'long1' : base;
    const known = Object.keys(YT_LINKS).map(k => clean(k.replace(/\.mp4$/i, '').replace(/-Animoidut_Tarinat$/, '')))
      .find(k => !/^v\d/.test(k) && clean(title).startsWith(k));
    return known || clean(cut > 0 ? title.slice(0, cut) : title);
  };
  const clean = t => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const find = (map, f) => map[f] || Object.entries(map).find(([k]) => key(k) === key(f))?.[1];
  const info = f => find(saved, f) || find(YT_LINKS, f);
  window.ytId = f => info(f)?.id;
  const proto = HTMLMediaElement.prototype;
  const src = Object.getOwnPropertyDescriptor(proto, 'src');
  const live = new Set();

  const api = new Promise(ok => {
    window.onYouTubeIframeAPIReady = ok;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  });

  Object.defineProperty(proto, 'src', {configurable: true, get: src.get, set(value) {
    const m = String(value).match(/^videos\/([^#]+)/);
    if (!m || this.tagName !== 'VIDEO') return src.set.call(this, value);
    adapt(this, decodeURIComponent(m[1]));
  }});

  function adapt(v, file) {
    v._yt?.destroy();
    const s = v._yt = {file, player: null, ready: false, want: false, time: 0, rate: 1, muted: v.muted};
    const fire = n => v.dispatchEvent(new Event(n));
    const offset = () => info(file)?.offset || 0;
    if (info(file)) v.poster = `https://i.ytimg.com/vi/${info(file).id}/mqdefault.jpg`;
    else v.removeAttribute('poster');

    const start = () => {
      const thumb = !!v.closest('.thumb');
      if (s.box || !v.parentElement || (thumb && !info(file))) return;
      const box = s.box = document.createElement('div');
      box.style.cssText = 'position:absolute;z-index:1;background:#000;display:grid;place-items:center;overflow:hidden';
      if (getComputedStyle(v.parentElement).position === 'static') v.parentElement.style.position = 'relative';
      // hover preview: clicks pass through to the card, and the app's preview buttons stay on top
      if (thumb) { box.style.zIndex = '0'; box.style.pointerEvents = 'none'; }
      // shorts: the mouse passes through to the app's video, so hovering does not raise YouTube's controls
      const short = !!v.closest('.card');
      if (short) box.style.pointerEvents = 'none';
      v.after(box);
      live.add(v);
      if (!info(file)) {
        const b = document.createElement('button');
        b.textContent = 'Add YouTube link';
        b.onclick = e => {
          e.stopPropagation();
          const id = (prompt('YouTube link for ' + file) || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)?.[1];
          if (!id) return;
          saved[file] = {id};
          try { localStorage.setItem('ytLinks', JSON.stringify(saved)); } catch {}
          adapt(v, file); v.play();
        };
        box.append(b);
        return;
      }
      const el = box.appendChild(document.createElement('div'));
      const note = text => { const p = document.createElement('p'); p.textContent = text; p.style.cssText = 'color:#fff;padding:16px;text-align:center'; box.replaceChildren(p); };
      if (location.protocol === 'file:') { note('Open the app through the server (http://localhost:8000), not by double-clicking the file.'); return; }
      setTimeout(() => { if (s.box === box && !s.ready) note(window.YT?.Player ? 'Problem B: the YouTube script loaded, but the player did not answer.' : 'Problem A: the browser did not load the YouTube script. Turn off ad blockers and reload.'); }, 8000);
      api.then(() => {
        if (v._yt !== s || s.box !== box) return;
        s.player = new YT.Player(el, {width: '100%', height: '100%', videoId: info(file).id,
          playerVars: {playsinline: 1, rel: 0, fs: 0, controls: thumb || v.closest('.card') ? 0 : 1},
          events: {
            onError: e => note('YouTube error ' + e.data + ' for video ' + info(file).id),
            onReady: () => {
              s.ready = true;
              if (s.muted) s.player.mute();
              s.player.setPlaybackRate(s.rate);
              if (s.time) s.player.seekTo(s.time + offset(), true);
              if (s.want) s.player.playVideo();
              // browsers may block autoplay with sound: fall back to muted
              if (thumb) setTimeout(() => { if (s.box === box && s.want && s.player.getPlayerState() !== 1) { s.player.mute(); s.player.playVideo(); } }, 1200);
              fire('loadedmetadata');
            },
            onStateChange: e => {
              if (e.data === 1) { s.want = true; fire('play'); fire('playing'); }
              if (e.data === 2) { s.want = false; fire('pause'); }
              if (e.data === 0) { if (v.loop) { s.player.seekTo(0); s.player.playVideo(); } else { s.want = false; fire('ended'); } }
            }
          }});
      });
    };

    s.destroy = () => { s.player?.destroy(); s.box?.remove(); live.delete(v); };
    const prop = (name, get, set) => Object.defineProperty(v, name, {configurable: true, get, set});
    prop('currentTime', () => s.ready ? Math.max(0, s.player.getCurrentTime() - offset()) : s.time,
      t => { s.time = t; if (s.ready) s.player.seekTo(t + offset(), true); });
    prop('duration', () => s.ready ? s.player.getDuration() : NaN);
    prop('paused', () => !s.want);
    prop('muted', () => s.muted, m => { s.muted = m; if (s.ready) s.player[m ? 'mute' : 'unMute'](); });
    prop('playbackRate', () => s.rate, r => { s.rate = r; if (s.ready) s.player.setPlaybackRate(r); });
    v.play = () => { s.want = true; start(); if (s.ready) s.player.playVideo(); return Promise.resolve(); };
    v.pause = () => {
      s.want = false;
      if (v.closest('.thumb')) { s.destroy(); s.box = s.player = null; s.ready = false; s.time = 0; }
      else if (s.ready) s.player.pauseVideo();
    };
    s.start = start;
    if (v.id === 'wv') queueMicrotask(start);
  }

  setInterval(() => live.forEach(v => {
    const s = v._yt;
    if (!v.isConnected) { s.destroy(); s.box = s.player = null; s.ready = false; return; }
    Object.assign(s.box.style, {left: v.offsetLeft + 'px', top: v.offsetTop + 'px', width: v.offsetWidth + 'px', height: v.offsetHeight + 'px'});
    if (s.ready && s.player.getPlayerState() === 1) { s.want = true; v.dispatchEvent(new Event('timeupdate')); }
  }), 150);
})();
