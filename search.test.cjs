const {test} = require('node:test');
const assert = require('node:assert/strict');
const {build, parseBackup} = require('./search.js');

test('combines repository qualifiers and encodes GitHub sorting', () => {
  const {query,url} = build({keywords:'static site',exact:true, language:'C++', scopes:['name','readme'],
    license:'mit', topics:'CLI，cli docs', user:'octocat', org:'github', repo:'octocat/hello-world',
    starsMin:'10',starsMax:'25',forksMax:'4',createdMin:'2024-02-29',pushedMax:'2025-04-01',
    extra:'is:public',sort:'forks-asc'});
  assert.equal(query,'"static site" in:name,readme language:C++ license:mit user:octocat org:github repo:octocat/hello-world topic:cli topic:docs stars:10..25 forks:<=4 created:>=2024-02-29 pushed:<=2025-04-01 is:public archived:false fork:false');
  const link = new URL(url);
  assert.equal(link.origin,'https://github.com');
  assert.deepEqual(Object.fromEntries(link.searchParams),{q:query,type:'repositories',s:'forks',o:'asc'});
});
test('includes forks and archive results when exclusions are disabled', () => {
  assert.equal(build({excludeArchived:false,excludeFork:false}).query,'fork:true');
});
test('rejects reversed bounds, impossible dates and invalid topics', () => {
  assert.throws(() => build({starsMin:'9',starsMax:'2'}));
  assert.throws(() => build({pushedMax:'2025-02-29'}));
  assert.throws(() => build({topics:'bad:topic'}));
});
test('round trips backup and sanitizes malformed fields', () => {
  const backup = {version:1,theme:'dark',config:{keywords:'Rust',sort:'updated'},history:[],
    favorites:[{name:'Rust',config:{keywords:'Rust'}}],templates:[null]};
  const clean = parseBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(clean.theme,'dark');
  assert.equal(clean.config.sort,'updated');
  assert.equal(clean.favorites[0].config.keywords,'Rust');
  assert.deepEqual(clean.templates,[]);
  assert.throws(() => parseBackup({...backup,version:2}));
});
