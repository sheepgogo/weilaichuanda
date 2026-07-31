/* =========================================================
   未来穿搭 Future Outfit — 交互逻辑
   数据来源：Open-Meteo 免费天气 API（无需 key）
   ========================================================= */

/* ---------- 工具 ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

/* ---------- Tab 切换 ---------- */
$('#tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  $$('.tab').forEach((t) => t.classList.remove('active'));
  btn.classList.add('active');
  $$('.panel').forEach((p) => p.classList.remove('active'));
  $('#' + btn.dataset.target).classList.add('active');
});

/* =========================================================
   天气查询
   ========================================================= */
const WMO = {
  0: ['晴', '☀️'], 1: ['大致晴朗', '🌤️'], 2: ['局部多云', '⛅'], 3: ['阴', '☁️'],
  45: ['雾', '🌫️'], 48: ['雾凇', '🌫️'],
  51: ['小毛毛雨', '🌦️'], 53: ['毛毛雨', '🌦️'], 55: ['大毛毛雨', '🌧️'],
  56: ['冻毛毛雨', '🌧️'], 57: ['冻毛毛雨', '🌧️'],
  61: ['小雨', '🌧️'], 63: ['中雨', '🌧️'], 65: ['大雨', '🌧️'],
  66: ['冻雨', '🌧️'], 67: ['冻雨', '🌧️'],
  71: ['小雪', '🌨️'], 73: ['中雪', '❄️'], 75: ['大雪', '❄️'], 77: ['雪粒', '🌨️'],
  80: ['阵雨', '🌦️'], 81: ['强阵雨', '🌧️'], 82: ['暴雨', '⛈️'],
  85: ['阵雪', '🌨️'], 86: ['强阵雪', '❄️'],
  95: ['雷阵雨', '⛈️'], 96: ['雷阵雨伴冰雹', '⛈️'], 99: ['强雷暴伴冰雹', '⛈️'],
};
const wmoInfo = (code) => WMO[code] || ['未知', '🌡️'];

async function geocode(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.results || !data.results.length) throw new Error('未找到该城市');
  const r = data.results[0];
  return { lat: r.latitude, lon: r.longitude, name: r.name, country: r.country || '' };
}

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('天气请求失败');
  return res.json();
}

function showWeather(cityLabel, cur) {
  const [desc, icon] = wmoInfo(cur.weather_code);
  $('#wCity').textContent = cityLabel;
  $('#wDesc').textContent = desc;
  $('#wIcon').textContent = icon;
  $('#wTemp').textContent = Math.round(cur.temperature_2m);
  $('#wFeels').textContent = Math.round(cur.apparent_temperature);
  $('#wHumidity').textContent = cur.relative_humidity_2m;
  $('#wWind').textContent = Math.round(cur.wind_speed_10m);
  $('#wPrecip').textContent = cur.precipitation ?? 0;
  $('#weatherHint').classList.add('hidden');
  $('#weatherCard').classList.remove('hidden');
  $('#weatherError').classList.add('hidden');
}

function weatherError(msg) {
  $('#weatherCard').classList.add('hidden');
  $('#weatherHint').classList.add('hidden');
  const el = $('#weatherError');
  el.textContent = '⚠️ ' + msg + '（请检查网络后重试）';
  el.classList.remove('hidden');
}

async function queryByCity(city) {
  if (!city) return;
  try {
    const geo = await geocode(city);
    const w = await fetchWeather(geo.lat, geo.lon);
    showWeather(`${geo.name} · ${geo.country}`, w.current);
  } catch (err) {
    weatherError(err.message || '查询出错');
  }
}

async function queryByLocation() {
  if (!navigator.geolocation) { weatherError('当前浏览器不支持定位'); return; }
  $('#weatherHint').textContent = '正在获取定位…';
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const w = await fetchWeather(pos.coords.latitude, pos.coords.longitude);
        showWeather('我的位置', w.current);
      } catch (err) { weatherError(err.message || '定位天气获取失败'); }
    },
    () => weatherError('定位被拒绝，请改用城市名查询'),
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

