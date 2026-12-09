(() => {
  const scopes = {name:'仓库名', description:'描述', topics:'Topics', readme:'README'};
  const sorts = {'':'最佳匹配', stars:'Stars 从高到低', 'stars-asc':'Stars 从低到高', forks:'Forks 从高到低', 'forks-asc':'Forks 从低到高', updated:'最近更新', 'updated-asc':'最早更新'};
  const ranges = {stars:'Stars', forks:'Forks', created:'创建日期', pushed:'最近推送'};
  const defaults = {keywords:'', exact:false, language:'', license:'', topics:'', sort:'', user:'', org:'', repo:'', extra:'', excludeArchived:true, excludeFork:true, scopes:[]};
  for (const key of Object.keys(ranges)) {
    defaults[key+'Min'] = '';
    defaults[key+'Max'] = '';
  }

  function normalize(value = {}) {
    const config = {};
    for (const [key, fallback] of Object.entries(defaults)) {
      const input = value?.[key];
      config[key] = typeof fallback === 'boolean' ? (typeof input === 'boolean' ? input : fallback)
        : typeof input === 'string' ? input.slice(0, 2048) : fallback;
    }
    config.scopes = Object.keys(scopes).filter(key => Array.isArray(value?.scopes) && value.scopes.includes(key));
    if (!Object.hasOwn(sorts, config.sort)) config.sort = '';
    return config;
  }

  function build(value) {
    const c = normalize(value);
    const quote = term => '"' + term.replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
    const parts = [];
    const keyword = c.keywords.trim();
    if (keyword) parts.push(c.exact ? quote(keyword) : keyword);
    if (c.scopes.length) parts.push('in:' + c.scopes.join(','));
    for (const key of ['language', 'license', 'user', 'org', 'repo']) {
      const term = c[key].trim();
      if (term) parts.push(key + ':' + (/\s|"/.test(term) ? quote(term) : term));
    }
    for (const topic of new Set(c.topics.toLowerCase().split(/[\s,，]+/).filter(Boolean))) {
      if (!/^[a-z0-9][a-z0-9-]{0,49}$/.test(topic)) throw Error('Topic 须由字母、数字或连字符组成。');
      parts.push('topic:' + topic);
    }
    for (const [key, label] of Object.entries(ranges)) {
      const min = c[key+'Min'], max = c[key+'Max'];
      const numeric = key === 'stars' || key === 'forks';
      const valid = term => numeric ? /^\d+$/.test(term) : /^\d{4}-\d{2}-\d{2}$/.test(term) &&
        Number.isFinite(Date.parse(term)) && new Date(term).toISOString().slice(0,10) === term;
      if ([min, max].some(term => term && !valid(term))) throw Error(label + '格式无效。');
      if (min && max && (numeric ? BigInt(min) > BigInt(max) : min > max)) throw Error(label + '的下限不能大于上限。');
      if (min || max) parts.push(key + ':' + (min && max ? min + '..' + max : min ? '>=' + min : '<=' + max));
    }
    if (c.extra.trim()) parts.push(c.extra.trim());
    if (c.excludeArchived) parts.push('archived:false');
    parts.push(c.excludeFork ? 'fork:false' : 'fork:true');
    const url = new URL('https://github.com/search');
    const query = parts.join(' ');
    url.search = new URLSearchParams({q:query,type:'repositories'});
    if (c.sort) {
      const [field, order = 'desc'] = c.sort.split('-');
      url.searchParams.set('s', field);
      url.searchParams.set('o', order);
    }
    return {query, url:url.href};
  }

  function parseBackup(input) {
    if (!input || input.version !== 1 || !input.config || typeof input.config !== 'object' ||
        Array.isArray(input.config) || !['history','favorites','templates'].every(key => Array.isArray(input[key]))) {
      throw Error('请选择本工具导出的第 1 版 JSON 文件。');
    }
    const entries = (key, limit) => input[key].filter(entry => entry && typeof entry.name === 'string' &&
      entry.config && typeof entry.config === 'object' && !Array.isArray(entry.config))
      .slice(0, limit).map(entry => ({name:entry.name.slice(0,300), config:normalize(entry.config)}));
    return {version:1, config:normalize(input.config), theme:['system','light','dark'].includes(input.theme) ? input.theme : 'system',
      history:entries('history',30), favorites:entries('favorites',100), templates:entries('templates',100)};
  }

  const api = {scopes, sorts, ranges, normalize, build, parseBackup};
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.SearchPro = api;
})();
