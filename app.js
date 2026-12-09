const {scopes, sorts, ranges, normalize, build, parseBackup} = SearchPro;
const $ = id => document.getElementById(id);
const form = $('filters');
const storageKey = 'github-search-pro-v1';
let state = {version:1, config:normalize(), theme:'system', history:[], favorites:[], templates:[]};
let current;
let storageFailed = false;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) state = parseBackup(JSON.parse(saved));
} catch {
  storageFailed = true;
}

function message(text) {
  $('status').textContent = text + (storageFailed ? ' 浏览器存储读取或写入失败，可使用 JSON 备份。' : '');
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
}

function button(title, action, label) {
  const item = document.createElement('button');
  item.type = 'button';
  item.textContent = title;
  if (label) item.setAttribute('aria-label', label);
  item.addEventListener('click', action);
  return item;
}

function options(id, values) {
  for (const [value, label] of values) $(id).append(new Option(label, value));
}

options('sort', Object.entries(sorts));
for (const [id, values] of Object.entries({
  languages:['JavaScript','TypeScript','Python','Rust','Go','Java','C++','C#','Shell','Kotlin','HTML','Jupyter Notebook'],
  licenses:['mit','apache-2.0','gpl-3.0','bsd-3-clause','mpl-2.0','unlicense','agpl-3.0','lgpl-3.0']
})) options(id, values.map(value => [value,value]));

for (const [value,label] of Object.entries(scopes)) {
  const item = document.createElement('label');
  item.className = 'check';
  const input = document.createElement('input');
  Object.assign(input,{type:'checkbox',name:'scopes',value});
  item.append(input,label);
  $('scopes').append(item);
}

for (const [key,label] of Object.entries(ranges)) {
  const field = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = label;
  field.append(legend);
  const grid = document.createElement('div');
  grid.className = 'grid';
  field.append(grid);
  for (const [suffix,title] of [['Min','从'],['Max','至']]) {
    const item = document.createElement('label'), input = document.createElement('input');
    input.name = key + suffix;
    input.setAttribute('aria-label', label + ' ' + title);
    if (key === 'stars' || key === 'forks') {
      input.inputMode = 'numeric';
      input.placeholder = '不限';
    } else input.type = 'date';
    item.append(title,input);
    grid.append(item);
  }
  $('ranges').append(field);
}

function render() {
  current = null;
  try {
    current = build(state.config);
    $('preview').textContent = current.query;
    message('');
  } catch (error) {
    $('preview').textContent = '请检查搜索条件';
    message(error.message);
  }
  const link = $('search');
  if (current) link.href = current.url;
  else link.removeAttribute('href');
  link.setAttribute('aria-disabled', String(!current));
  $('copy').disabled = $('favorite').disabled = !current;
}

function apply(config) {
  state.config = normalize(config);
  for (const input of form.elements) {
    if (!input.name) continue;
    if (input.name === 'scopes') input.checked = state.config.scopes.includes(input.value);
    else if (input.type === 'checkbox') input.checked = state.config[input.name];
    else input.value = state.config[input.name];
  }
  save();
  render();
}

function sync() {
  const values = new FormData(form);
  const config = Object.fromEntries(values);
  config.scopes = values.getAll('scopes');
  for (const input of form.querySelectorAll('input[type=checkbox]:not([name=scopes])')) config[input.name] = input.checked;
  state.config = normalize(config);
  save();
  render();
}

function theme() {
  document.documentElement.dataset.theme = $('theme').value = state.theme;
}

function list(key, target) {
  const items = $(target);
  items.replaceChildren();
  if (!state[key].length) {
    const empty = document.createElement('li');
    empty.textContent = '暂无记录';
    items.append(empty);
  }
  for (const entry of state[key]) {
    const item = document.createElement('li');
    item.append(button(entry.name, () => apply(entry.config)), button('删除', () => {
      state[key] = state[key].filter(value => value !== entry);
      save();
      lists();
      message('已删除。');
    }, '删除 ' + entry.name));
    items.append(item);
  }
}

function lists() {
  list('templates','saved');
  list('favorites','favorites');
  list('history','history');
}

function remember(key, name, limit, identity) {
  state[key] = [{name,config:normalize(state.config)}, ...state[key].filter(entry => {
    if (identity === 'name') return entry.name !== name;
    try { return build(entry.config).url !== current.url; } catch { return true; }
  })].slice(0,limit);
  save();
  lists();
}

form.addEventListener('input', sync);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (current) $('search').click();
});
$('theme').addEventListener('change', () => {
  state.theme = $('theme').value;
  theme();
  save();
  message('');
});
$('reset').addEventListener('click', () => apply());
for (const event of ['click','auxclick']) $('search').addEventListener(event, action => {
  if (!current) action.preventDefault();
  else if (event === 'click' || action.button === 1) remember('history',current.query,30,'url');
});
$('favorite').addEventListener('click', () => {
  if (!current) return;
  remember('favorites',current.query,100,'url');
  message('已收藏。');
});
$('copy').addEventListener('click', async () => {
  const query = current?.query;
  if (!query) return;
  try {
    await navigator.clipboard.writeText(query);
    message('已复制查询。');
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('preview'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    message('已选中查询，请按 Ctrl+C 或 ⌘+C 复制。');
  }
});
for (const [title,config] of Object.entries({
  '热门开源工具':{starsMin:'1000',sort:'stars',topics:'cli'},
  '活跃的 Python 项目':{language:'Python',pushedMin:new Date(Date.now()-90*86400000).toISOString().slice(0,10),sort:'updated'},
  'MIT 前端项目':{language:'TypeScript',license:'mit',topics:'frontend',sort:'stars'}
})) $('templates').append(button(title, () => apply(config)));
for (const topic of ['ai','cli','developer-tools','web-development','machine-learning','self-hosted']) {
  $('topics').append(button('+' + topic, () => {
    const topics = new Set(state.config.topics.split(/[\s,，]+/).filter(Boolean));
    topics.add(topic);
    apply({...state.config,topics:[...topics].join(', ')});
  }, '添加 Topic ' + topic));
}
$('template-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('template-name'), name = input.value.trim();
  if (!name) return message('请输入模板名称。');
  if (!current) return message('请先修正搜索条件。');
  remember('templates',name,100,'name');
  input.value = '';
  message('已保存模板。');
});
$('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'github-search-pro.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  message('已生成 JSON 备份。');
});
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const input = $('file'), file = input.files[0];
  if (!file) return;
  try {
    if (file.size > 5*1024*1024) throw Error('JSON 文件大小须小于 5 MB。');
    const next = parseBackup(JSON.parse((await file.text()).replace(/^\uFEFF/, '')));
    if (!window.confirm('导入将替换当前配置、历史、收藏和模板。继续导入？')) return;
    state = next;
    theme();
    apply(state.config);
    lists();
    message('已导入 JSON 备份。');
  } catch (error) {
    message('导入失败。' + error.message);
  } finally {
    input.value = '';
  }
});

theme();
for (const [key,value] of Object.entries(state.config)) {
  if (key === 'scopes') continue;
  const input = form.elements.namedItem(key);
  if (input.type === 'checkbox') input.checked = value;
  else input.value = value;
}
for (const input of form.querySelectorAll('[name=scopes]')) input.checked = state.config.scopes.includes(input.value);
render();
lists();