$('#searchBtn').addEventListener('click', () => queryByCity($('#cityInput').value.trim()));
$('#cityInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') queryByCity($('#cityInput').value.trim()); });
$('#locBtn').addEventListener('click', queryByLocation);

/* =========================================================
   穿搭建议
   ========================================================= */
function getAdvice(temp, code, wind) {
  let level, base;
  if (temp <= 0) {
    level = '严寒（≤0°C）';
    base = [
      ['🧥', '加厚羽绒服 / 长款棉服'],
      ['🧶', '保暖内层：毛衣 + 秋衣秋裤'],
      ['🧣', '围巾、帽子、手套全套保暖'],
      ['👢', '防滑雪地靴 + 厚羊毛袜'],
    ];
  } else if (temp <= 10) {
    level = '寒冷（0–10°C）';
    base = [
      ['🧥', '羽绒服或厚呢大衣'],
      ['🧶', '针织毛衣 / 卫衣打底'],
      ['👖', '加绒长裤'],
      ['🧣', '围巾备着，早晚温差大'],
    ];
  } else if (temp <= 15) {
    level = '凉（10–15°C）';
    base = [
      ['🧥', '风衣 / 夹克 / 薄呢外套'],
      ['👕', '长袖衬衫或薄毛衣'],
      ['👖', '休闲长裤'],
      ['👟', '普通运动鞋即可'],
    ];
  } else if (temp <= 20) {
    level = '舒适（15–20°C）';
    base = [
      ['👔', '薄长袖 / 卫衣 / 单层衬衫'],
      ['👖', '长裤或薄款九分裤'],
      ['🧥', '备一件薄外套应对空调房'],
    ];
  } else if (temp <= 25) {
    level = '温暖（20–25°C）';
    base = [
      ['👕', '短袖 T 恤 / 薄长袖'],
      ['🩳', '薄长裤或七分裤'],
      ['👟', '透气运动鞋 / 帆布鞋'],
    ];
  } else if (temp <= 30) {
    level = '炎热（25–30°C）';
    base = [
      ['👕', '纯棉 / 亚麻短袖，透气吸汗'],
      ['🩳', '短裤 / 轻薄裙装'],
      ['🕶️', '遮阳帽 + 太阳镜'],
    ];
  } else {
    level = '酷暑（≥30°C）';
    base = [
      ['👕', '极轻薄透气衣物，浅色最佳'],
      ['🩳', '短裤 / 透气裙'],
      ['💧', '随身补水，避免长时间暴晒'],
      ['🧴', '涂抹防晒霜'],
    ];
  }

  const items = base.map(([emoji, text]) => ({ emoji, text }));
  const condText = [];

  if (code != null) {
    const rain = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82];
    const snow = [71, 73, 75, 77, 85, 86];
    const storm = [95, 96, 99];
    const fog = [45, 48];
    if (rain.includes(code)) {
      items.push({ emoji: '🌂', text: '带伞或穿雨衣，鞋子选防水的' });
      condText.push('有降雨');
    } else if (snow.includes(code)) {
      items.push({ emoji: '❄️', text: '雪地靴防滑，外层加厚防风' });
      condText.push('有降雪');
    } else if (storm.includes(code)) {
      items.push({ emoji: '⛈️', text: '雷雨天气尽量减少外出，带伞防雷' });
      condText.push('雷雨');
    } else if (fog.includes(code)) {
      items.push({ emoji: '💡', text: '雾天穿鲜艳 / 带反光条衣物，注意交通安全' });
      condText.push('有雾');
    }
    if (wind != null && wind >= 25) {
      items.push({ emoji: '🌀', text: `风力较大（${Math.round(wind)} km/h），选防风外套` });
    }
  }

  const tip = (temp <= 0)
    ? '严寒天气注意保暖末梢（手、脚、耳），避免长时间户外暴露。'
    : (temp >= 30)
    ? '高温时段（11:00–15:00）尽量减少暴晒，多补水防中暑。'
    : '昼夜温差可能较大，外出可叠穿、方便随时增减。';

  return { level, items, condText, tip };
}

