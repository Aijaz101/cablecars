'use strict';
/* The tour: stops, panel, camera, labels and the render loop. */
(function () {
  const $ = (s) => document.querySelector(s);
  const view = $('#view'), canvas = $('#gl'), panelBody = $('#stop'), strip = $('#strip'), wipe = $('#wipe');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LIM = {
    street: { th: [0.12, 3.02], ph: [0.25, 1.62], r: [3, 46] },
    power: { th: [0.15, 2.99], ph: [0.2, 1.5], r: [8, 62] },
    cross: { ph: [0.15, 1.5], r: [8, 75] },
    turn: { ph: [0.15, 1.5], r: [8, 70] },
    map: { ph: [0.1, 1.35], r: [9, 72] }
  };
  const allOn = { powell: 'on', mason: 'on', jw: 'on', hydeN: 'on', calif: 'on', calMason: 'on' };
  const sw = (c, t) => '<span class="sw" style="background:' + c + '"></span>' + t;

  const STOPS = [
    {
      id: 'climb', line: 'works', short: 'No motor', scene: 'street', title: 'A streetcar with no motor on board',
      cam: { t: [0, 2.0, 0], r: 23, th: 0.78, ph: 1.33 }, labels: [],
      street: { ghost: 0, deep: 0, cut: 0, oncoming: true, hi: null, fog: [38, 150] },
      body: '<p>Nothing on this car drives its wheels. A steel cable runs in a channel under the street, hauled in an endless loop at a steady 9.5 miles an hour by machinery a few blocks away. The car moves by holding on to the cable and stops by letting go.</p><p class="hint">Drag the scene to look around, scroll or pinch to zoom. The tour follows the line of stops.</p>',
      stats: [['9.5 mph', 'cable speed, all day'], ['4', 'cables'], ['3', 'lines'], ['1873', 'first run']]
    },
    {
      id: 'under', line: 'works', short: 'Under the slot', scene: 'street', title: 'The cable under the slot',
      cam: { t: [0.2, 0.1, 0], r: 11, th: 1.32, ph: 1.5 }, labels: ['under'],
      street: { ghost: 0, deep: 0, cut: 1, oncoming: true, hi: null, fog: [16, 70] },
      body: '<p>Between the two running rails there is a third opening, the slot. Below it a channel carries the cable on pulleys, and frames called yokes hold rails and slot in line. Hatches in the pavement give crews access to the pulleys.</p><p>The cable is a wire rope 1¼ inches thick: six steel strands of 19 wires each, laid around a core of sisal rope.</p>',
      stats: [['1¼ in', 'rope diameter'], ['6 × 19', 'strands × wires'], ['sisal', 'rope core']]
    },
    {
      id: 'grip', line: 'works', short: 'The grip', scene: 'street', title: 'The grip, a 300-pound pair of pliers',
      cam: { t: [0, 0.55, 0], r: 6.6, th: 1.2, ph: 1.47 }, labels: ['grip'], controls: 'grip',
      street: { ghost: 1, deep: 1, cut: 1, oncoming: false, hi: 'grip', fog: [6.8, 13.5], coast: 1.6 },
      body: '<p>The grip hangs through the slot from the front of the car. It weighs more than 300 pounds and closes on the cable from both sides, like pliers. Move the lever yourself:</p>',
      after: '<p>The cable never slows down for the car. Every start is a controlled slip, like letting out a clutch, so the soft steel dies that touch the rope wear out in three or four days.</p>'
    },
    {
      id: 'brakes', line: 'works', short: 'Brakes', scene: 'street', title: 'Three ways to stop',
      cam: { t: [-1.9, 0.45, 0], r: 10.6, th: 1.35, ph: 1.46 }, labels: ['brakes'], controls: 'brakes',
      street: { ghost: 1, deep: 0, cut: 1, oncoming: false, hi: 'brakes', fog: [11, 19], coast: 0.25 },
      body: '<p>Downhill, a car in full grip cannot run faster than the rope, so the cable itself holds it to 9.5 mph. To stop, the gripman lets go and brakes. Try each one:</p>',
      after: '<p>The slot brake is for emergencies only. Once the wedge is jammed in, it can take a cutting torch to get it out.</p>'
    },
    {
      id: 'powerhouse', line: 'works', short: 'Powerhouse', scene: 'power', title: 'One room pulls every car',
      cam: { t: [2.5, 1.6, 0], r: 50, th: 1.12, ph: 1.0 }, labels: ['power'],
      body: '<p>All four cables begin and end at the powerhouse at Washington and Mason streets, in the same brick building as the car barn and the Cable Car Museum. Each cable has its own 510-horsepower electric motor, reduction gears and winding wheels.</p><p>The rope wraps the paired wheels in a figure 8 for traction, then rounds a tension wheel on a carriage that is moved back as the cable stretches. Until the 1984 rebuild a single 750 hp motor drove everything.</p><p class="hint">Layout simplified. Cables are colour-coded here and on the map.</p>',
      stats: [['4 × 510 hp', 'one motor per cable'], ['21,700 ft', 'California, the longest rope'], ['9,300 ft', 'Powell, the shortest']]
    },
    {
      id: 'crossing', line: 'works', short: 'Let go', scene: 'cross', title: 'Letting go at California Street',
      cam: { t: [0, -0.4, 0], r: 31, th: 0.42, ph: 1.17 }, labels: ['cross'],
      body: '<p>Where two cable lines cross, only one rope can be on top. By long custom the older line keeps it, and California Street opened in 1878, ten years before Powell. So California cars cross in full grip while Powell cars drop the rope, coast over, and take it again.</p><p>Pulleys press the Powell cable down so it passes underneath. If a gripman holds on too long, an alarm sounds and a device under the street forces the cable out of the grip. A signal tower has stood on this corner since 1907 to say whose turn it is.</p><p class="hint">Simplified: wharf-bound Powell cars really coast more than three blocks before taking a rope again.</p>'
    },
    {
      id: 'turntable', line: 'works', short: 'Turntable', scene: 'turn', title: 'Turning around by hand',
      cam: { t: [0, 0, -6], r: 39, th: 1.25, ph: 0.98 }, labels: ['turn'],
      body: '<p>Powell cars are single-ended, with controls at the front only. At the end of the line the cable swings round a large wheel in a pit and heads back uphill. The car lets go, rolls onto a turntable, and the gripman and conductor push it half a turn before rolling it off onto the outbound track.</p><p>California Street cars are double-ended, with a grip at each end, so they simply reverse over a switch.</p>',
      stats: [['27 ft 6 in', 'Powell car, 15,500 lb'], ['30 ft 3 in', 'California car, 16,800 lb'], ['60 / 68', 'riders per car']]
    },
    {
      id: 'system', line: 'works', short: 'The system', scene: 'map', title: 'Four cables, three lines',
      cam: { t: [0.5, 0.6, 0], r: 43, th: 1.3, ph: 0.82 }, labels: ['places', 'sys'],
      map: { layers: allOn, cars: true, era: 1, marks: true },
      body: '<p>Three routes run today on four ropes. Both Powell lines ride the Powell cable from Market Street up Nob Hill. Past the powerhouse they split onto the Mason and Hyde cables. The California cable runs the length of California Street and reaches the powerhouse through a tunnel under Mason.</p>' +
        '<ul class="legend"><li>' + sw('#0e86b8', 'Powell cable') + '</li><li>' + sw('#f2a31c', 'Mason cable') + '</li><li>' + sw('#2fa860', 'Hyde cable') + '</li><li>' + sw('#d8334f', 'California cable') + '</li></ul>' +
        '<p class="hint">Hills are exaggerated and the split between cables is simplified.</p>',
      stats: [['2.1 mi', 'Powell–Hyde'], ['1.6 mi', 'Powell–Mason'], ['1.4 mi', 'California St'], ['21%', 'steepest grade, on Hyde']]
    },
    {
      id: 'y1873', line: 'history', short: '1873', scene: 'map', title: 'Hallidie’s gamble on Clay Street',
      cam: { t: [0, 1.2, 2.6], r: 17, th: 1.45, ph: 0.9 }, labels: ['h1873'],
      map: { layers: { clay: 'hot' }, cars: false, era: 0 },
      body: '<p>Andrew Smith Hallidie made wire rope for the mines, where cables already hauled ore cars. By the city’s account the idea came in 1869, after he watched horses struggle to pull a streetcar up a wet hill.</p><p>His Clay Street Hill Railroad made its first run at 4 a.m. on August 2, 1873, a day past its franchise deadline. One version of the story has the gripman look down the hill and quit, leaving Hallidie to take the car down himself. Paying service began on September 1.</p>',
      stats: [['Aug 2, 1873', 'first test run'], ['Sept 1, 1873', 'public service']]
    },
    {
      id: 'y1890', line: 'history', short: '1880s', scene: 'map', title: 'Cable fever',
      cam: { t: [-1, 0.6, 2], r: 38, th: 1.4, ph: 0.72 }, labels: ['h1890'],
      map: { layers: { clay: 'hist', sacClay: 'hist', calif: 'hist', calWest: 'hist', sutter: 'hist', geary: 'hist', union: 'hist', market: 'hist', powell: 'hist', mason: 'hist', jw: 'hist', washJack: 'hist' }, cars: false, era: 0 },
      body: '<p>For four years Clay Street was the only cable line. Then came Sutter Street (1877), California Street (1878), Geary (1880), the Presidio &amp; Ferries on Union Street (1882), Market Street (1883), the Ferries &amp; Cliff House with its Powell Street lines (1888) and the Omnibus company (1889).</p><p>Between 1873 and 1890 eight companies built 23 lines, out to the Presidio, Golden Gate Park and Noe Valley.</p><p class="hint">The map shows some of the lines that crossed this corner of the city. Routes are approximate.</p>',
      stats: [['8', 'companies'], ['23', 'lines'], ['53 mi', 'of track']]
    },
    {
      id: 'y1906', line: 'history', short: '1906', scene: 'map', title: 'Earthquake, fire and the electric streetcar',
      cam: { t: [1, 0.4, 0.5], r: 41, th: 1.2, ph: 0.72 }, labels: ['h1906'],
      map: { layers: { clay: 'cut', sacClay: 'cut', calif: 'cut', calWest: 'cut', sutter: 'cut', geary: 'cut', union: 'cut', market: 'cut', powell: 'cut', mason: 'cut', jw: 'cut', washJack: 'cut', ojh: 'cut', hydeN: 'cut' }, cars: false, era: 0, fire: 1 },
      body: '<p>The electric streetcar, practical from 1888, cost about half as much to build and run. Cable held on where hills were too steep, and on Market Street, where influential residents would not have overhead wires.</p><p>On April 18, 1906 the earthquake and fire destroyed powerhouses, car barns and 117 cable cars. Most lines came back electric. By 1912 only eight cable lines were left.</p>',
      stats: [['117', 'cable cars destroyed'], ['8', 'lines left by 1912']]
    },
    {
      id: 'y1947', line: 'history', short: '1947', scene: 'map', title: 'The cable car war',
      cam: { t: [0, 0.6, 0], r: 34, th: 1.25, ph: 0.8 }, labels: ['h1947'],
      map: { layers: { powell: 'threat', mason: 'threat', jw: 'threat', washJack: 'threat', calif: 'hist', calWest: 'hist', ojh: 'hist', hydeN: 'hist' }, cars: false, era: 0.35 },
      body: '<p>In 1947 Mayor Roger Lapham set out to replace the city’s two Powell Street lines with buses. Friedel Klussmann answered with the Citizens’ Committee to Save the Cable Cars and forced the question onto the ballot.</p><p>That November voters kept the Powell lines by more than three to one.</p>',
      stats: [['166,989', 'votes to keep them'], ['51,457', 'against']]
    },
    {
      id: 'y1957', line: 'history', short: '1950s', scene: 'map', title: 'Cut in half, then spliced',
      cam: { t: [0.5, 0.6, 0.5], r: 44, th: 1.38, ph: 0.8 }, labels: ['h1957'],
      map: { layers: { powell: 'on', mason: 'on', calif: 'on', jw: 'hot', hydeN: 'hot', calWest: 'cut', ojh: 'cut', washJack: 'cut' }, cars: false, era: 0.4 },
      body: '<p>The private California Street Cable Railroad shut down in 1951 when it could not afford insurance. The city bought it and reopened its lines the next year.</p><p>A second fight in 1954 went the other way and about half the remaining track was cut. California Street service ended west of Van Ness. The O’Farrell, Jones &amp; Hyde and Washington–Jackson lines were broken up, and in 1957 their surviving halves were joined to make today’s Powell–Hyde line.</p>'
    },
    {
      id: 'y1964', line: 'history', short: '1964', scene: 'map', title: 'A landmark that moves',
      cam: { t: [0, 0.6, -1], r: 38, th: 1.05, ph: 0.85 }, labels: ['places'],
      map: { layers: allOn, cars: true, era: 0.5 },
      body: '<p>In 1964 the cable car system was named a National Historic Landmark, a rare landmark that people ride to work. The lines are also written into the city charter, along with a minimum level of service.</p>',
      stats: [['1964', 'National Historic Landmark']]
    },
    {
      id: 'y1984', line: 'history', short: '1982–84', scene: 'map', title: 'Rebuilt from the ground up',
      cam: { t: [0, 0.6, -1], r: 35, th: 1.35, ph: 0.9 }, labels: ['places'],
      map: { layers: { powell: 'hot', mason: 'hot', jw: 'hot', hydeN: 'hot', calif: 'hot', calMason: 'hot' }, cars: false, era: 0.85 },
      body: '<p>By 1979 the system was worn out and closed for about half a year of emergency repairs. Engineers concluded that everything below street level had to be replaced.</p><p>Service stopped on September 22, 1982. Crews rebuilt 69 blocks of track and channel in concrete, gutted the car barn and powerhouse inside its brick walls, and installed new winding machinery. It cost about $60 million, mostly federal money topped up by local donors. The California line reopened in May 1984 and the Powell lines on June 21.</p>',
      stats: [['69', 'blocks rebuilt'], ['$60M', 'approximate cost'], ['21 months', 'out of service']]
    },
    {
      id: 'today', line: 'history', short: 'Today', scene: 'map', title: 'Still climbing',
      cam: { t: [0.5, 0.6, 0], r: 43, th: 1.3, ph: 0.82 }, labels: ['places'],
      map: { layers: allOn, cars: true, era: 1, marks: true },
      body: '<p>Forty cars are on the roster: 28 single-ended Powell cars and 12 double-ended California cars. Service stopped for the pandemic in March 2020 and returned in August 2021. About 8,200 people rode on a typical weekday in spring 2026.</p><p>A single ride costs $9. It rises to $12 on January 4, 2027, when an $18 Cable Car Plus day pass also starts.</p>' +
        '<details class="src"><summary>Sources</summary><ul>' +
        '<li><a href="https://cablecarmuseum.org/archive/Anat/Anat.html">Cable Car Museum, how cable cars operate</a></li>' +
        '<li><a href="https://sfmta.com/getting-around/muni/cable-cars/cable-car-history">SFMTA, cable car history</a></li>' +
        '<li><a href="https://www.streetcar.org/wheels-motion/cable-cars-work/">Market Street Railway, how cable cars work</a></li>' +
        '<li><a href="https://streetcar.org/1984_rejuvenation/">Market Street Railway, the 1982–84 rebuild</a></li>' +
        '<li><a href="https://cable-car-guy.com/html/cchow.html">Joe Thompson, how do cable cars work?</a></li>' +
        '<li><a href="https://en.wikipedia.org/wiki/San_Francisco_cable_car_system">Wikipedia, San Francisco cable car system</a></li>' +
        '<li><a href="https://sfmta.com/Fares">SFMTA fares</a></li></ul></details>',
      stats: [['40', 'cars on the roster'], ['$9', 'single ride, $12 from Jan 4, 2027']]
    }
  ];

  const state = CC.state = { grip: 2, brake: { wheel: false, track: false, slot: false }, ghost: 0, deep: 0, cut: 0, oncoming: true, hi: null, fog: [38, 150] };
  let cur = 0, paused = reduce, speedEls = null;

  /* ---------- panel ---------- */
  function renderPanel() {
    const s = STOPS[cur];
    const n = STOPS.filter((x) => x.line === s.line), k = n.indexOf(s) + 1;
    let h = '<p class="kicker ' + s.line + '">' + (s.line === 'works' ? 'How it works' : 'History') + ' <span>' + k + ' of ' + n.length + '</span></p>';
    h += '<h1>' + (s.line === 'history' && s.short !== 'Today' ? '<span class="yr">' + s.short + '</span> ' : '') + s.title + '</h1>' + s.body;
    if (s.controls === 'grip') {
      h += '<div class="ctl" role="group" aria-label="Grip lever"><div class="seg">' +
        [['0', 'Release', 'Jaws open. The cable drops clear.'], ['1', 'Partial', 'Cable rides in the jaws but slides through.'], ['2', 'Full grip', 'Dies clamp the cable. The car is pulled.']]
          .map((o) => '<button type="button" data-grip="' + o[0] + '" aria-pressed="' + (state.grip == o[0]) + '" title="' + o[2] + '">' + o[1] + '</button>').join('') +
        '</div><p class="note" id="gripnote"></p><div class="meters"><div><b id="vcar">9.5</b><span>car, mph</span></div><div><b>9.5</b><span>cable, mph</span></div></div></div>';
    }
    if (s.controls === 'brakes') {
      h += '<div class="ctl" role="group" aria-label="Brakes"><div class="tog">' +
        [['wheel', 'Wheel brakes', 'Steel shoes on all eight wheels. A foot pedal works the front truck; on Powell cars the conductor’s lever works the rear.'],
          ['track', 'Track brakes', 'Two-foot blocks of soft Monterey fir pushed down onto the rails.'],
          ['slot', 'Slot brake', 'A red lever drives an 18-inch steel wedge into the slot.']]
          .map((o) => '<button type="button" data-brake="' + o[0] + '" aria-pressed="' + state.brake[o[0]] + '"><b>' + o[1] + '</b><span>' + o[2] + '</span></button>').join('') +
        '</div><div class="meters"><div><b id="vcar">9.5</b><span>car, mph</span></div><div><b>9.5</b><span>cable, mph</span></div></div></div>';
    }
    if (s.after) h += s.after;
    if (s.stats) h += '<dl class="stats">' + s.stats.map((x) => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('') + '</dl>';
    panelBody.innerHTML = h;
    panelBody.scrollTop = 0; $('#panel').scrollTop = 0;
    speedEls = panelBody.querySelector('#vcar');
    gripNote();
    $('#prev').disabled = cur === 0; $('#next').disabled = cur === STOPS.length - 1;
    $('#next').textContent = cur === STOPS.length - 1 ? 'End of the line' : 'Next: ' + STOPS[cur + 1].short + ' →';
    strip.querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-current', i === cur ? 'step' : 'false'); b.classList.toggle('done', i < cur); });
    const cb = strip.querySelectorAll('button')[cur];
    if (cb && cb.scrollIntoView && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = cb.offsetLeft - strip.clientWidth / 2;
  }
  function gripNote() {
    const el = panelBody.querySelector('#gripnote'); if (!el) return;
    el.textContent = ['Released: jaws wide open, the cable drops onto its pulleys and the car coasts.', 'Partial: the cable sits in the jaws but slides through. No pull.', 'Full grip: the dies clamp the rope and the car comes up to cable speed.'][state.grip];
    panelBody.querySelectorAll('[data-grip]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grip == state.grip)));
  }
  panelBody.addEventListener('click', (e) => {
    const g = e.target.closest('[data-grip]'), b = e.target.closest('[data-brake]');
    if (g) { state.grip = +g.dataset.grip; gripNote(); if (paused) togglePause(); }
    if (b) {
      const k = b.dataset.brake; state.brake[k] = !state.brake[k]; b.setAttribute('aria-pressed', String(state.brake[k]));
      state.grip = (state.brake.wheel || state.brake.track || state.brake.slot) ? 0 : 2;
      if (paused) togglePause();
    }
  });

  /* ---------- strip of stops ---------- */
  (function buildStrip() {
    let h = '';
    ['works', 'history'].forEach((line) => {
      h += '<div class="segm ' + line + '"><span class="cap">' + (line === 'works' ? 'How it works' : 'History') + '</span><ol>';
      STOPS.forEach((s, i) => { if (s.line === line) h += '<li><button type="button" data-i="' + i + '" title="' + s.title + '"><i></i><span>' + s.short + '</span></button></li>'; });
      h += '</ol></div>';
    });
    strip.innerHTML = h;
    strip.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) go(+b.dataset.i); });
  })();
  $('#prev').addEventListener('click', () => go(cur - 1));
  $('#next').addEventListener('click', () => go(cur + 1));
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1);
  });
  window.addEventListener('hashchange', () => { const i = STOPS.findIndex((s) => '#' + s.id === location.hash); if (i >= 0 && i !== cur) go(i, true); });
  function togglePause() { paused = !paused; $('#pause').textContent = paused ? 'Play' : 'Pause'; $('#pause').setAttribute('aria-pressed', String(paused)); }
  $('#pause').addEventListener('click', togglePause);
  if (paused) { $('#pause').textContent = 'Play'; $('#pause').setAttribute('aria-pressed', 'true'); }

  /* ---------- 3D ---------- */
  let renderer = null, camera = null, T = window.THREE;
  const built = {}, builders = { street: 'buildStreet', power: 'buildPower', cross: 'buildCross', turn: 'buildTurn', map: 'buildMap' };
  let active = null;
  const cam = { t: null, r: 19, th: 1, ph: 1.2 }, goal = { t: null, r: 19, th: 1, ph: 1.2 };
  let tween = 1, from = null;

  function fail(msg) { $('#nogl').hidden = false; $('#nogl').textContent = msg; }
  function init3D() {
    if (!T) return fail('The 3D library did not load, so only the written tour is available.');
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) { renderer = null; return fail('This browser could not start WebGL, so only the written tour is available.'); }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    CC.small = Math.min(window.innerWidth, window.innerHeight) < 700;
    CC.setupEnv(renderer);
    camera = new T.PerspectiveCamera(38, 1, 0.2, 1600);
    cam.t = new T.Vector3(); goal.t = new T.Vector3();
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(view); else window.addEventListener('resize', resize);
  }
  function resize() {
    if (!renderer) return;
    const w = Math.max(1, view.clientWidth), h = Math.max(1, view.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = window.matchMedia('(min-width: 861px)').matches;
    const shift = wide ? ($('#panel').getBoundingClientRect().right) / 2 : 0;
    const lift = wide ? $('#line').offsetHeight / 2 : 0;
    camera.setViewOffset(w, h, -shift, lift, w, h);
    camera.fov = w / h < 0.9 ? 50 : 38;
    camera.updateProjectionMatrix();
  }
  function scene(key) {
    if (!built[key]) built[key] = CC[builders[key]]();
    return built[key];
  }
  function applyStop(s, snap) {
    if (s.street) Object.assign(state, s.street);
    state.grip = 2; state.brake.wheel = state.brake.track = state.brake.slot = false;
    if (!renderer) return;
    const sc = scene(s.scene);
    if (s.map && sc.configure) sc.configure(s.map);
    active = sc;
    goal.t.set(s.cam.t[0], s.cam.t[1], s.cam.t[2]); goal.r = s.cam.r; goal.th = s.cam.th; goal.ph = s.cam.ph;
    if (camera.aspect < 0.9) goal.r *= 1.05;
    if (snap || reduce) { cam.t.copy(goal.t); cam.r = goal.r; cam.th = goal.th; cam.ph = goal.ph; tween = 1; state.snap = true; }
    else { from = { t: cam.t.clone(), r: cam.r, th: cam.th, ph: cam.ph }; tween = 0; }
    CC.labels.forEach((L) => { L.on = L.scene === s.scene && s.labels.indexOf(L.set) >= 0; if (!L.on) L.el.style.display = 'none'; });
  }
  let wiping = false;
  function go(i, fromHash) {
    if (i < 0 || i >= STOPS.length || i === cur || wiping) return;
    const prev = STOPS[cur], s = STOPS[i];
    cur = i; renderPanel();
    if (!fromHash) { try { history.replaceState(null, '', '#' + s.id); } catch (e) { try { location.hash = s.id; } catch (e2) { /* fine */ } } }
    if (prev.scene !== s.scene && renderer && !reduce) {
      wiping = true; wipe.classList.add('on');
      setTimeout(() => { try { applyStop(s, true); } catch (e) { console.error(e); } requestAnimationFrame(() => requestAnimationFrame(() => { wipe.classList.remove('on'); wiping = false; })); }, 230);
    } else applyStop(s, prev.scene !== s.scene);
  }

  /* ---------- orbit ---------- */
  const ptrs = new Map(); let pinch = 0;
  function userMoved() { if (tween < 1) { tween = 1; } goal.r = cam.r; goal.th = cam.th; goal.ph = cam.ph; goal.t.copy(cam.t); }
  function clampCam() {
    const L = LIM[STOPS[cur].scene];
    if (L.th) cam.th = CC.clamp(cam.th, L.th[0], L.th[1]);
    cam.ph = CC.clamp(cam.ph, L.ph[0], L.ph[1]); cam.r = CC.clamp(cam.r, L.r[0], L.r[1]);
  }
  canvas.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (ptrs.size === 1) { userMoved(); cam.th += dx * 0.006; cam.ph -= dy * 0.005; clampCam(); }
    else if (ptrs.size === 2) {
      const a = Array.from(ptrs.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      if (pinch) { userMoved(); cam.r *= pinch / d; clampCam(); } pinch = d;
    }
  });
  const up = (e) => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); userMoved(); cam.r *= Math.exp(e.deltaY * 0.0012); clampCam(); }, { passive: false });
  $('#reset').addEventListener('click', () => applyStop(STOPS[cur], false));

  /* ---------- loop ---------- */
  const v3 = T ? new T.Vector3() : null;
  let last = performance.now(), hud = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!renderer || !active) return;
    if (tween < 1) {
      tween = Math.min(1, tween + dt / 1.5);
      const k = tween * tween * (3 - 2 * tween);
      cam.t.lerpVectors(from.t, goal.t, k); cam.r = CC.lerp(from.r, goal.r, k); cam.ph = CC.lerp(from.ph, goal.ph, k);
      let d = goal.th - from.th; if (!LIM[STOPS[cur].scene].th) { d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; }
      cam.th = from.th + d * k;
    }
    const sp = Math.sin(cam.ph);
    camera.position.set(cam.t.x + cam.r * sp * Math.cos(cam.th), cam.t.y + cam.r * Math.cos(cam.ph), cam.t.z + cam.r * sp * Math.sin(cam.th));
    camera.lookAt(cam.t);
    active.update(paused ? 0 : dt, state); state.snap = false;
    { const u = active.scene.userData, d = paused ? 0 : dt; if (u.clouds) u.clouds.rotation.y += d * 0.004; if (u.tick) for (let k = 0; k < u.tick.length; k++) u.tick[k](d); }
    renderer.render(active.scene, camera);

    const w = view.clientWidth, h = view.clientHeight;
    for (let i = 0; i < CC.labels.length; i++) {
      const L = CC.labels[i]; if (!L.on) continue;
      L.a.getWorldPosition(v3); v3.project(camera);
      const ok = v3.z < 1 && v3.z > -1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
      L.el.style.display = ok ? 'block' : 'none';
      if (ok) L.el.style.transform = 'translate(' + ((v3.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-v3.y * 0.5 + 0.5) * h).toFixed(1) + 'px)';
    }
    hud += dt;
    if (speedEls && hud > 0.12 && built.street) { hud = 0; speedEls.textContent = (built.street.speed / CC.MPH).toFixed(1); }
  }

  /* ---------- start ---------- */
  const start = Math.max(0, STOPS.findIndex((s) => '#' + s.id === location.hash));
  cur = start;
  renderPanel();
  init3D();
  try { applyStop(STOPS[cur], true); } catch (e) { console.error(e); renderer = null; fail('The 3D scene hit an error, so only the written tour is available.'); }
  CC.go = go; CC.stops = STOPS; CC.view = { cam, goal, get renderer() { return renderer; } };
  requestAnimationFrame(frame);
})();
