// Comments that everyone sees, translated to Finnish. Only signed-in users can write.
// Uses the account system the app already has (Settings > account).
(() => {
  const original = commentNodes;
  const NAME = /^[a-z0-9_]{3,20}$/;
  // the username chosen at sign up is saved on the first login
  async function myName(sb, user) {
    const read = async () => (await sb.from('profiles').select('username').eq('user_id', user.id).maybeSingle()).data?.username;
    let name = await read();
    const chosen = user.user_metadata?.username;
    if (!name && chosen) { await sb.from('profiles').insert({username: chosen}); name = await read(); }
    return name;
  }
  // used by the sign up form
  window.fiCheckName = async (sb, value) => {
    const username = value.trim().toLowerCase();
    if (!NAME.test(username)) throw new Error('Username: 3-20 English letters, digits or _');
    if ((await sb.from('profiles').select('username').eq('username', username).maybeSingle()).data) throw new Error('That username is taken.');
    return username;
  };
  // used by Settings
  window.fiNameBox = (sb, user) => {
    const input = document.createElement('input'), save = document.createElement('button'), note = document.createElement('p'), root = document.createElement('div');
    input.placeholder = 'Username'; input.maxLength = 20;
    save.type = 'button'; save.className = 'chip'; save.textContent = 'Save username';
    note.className = 'sub'; note.textContent = 'This name is shown on your comments. You can change it at any time.';
    let current;
    myName(sb, user).then(n => { current = n; input.value = n || ''; });
    save.onclick = async () => {
      const username = input.value.trim().toLowerCase();
      if (!NAME.test(username)) { note.textContent = 'Username: 3-20 English letters, digits or _'; return; }
      const table = sb.from('profiles');
      const {data, error} = await (current ? table.update({username}).eq('user_id', user.id) : table.insert({username})).select('username');
      if (error || !data?.length) { note.textContent = error?.code === '23505' ? 'That username is taken.' : 'Could not save. Did you run supabase-2.sql?'; return; }
      current = input.value = username; note.textContent = 'Saved. You can change it again at any time.';
    };
    root.append(input, save, note);
    return root;
  };
  const node = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  const account = () => window.fiAccount?.() || {};
  const ok = ({data, error}) => { if (error) throw new Error(error.code === '23505' ? 'That username is taken.' : error.message); return data; };
  async function toFinnish(text) {
    const r = await fetch('https://api.mymemory.translated.net/get?langpair=autodetect|fi&q=' + encodeURIComponent(text));
    const d = await r.json();
    if (Number(d.responseStatus) === 200) return d.responseData.translatedText;
    if (/DISTINCT LANGUAGES/i.test(d.responseDetails)) return text; // already Finnish
    throw new Error('Translation failed, try again later.');
  }

  function box(item) {
    const video = window.ytId?.(item.file) || item.file;
    const form = node('div', {className: 'ucform'}), list = node('div'), msg = node('p', {className: 'ucmsg'});
    const root = node('div', {className: 'uc'}, form, msg, list);
    // keys typed here must not reach the player's keyboard shortcuts
    root.onkeydown = root.onkeyup = e => e.stopPropagation();
    const run = async (button, job) => {
      button.disabled = true; msg.textContent = '';
      try { await job(); } catch (e) { msg.textContent = e.message; }
      button.disabled = false;
    };
    async function load() {
      const {sb, user} = account();
      const rows = ok(await sb.from('comments').select('*').eq('video', video).order('created_at', {ascending: false}).limit(100));
      list.replaceChildren(...rows.map(c => {
        const row = node('div', {className: 'cmt'},
          node('div', {className: 'cu'}, node('span', {className: 'cav', textContent: c.username[0].toUpperCase()}), node('b', {textContent: c.username})),
          node('p', {className: 'fi', dir: 'auto', textContent: c.fi}),
          node('p', {className: 'he', dir: 'auto', textContent: c.original}));
        if (user?.id === c.user_id) row.append(node('button', {className: 'uclink', textContent: 'Delete', onclick: e => run(e.target, async () => {
          ok(await sb.from('comments').delete().eq('id', c.id)); await load(); })}));
        return row;
      }));
    }
    async function draw() {
      const {sb, user} = account();
      if (!user) {
        form.replaceChildren(node('button', {textContent: 'Log in to write a comment', onclick: () => { document.getElementById('sheet').hidden = true; show('settings'); }}));
        return;
      }
      const mine = await myName(sb, user), profile = mine && {username: mine};
      if (!profile) {
        const name = node('input', {placeholder: 'Choose a username (shown to everyone)', maxLength: 20});
        form.replaceChildren(name, node('button', {textContent: 'Save username', onclick: e => run(e.target, async () => {
          const username = name.value.trim().toLowerCase();
          if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error('3-20 English letters, digits or _');
          ok(await sb.from('profiles').insert({username})); await draw(); })}));
        return;
      }
      const text = node('textarea', {placeholder: 'Write a comment in any language', maxLength: 200, dir: 'auto', rows: 2});
      form.replaceChildren(text, node('button', {textContent: 'Post as ' + profile.username, onclick: e => run(e.target, async () => {
        const value = text.value.trim();
        if (!value) return;
        ok(await sb.from('comments').insert({video, original: value, fi: await toFinnish(value)}));
        text.value = ''; await load(); })}));
    }
    // the account library loads separately, so wait for it for a few seconds
    (async () => {
      for (let i = 0; i < 25 && !account().sb; i++) await new Promise(r => setTimeout(r, 200));
      if (!account().sb) throw new Error('Comments need a network connection.');
      await new Promise(r => setTimeout(r, 200)); // lets a saved login be restored
      await draw(); await load();
    })().catch(e => msg.textContent = e.message);
    return root;
  }
  commentNodes = (item, video, back) => [box(item), ...original(item, video, back)];

  document.head.append(node('style', {textContent: '.ucform{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.ucform input,.ucform textarea{flex:1 1 100%;padding:10px;font:inherit;border-radius:10px;border:1px solid #8886;background:transparent;color:inherit}.ucform button{padding:8px 16px;border:0;border-radius:99px;background:var(--blue);color:#fff;font:inherit;cursor:pointer}.uc .uclink{background:none;border:0;color:inherit;opacity:.7;text-decoration:underline;cursor:pointer}.uc .fi{font-size:1.15rem}.uc .he{opacity:.8}.ucmsg{color:#f2a541}'}));
})();