function renderAdvice(temp, code, wind, label) {
  const a = getAdvice(temp, code, wind);
  $('#aCond').textContent = a.condText.length ? a.condText.join(' · ') : (label || '通用建议');
  $('#aTemp').textContent = a.level;
  const list = $('#adviceList');
  list.innerHTML = '';
  a.items.forEach((it) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="emoji">${it.emoji}</span><span>${it.text}</span>`;
    list.appendChild(li);
  });
  $('#adviceTip').textContent = '💡 ' + a.tip;
  $('#adviceResult').classList.remove('hidden');
}

async function adviceByCity(city) {
  if (!city) return;
  try {
    const geo = await geocode(city);
    const w = await fetchWeather(geo.lat, geo.lon);
    const c = w.current;
    renderAdvice(c.apparent_temperature, c.weather_code, c.wind_speed_10m, `${geo.name} · ${geo.country}`);
  } catch (err) {
    $('#adviceTip').textContent = '⚠️ ' + (err.message || '查询失败');
    $('#adviceResult').classList.remove('hidden');
  }
}

$('#adviceBtn').addEventListener('click', () => adviceByCity($('#adviceCity').value.trim()));
$('#adviceCity').addEventListener('keydown', (e) => { if (e.key === 'Enter') adviceByCity($('#adviceCity').value.trim()); });
$('#adviceLocBtn').addEventListener('click', () => {
  if (!navigator.geolocation) { $('#adviceTip').textContent = '⚠️ 浏览器不支持定位'; $('#adviceResult').classList.remove('hidden'); return; }
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const w = await fetchWeather(pos.coords.latitude, pos.coords.longitude);
        const c = w.current;
        renderAdvice(c.apparent_temperature, c.weather_code, c.wind_speed_10m, '我的位置');
      } catch (err) { $('#adviceTip').textContent = '⚠️ ' + (err.message || '获取失败'); $('#adviceResult').classList.remove('hidden'); }
    },
    () => { $('#adviceTip').textContent = '⚠️ 定位被拒绝，请改用城市名'; $('#adviceResult').classList.remove('hidden'); },
    { enableHighAccuracy: true, timeout: 8000 }
  );
});

$('#tempChips').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  $$('#tempChips .chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active');
  renderAdvice(Number(chip.dataset.temp), null, null, '按温度区间');
});

/* =========================================================
   穿搭小游戏
   ========================================================= */
const QUESTIONS = [
  { q: '气温 -5°C 的严寒天，只穿一件薄卫衣出门。', answer: false, explain: '严寒需要厚羽绒服加保暖内层，薄卫衣远远不够。' },
  { q: '气温 -10°C 时戴帽子、手套和围巾保暖。', answer: true, explain: '严寒天气保护头、手、脖等暴露部位很重要。' },
  { q: '气温 -3°C，穿加厚羽绒服出门。', answer: true, explain: '严寒穿加厚羽绒服是正确的保暖选择。' },
  { q: '0°C 左右只穿单鞋、不穿厚袜。', answer: false, explain: '接近冰点应穿保暖厚袜和防寒鞋，单鞋易冻脚。' },
  { q: '气温 -3°C，穿雪地靴比穿凉鞋合适。', answer: true, explain: '严寒雪地靴保暖防滑，凉鞋完全不合适。' },
  { q: '气温 5°C 的寒冷天，穿短袖短裤出门。', answer: false, explain: '5°C 偏冷，应穿外套长裤而非短袖短裤。' },
  { q: '气温 10°C 的凉天，穿风衣很合适。', answer: true, explain: '10°C 左右风衣/夹克正好应对凉意。' },
  { q: '气温 8°C 穿薄呢大衣。', answer: true, explain: '薄呢大衣适合 0–10°C 的寒冷区间。' },
  { q: '寒冷天气把秋衣秋裤当作内层打底。', answer: true, explain: '保暖内层能有效锁温，是寒冷天的好做法。' },
  { q: '0–10°C 的天气只穿一件 T 恤。', answer: false, explain: '这个区间需要外套，单 T 恤会冷。' },
  { q: '气温 18°C 穿薄长袖或卫衣合适。', answer: true, explain: '18°C 属于舒适偏凉，薄长袖/卫衣刚好。' },
  { q: '气温 20°C 穿厚羽绒服出门。', answer: false, explain: '20°C 已较舒适，穿羽绒服会过热。' },
  { q: '舒适温度下叠穿一件薄外套，应对空调房。', answer: true, explain: '叠穿方便在室内外温差间增减，很实用。' },
  { q: '气温 16°C 穿短袖短裤会偏凉。', answer: true, explain: '16°C 对多数人来说单穿短袖短裤偏凉，建议长袖。' },
  { q: '气温 19°C 穿单层衬衫没问题。', answer: true, explain: '19°C 舒适区间，单层衬衫正合适。' },
  { q: '气温 23°C 穿短袖 T 恤合适。', answer: true, explain: '23°C 温暖，短袖 T 恤正合适。' },
  { q: '气温 22°C 穿厚毛衣。', answer: false, explain: '22°C 已温暖，厚毛衣会过热出汗。' },
  { q: '气温 25°C 穿透气运动鞋。', answer: true, explain: '温暖天透气鞋更舒服。' },
  { q: '气温 24°C 穿薄长裤或七分裤。', answer: true, explain: '24°C 薄长裤/七分裤都合适。' },
  { q: '气温 28°C 穿纯棉短袖透气吸汗。', answer: true, explain: '炎热天纯棉短袖透气舒适。' },
  { q: '气温 27°C 穿羽绒服出门。', answer: false, explain: '27°C 炎热，穿羽绒服会中暑。' },
  { q: '气温 26°C 戴遮阳帽。', answer: true, explain: '晴天炎热戴遮阳帽防晒又凉快。' },
  { q: '气温 30°C 穿亚麻衣物。', answer: true, explain: '亚麻透气，适合炎热天气。' },
  { q: '气温 29°C 穿短裤。', answer: true, explain: '接近 30°C 穿短裤很合适。' },
  { q: '气温 35°C 穿极轻薄浅色衣物。', answer: true, explain: '酷暑浅色轻薄衣物更凉快。' },
  { q: '气温 36°C 长时间暴晒且不补水。', answer: false, explain: '酷暑暴晒不补水极易中暑，要及时喝水。' },
  { q: '气温 33°C 出门前涂抹防晒霜。', answer: true, explain: '高温强紫外线下防晒很有必要。' },
  { q: '气温 38°C 穿深色厚外套。', answer: false, explain: '深色吸热，酷暑穿厚外套非常不合适。' },
  { q: '气温 32°C 随身带水补水。', answer: true, explain: '酷暑补水防中暑，做法正确。' },
  { q: '酷暑天穿不透气化纤衣服。', answer: false, explain: '不透气衣物闷热，酷暑应选透气材质。' },
  { q: '下雨天出门带伞或穿雨衣。', answer: true, explain: '雨天防雨装备是基本操作。' },
  { q: '下雨天不穿雨衣、只穿短袖短裤。', answer: false, explain: '雨天应防雨，短袖短裤会淋湿着凉。' },
  { q: '雨天选择防水鞋。', answer: true, explain: '防水鞋避免脚被淋湿，更舒服。' },
  { q: '中雨天穿布鞋容易湿脚。', answer: true, explain: '布鞋不防水，中雨容易湿透。' },
  { q: '雨天穿防滑鞋更安全。', answer: true, explain: '湿滑路面防滑鞋能减少摔倒。' },
  { q: '大雨天穿网面跑鞋容易进水。', answer: true, explain: '网面透气但不防水，大雨会进水。' },
  { q: '下雨天打伞同时穿雨衣更保险。', answer: true, explain: '双重防护在大雨中更稳妥。' },
  { q: '阵雨天气随身带折叠伞。', answer: true, explain: '阵雨说下就下，折叠伞方便携带。' },
  { q: '下雪天穿防滑雪地靴。', answer: true, explain: '雪天路滑，防滑雪地靴是正确选择。' },
  { q: '雪天穿高跟鞋出门很安全。', answer: false, explain: '雪地高跟鞋极易打滑，并不安全。' },
  { q: '积雪天加厚防风外层。', answer: true, explain: '雪天防风外层保暖又挡雪。' },
  { q: '雪天不戴帽子，耳朵容易冻伤。', answer: true, explain: '耳朵暴露易冻，雪天应护耳。' },
  { q: '下雪天穿单鞋出门。', answer: false, explain: '单鞋不保暖不防滑，雪天不合适。' },
  { q: '雪后结冰路面穿防滑鞋。', answer: true, explain: '结冰路面防滑是安全关键。' },
  { q: '大风天穿防风外套。', answer: true, explain: '防风外套减少热量流失，应对大风合适。' },
  { q: '风速 30km/h 穿风衣合适。', answer: true, explain: '大风天风衣能挡风，是合理选择。' },
  { q: '大风天撑伞容易被吹翻，选雨衣更好。', answer: true, explain: '强风下伞易翻，雨衣更稳妥。' },
  { q: '大风天戴帽子既保暖又防吹乱。', answer: true, explain: '帽子在大风天有实用价值。' },
  { q: '强风天穿宽大裙装不方便。', answer: true, explain: '宽大裙装在大风里易被吹起，不便。' },
  { q: '大风天不系好外套拉链容易灌风。', answer: true, explain: '拉好拉链防风更有效。' },
  { q: '晴天戴太阳镜保护眼睛。', answer: true, explain: '太阳镜防强光和紫外线，护眼。' },
  { q: '夏日正午暴晒且不涂防晒。', answer: false, explain: '正午紫外线强，不防晒易晒伤。' },
  { q: '紫外线强时戴帽子。', answer: true, explain: '帽子遮挡紫外线，保护头部面部。' },
  { q: '晴天穿浅色衣服更凉快。', answer: true, explain: '浅色反射阳光，比深色更凉快。' },
  { q: '涂防晒霜防紫外线。', answer: true, explain: '防晒霜是有效的紫外防护手段。' },
  { q: '阴天也有紫外线，仍需防护。', answer: true, explain: '云层挡不住全部紫外线，阴天也该防护。' },
  { q: '海边游玩更需要注意防晒。', answer: true, explain: '水面反射加强紫外线，海边更需防晒。' },
  { q: '大雾天穿鲜艳或带反光条的衣服。', answer: true, explain: '提高可见度，雾天出行更安全。' },
  { q: '雾天穿全黑衣服更安全。', answer: false, explain: '全黑在雾中更难被看见，不安全。' },
  { q: '雾天出行要特别注意交通安全。', answer: true, explain: '低能见度下交通安全尤为重要。' },
  { q: '雾天给衣服或书包加反光条。', answer: true, explain: '反光条提升夜间/雾天可见度。' },
  { q: '雷雨天尽量减少外出。', answer: true, explain: '雷雨留在室内最安全。' },
  { q: '雷雨时在空旷高地打伞。', answer: false, explain: '空旷高地打金属伞极危险，应进室内。' },
  { q: '雷雨天到大树下避雨。', answer: false, explain: '大树易引雷，避雷雨树下很危险。' },
  { q: '雷雨天躲在大树下比在室内安全。', answer: false, explain: '室内才是最安全的选择。' },
  { q: '雷暴天气留在室内更安全。', answer: true, explain: '室内远离导电物体，最稳妥。' },
  { q: '梅雨季节穿吸湿透气的衣物。', answer: true, explain: '潮湿季节透气材质更舒服。' },
  { q: '潮湿天整天穿着不透气雨衣。', answer: false, explain: '雨衣不透气，长时间穿易闷汗不适。' },
  { q: '高湿度天选棉麻材质。', answer: true, explain: '棉麻吸湿透气，适合潮湿天气。' },
  { q: '回南天衣物难干，注意防潮。', answer: true, explain: '回南天潮湿，防潮防霉有必要。' },
  { q: '洋葱式叠穿方便随时调温。', answer: true, explain: '多层叠穿可随温度增减，很灵活。' },
  { q: '冬天在室内暖气足时也一直穿厚羽绒。', answer: false, explain: '室内暖和应适当减衣，避免出汗后着凉。' },
  { q: '运动出汗后及时擦干换衣防感冒。', answer: true, explain: '汗湿衣物散热快，及时更换更健康。' },
  { q: '早晚温差大时备一件外套。', answer: true, explain: '应对温差叠穿外套很实用。' },
  { q: '一件厚衣一定比多层叠穿更暖。', answer: false, explain: '多层叠穿锁住空气层，通常更保暖。' },
  { q: '保暖要先照顾手脚等末梢部位。', answer: true, explain: '末梢易失温，优先保暖很关键。' },
  { q: '冬季羊毛袜比普通棉袜更保暖。', answer: true, explain: '羊毛保暖性好，适合寒冬。' },
  { q: '夏天选亚麻材质更透气。', answer: true, explain: '亚麻透气散热，夏天友好。' },
  { q: '运动时穿速干衣排汗。', answer: true, explain: '速干衣排汗保持干爽，适合运动。' },
  { q: '雨天皮革鞋比网面鞋更耐水。', answer: true, explain: '皮革相对防水，网面易进水。' },
  { q: '冬天穿纯棉内衣，出汗湿后也会发凉。', answer: true, explain: '纯棉吸汗但不快干，湿后体感偏凉。' },
  { q: '羽绒服保暖靠蓬松锁住空气层。', answer: true, explain: '蓬松结构锁住空气，形成保温层。' },
  { q: '冬天戴围巾保护脖颈。', answer: true, explain: '脖颈保暖减少热量流失。' },
  { q: '冬天戴手套防止手冻伤。', answer: true, explain: '手套保护手部末梢。' },
  { q: '晴天戴帽子防晒。', answer: true, explain: '帽子是简单的防晒单品。' },
  { q: '雨天穿雨靴蹚水。', answer: true, explain: '雨靴防水，适合积水路段。' },
  { q: '雪天戴耳罩保护耳朵。', answer: true, explain: '耳罩防耳部冻伤。' },
  { q: '强紫外线天戴墨镜。', answer: true, explain: '墨镜护眼防眩光。' },
  { q: '春天早晚凉中午暖，适合叠穿。', answer: true, explain: '春季温差大，叠穿最灵活。' },
  { q: '初夏突然降温也要及时加衣。', answer: true, explain: '倒春寒/降温别硬扛，适时加衣。' },
  { q: '入秋风大转穿长袖。', answer: true, explain: '秋风起降温，长袖正合适。' },
  { q: '冬天室内暖气足时可适当减衣。', answer: true, explain: '室内过热减衣避免出汗后着凉。' },
  { q: '感冒时穿暖和并多休息。', answer: true, explain: '感冒保暖休息有助恢复。' },
  { q: '雾霾天出门戴口罩。', answer: true, explain: '口罩减少颗粒物吸入。' },
  { q: '沙尘天戴帽子保护头发。', answer: true, explain: '帽子可挡沙尘，保护头发。' },
  { q: '海边风大时带一件防风衣。', answer: true, explain: '海边风大，防风衣实用。' },
  { q: '爬山时山顶比山下冷，需加衣。', answer: true, explain: '海拔每升高气温下降，山顶更冷。' },
  { q: '骑车时戴防风保暖手套。', answer: true, explain: '骑行风大，保暖手套有必要。' },
  { q: '淋雨后尽快换上干衣服防感冒。', answer: true, explain: '湿衣散热快，及时更换更健康。' },
  { q: '看天气预报来决定穿搭更合理。', answer: true, explain: '结合天气预报穿衣最科学。' },
];

let qIdx = 0, score = 0, answered = false, playQuestions = [];
const NUM_PER_GAME = 10; // 每次从题库随机抽取的题数

/* 从题库中随机抽取 n 道且不重复（Fisher-Yates 洗牌后取前 n） */
function pickRandom(arr, n) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

function startGame() {
  qIdx = 0; score = 0;
  playQuestions = pickRandom(QUESTIONS, NUM_PER_GAME);
  $('#qTotal').textContent = playQuestions.length;
  $('#finalTotal').textContent = playQuestions.length;
  $('#gameStart').classList.add('hidden');
  $('#gameOver').classList.add('hidden');
  $('#gamePlay').classList.remove('hidden');
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  const item = playQuestions[qIdx];
  $('#qIndex').textContent = `${qIdx + 1} / ${playQuestions.length}`;
  $('#progressFill').style.width = `${(qIdx / playQuestions.length) * 100}%`;
  $('#liveScore').textContent = score;
  $('#gameQuestion').textContent = item.q;
  $('#gameFeedback').classList.add('hidden');
  $('#nextBtn').classList.add('hidden');
  $$('#gamePlay .game-opt').forEach((b) => { b.disabled = false; });
}

function answer(val) {
  if (answered) return;
  answered = true;
  const item = playQuestions[qIdx];
  const correct = val === item.answer;
  if (correct) score++;
  $$('#gamePlay .game-opt').forEach((b) => { b.disabled = true; });
  const fb = $('#gameFeedback');
  fb.className = 'game-feedback ' + (correct ? 'ok' : 'no');
  fb.innerHTML = (correct ? '✅ 答对啦！' : '❌ 答错了。') + '<br>' + item.explain;
  fb.classList.remove('hidden');
  $('#liveScore').textContent = score;
  $('#progressFill').style.width = `${((qIdx + 1) / playQuestions.length) * 100}%`;
  $('#nextBtn').classList.remove('hidden');
  $('#nextBtn').textContent = (qIdx + 1 === playQuestions.length) ? '查看结果 🏁' : '下一题 →';
}

function nextQuestion() {
  if (qIdx + 1 < playQuestions.length) {
    qIdx++;
    renderQuestion();
  } else {
    endGame();
  }
}

function endGame() {
  $('#gamePlay').classList.add('hidden');
  $('#gameOver').classList.remove('hidden');
  $('#finalScore').textContent = score;
  const pct = score / playQuestions.length;
  let emoji, title, comment;
  if (pct === 1) { emoji = '🏆'; title = '穿搭达人！'; comment = '全对！你对天气穿搭了然于胸，出门永远不出错。'; }
  else if (pct >= 0.7) { emoji = '😎'; title = '表现不错！'; comment = '大部分都答对了，再多留意极端天气的应对就更稳了。'; }
  else if (pct >= 0.4) { emoji = '🤔'; title = '还需努力'; comment = '基础常识还差点，看看穿搭建议板块补补课吧。'; }
  else { emoji = '🌧️'; title = '多多练习'; comment = '别急，先体验天气查询和穿搭建议，回来再战！'; }
  $('#resultEmoji').textContent = emoji;
  $('#resultTitle').textContent = title;
  $('#resultComment').textContent = comment;
}

$('#startGame').addEventListener('click', startGame);
$('#replayBtn').addEventListener('click', startGame);
$('#nextBtn').addEventListener('click', nextQuestion);
$('#gamePlay').addEventListener('click', (e) => {
  const b = e.target.closest('.game-opt');
  if (b) answer(b.dataset.val === 'true');
});
