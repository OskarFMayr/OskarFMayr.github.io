/* =========================================================================
   Terminal-style personal site — script.js

   What this is : a single-page bash-shell-feel portfolio. Vanilla JS, no build.
   How to deploy: commit index.html + style.css + script.js to your
                  <username>.github.io repo on the `main` branch. GitHub Pages
                  serves it at https://<username>.github.io/.
   How to test  : open index.html directly in a browser, or
                  `python3 -m http.server` in this directory and visit :8000.
   What to edit : the CONFIG object directly below — the only place you need
                  to touch for personal content (bio, projects, contact).
   CV           : the `cv` command links to CONFIG.cvUrl (default: ./cv/).

   Architecture (deliberately tiny):
     - A scrollback <div> + a prompt line + an <input>.
     - `commands` is a name -> { desc, usage?, run } map. Add an entry to add
       a command. Nothing else needs to change.
     - A small in-memory filesystem (FS) is built from CONFIG, so `ls`, `cat`,
       `cd`, `tree` and Tab completion all read from one place.
     - All output goes through `print` / `printParts`, which use textContent —
       never innerHTML — so visitor input cannot inject HTML.
   ========================================================================= */

(function () {
    'use strict';

    // === EDIT ME ===========================================================
    // All personal content lives in this one block. Replace each [[ TODO ]]
    // placeholder with your real info. Add or remove projects freely — the
    // filesystem, `projects`, `cat` and Tab completion all read from here.
    const CONFIG = {
        // Shell prompt parts: rendered as `${user}@${host}:${cwd}$ `
        user: 'visitor',
        host: 'oskarmayr',

        // Short bio — used by `whoami`.
        bio: 'Oskar F. Mayr — studying Luftfahrt/Aviation (BSc), 1st semester, at FH Joanneum in Graz, Austria. '
           + 'Trained mechatronics engineer and qualified EMT (Rettungssanitäter), '
           + 'who also writes code in Rust, C, C++, Java and Python.',

        // Longer text — used by `about` and `cat about.txt`.
        about: [
            'Hi, I\'m Oskar. I\'m currently studying Luftfahrt/Aviation (BSc) at',
            'FH Joanneum in Graz, Austria — 1st semester, in progress.',
            '',
            'Before that I graduated from a higher technical college (HTL) in',
            'mechatronics with the Matura, working with SolidWorks, EPLAN,',
            'TIA Portal, LabVIEW and MathCAD — plus plenty of code in Java, C,',
            'C++, Rust and Python.',
            '',
            'I also qualified as an EMT (Rettungssanitäter) with the Austrian',
            'Red Cross and spent my civilian service on the ambulance, and I did',
            'two summers of maintenance internships at a mountain cable car company.',
            '',
            'I speak German natively and English at B2 level.',
        ].join('\n'),

        // Used by `contact` and `cat contact.txt`.
        contact: [
            'email    : osk@rmayr.com',
            'github   : github.com/OskarFMayr',
            'linkedin : linkedin.com/in/oskar-mayr-754348288',
            '',
            'For detailed info (references, full CV details), just email me.',
        ].join('\n'),

        // Printed by `cv`, followed by a link to cvUrl.
        cvSummary: [
            'Now      : Studying Luftfahrt/Aviation (BSc), 1st semester (in progress) — FH Joanneum, Graz',
            '2026     : EMT (Rettungssanitäter), seasonal full-time — Austrian Red Cross',
            '2025–26  : EMT (Rettungssanitäter), civilian service — Austrian Red Cross',
            '2023–24  : Maintenance intern (2 summers) — cable car company',
            '2019–25  : HTL, Mechatronics with Matura',
            'Skills   : SolidWorks, EPLAN, TIA Portal, LabVIEW, MathCAD',
            'Code     : Java, C, C++, Rust, Python',
        ].join('\n'),

        // Where the `cv` command links to, relative to index.html.
        cvUrl: 'cv/',

        // Each project becomes a directory ~/projects/<name>/ holding a
        // README.md with `body`. Names should be shell-friendly (no spaces).
        projects: [
            {
                name: 'aviation-studies',
                blurb: 'Studying Luftfahrt/Aviation (BSc), 1st semester, at FH Joanneum in Graz',
                body: [
                    '# aviation-studies',
                    '',
                    'Currently studying Luftfahrt/Aviation (BSc) at FH Joanneum in',
                    'Graz, Austria — 1st semester.',
                    '',
                    'Status: in progress (not yet completed).',
                ].join('\n'),
            },
            {
                name: 'mechatronics',
                blurb: 'HTL mechatronics with Matura: CAD, electrical design, PLCs',
                body: [
                    '# mechatronics',
                    '',
                    'Higher technical college (HTL), Mechatronics with Matura, 2019–2025.',
                    '',
                    'Tools used:',
                    '  - SolidWorks  (mechanical CAD)',
                    '  - EPLAN       (electrical design)',
                    '  - TIA Portal  (Siemens PLC programming)',
                    '  - LabVIEW     (measurement & control)',
                    '  - MathCAD     (engineering calculations)',
                ].join('\n'),
            },
            {
                name: 'emt',
                blurb: 'Qualified EMT (Rettungssanitäter), civilian service with the Austrian Red Cross',
                body: [
                    '# emt',
                    '',
                    'Qualified as a Rettungssanitäter (EMT) with the Austrian',
                    'Red Cross in 08/2025.',
                    '',
                    'Served my civilian service (Zivildienst) as an EMT with the',
                    'Austrian Red Cross from 08/2025 to 04/2026.',
                ].join('\n'),
            },
            {
                name: 'maintenance-internships',
                blurb: 'Two summers of maintenance work at a cable car company',
                body: [
                    '# maintenance-internships',
                    '',
                    'Maintenance intern at a mountain cable car company in Austria,',
                    'summers 07/2023–08/2023 and 07/2024–08/2024.',
                    '',
                    'Hands-on maintenance work on cable car installations.',
                ].join('\n'),
            },
        ],

        // ASCII logo for the fastfetch banner (left column); omit to use the fallback.
        logo: [" ▐█▖", " ▐██▙▖▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁", "━━▜█ OE-OFM o o o o ▐▇▆▄▂", "   ▔▔▔▔▔▔▂▃▅▇█▀▔▄▄▄▔▔▔▔▔"],

        // Rows for the fastfetch-style banner: [label, value].
        // Uptime and Theme are added dynamically by the banner.
        fetch: [
            ['OS',         'GitHub Pages (static)'],
            ['Host',       'oskarmayr.com'],
            ['Shell',      'vanilla-js'],
            ['Study',      'Luftfahrt/Aviation BSc · sem 1'],
            ['Background', 'Mechatronics (HTL, Matura)'],
            ['Cert',       'EMT (Rettungssanitäter)'],
            ['Langs',      'Rust, C, C++, Java, Python'],
            ['CAD/EDA',    'SolidWorks, EPLAN, MathCAD'],
            ['Automation', 'TIA Portal, LabVIEW'],
            ['Locale',     'de_AT / en (B2)'],
            ['Location',   'Austria'],
        ],

        // Wohnort for the Offenlegung (§ 25 MedienG): a municipality, NOT a
        // street address. If it changes, update it here AND in
        // legal/index.html (the static page duplicates it by hand).
        wohnort: 'Graz',
        email: 'osk@rmayr.com',
        name: 'Oskar F. Mayr',
    };
    // === /EDIT ME ==========================================================

    // ----- themes -----------------------------------------------------------
    // One registry for `theme list`, `theme <id>`, Tab completion and the
    // fastfetch "Theme" row. The actual colours live in style.css as
    // html[data-theme="<id>"] blocks; `swatch` repeats a few of them
    // (bg, accent, dir, error, fg, muted) so `theme list` can preview themes
    // that aren't active. Adding a theme = a CSS block + an entry here + its
    // id in the dark/light id list of the inline <head> script in index.html.
    // Palettes are original tweaks; "-inspired" credits the mood only.
    const THEMES = [
        { id: 'dark', label: 'Dark', light: false,
          desc: 'the default: GitHub-ish night, green prompt',
          swatch: ['#0d1117', '#4ade80', '#58a6ff', '#ff7b72', '#d6dadd', '#8b949e'] },
        { id: 'light', label: 'Light', light: true,
          desc: 'warm paper, dark ink',
          swatch: ['#f6f5ee', '#1a7f37', '#0969da', '#cf222e', '#1f2328', '#59636e'] },
        { id: 'molten', label: 'Molten', light: false,
          desc: 'warm high-contrast, Monokai-inspired',
          swatch: ['#26241f', '#aee03c', '#6fd4ea', '#ff4f88', '#f4f1e6', '#a39e88'] },
        { id: 'onyx', label: 'Onyx', light: false,
          desc: 'cool, balanced slate, Atom One Dark-inspired',
          swatch: ['#272b33', '#9ec77f', '#6bb5f2', '#ec7a83', '#b6bdc9', '#8d94a1'] },
        { id: 'porcelain', label: 'Porcelain', light: true,
          desc: 'clean soft-gray light, Atom One Light-inspired',
          swatch: ['#f9f9f7', '#2f7d2e', '#2f62d1', '#c23a2a', '#393b44', '#64666f'] },
        { id: 'nocturne', label: 'Nocturne', light: false,
          desc: 'purple-tinted vampire night, Dracula-inspired',
          swatch: ['#292a37', '#5ef085', '#c59ff8', '#ff6b6b', '#f3f2ec', '#959fcc'] },
        { id: 'harvest', label: 'Harvest', light: false,
          desc: 'earthy retro browns, Gruvbox-inspired',
          swatch: ['#2a2723', '#bdbf35', '#8bb0a0', '#fa6248', '#e8d8b2', '#a69784'] },
        { id: 'lagoon', label: 'Lagoon', light: false,
          desc: 'low-glare deep teal, Solarized-dark-inspired',
          swatch: ['#032b35', '#97ab12', '#4fa2e3', '#f2625a', '#a3b2b3', '#8a9c9f'] },
        { id: 'fjord', label: 'Fjord', light: false,
          desc: 'frosty arctic blues, Nord-inspired',
          swatch: ['#2d333f', '#a8c493', '#8cc3d4', '#e0848c', '#d6dce7', '#9ba5b9'] },
        { id: 'skyline', label: 'Skyline', light: false,
          desc: 'city-lights indigo, Tokyo Night-inspired',
          swatch: ['#1b1c28', '#a2d070', '#82a8f6', '#f77d93', '#c3ccf2', '#8890b8'] },
        { id: 'cockpit', label: 'Cockpit', light: false,
          desc: 'amber avionics on a night-flight panel (original)',
          swatch: ['#14100a', '#ffc95e', '#74d4c8', '#ff6e52', '#efb460', '#ad8a5a'] },
    ];
    const DEFAULT_THEME = 'dark';
    const findTheme = (id) => THEMES.find(t => t.id === id);

    function currentTheme() {
        return findTheme(document.documentElement.getAttribute('data-theme')) || findTheme(DEFAULT_THEME);
    }

    // On <html>, so the inline script in <head> can apply it before first
    // paint. data-theme-kind lets CSS target "any light theme" generically.
    function applyTheme(t) {
        const root = document.documentElement;
        root.setAttribute('data-theme', t.id);
        root.setAttribute('data-theme-kind', t.light ? 'light' : 'dark');
    }

    // How the current theme was chosen:
    //   'auto'   — no saved choice: a random theme of the system's kind,
    //              re-picked on every load (by the <head> script) and when
    //              the system switches between dark and light;
    //   'saved'  — the visitor ran `theme <id>`; persisted in localStorage;
    //   'random' — a one-off `theme random`, not persisted.
    let themeMode = 'auto';

    // 'light' or 'dark', per prefers-color-scheme (dark if unknown).
    const SCHEME_QUERY = '(prefers-color-scheme: light)';
    function systemKind() {
        try { return window.matchMedia(SCHEME_QUERY).matches ? 'light' : 'dark'; } catch (_) { return 'dark'; }
    }

    // A random theme from `pool`, avoiding `avoid` when there's a choice.
    function pickTheme(pool, avoid) {
        const others = pool.filter(t => t !== avoid);
        const from = others.length ? others : pool;
        return from[Math.floor(Math.random() * from.length)];
    }
    const themesOfKind = (kind) => THEMES.filter(t => t.light === (kind === 'light'));

    function savedTheme() {
        try { return findTheme(localStorage.getItem('term-theme')) || null; } catch (_) { return null; }
    }

    // ----- DOM refs --------------------------------------------------------
    const scrollback = document.getElementById('scrollback');
    const promptLine = document.getElementById('prompt-line');
    const promptPre  = document.getElementById('prompt-prefix');
    const input      = document.getElementById('input');
    const cursor     = document.getElementById('cursor');
    const reconnect  = document.getElementById('reconnect');

    // ----- filesystem ------------------------------------------------------
    // Nodes: { type: 'dir', children } | { type: 'file', content }
    //      | { type: 'link', target }  (points outside the fake FS, e.g. cv/)
    const dir  = (children) => ({ type: 'dir', children });
    const file = (content)  => ({ type: 'file', content });
    const has  = (obj, k)   => Object.prototype.hasOwnProperty.call(obj, k);

    function buildFs() {
        const projects = {};
        for (const p of CONFIG.projects) {
            projects[p.name] = dir({ 'README.md': file(p.body) });
        }
        return dir({
            'about.txt':   file(CONFIG.about),
            'contact.txt': file(CONFIG.contact),
            'cv':          { type: 'link', target: CONFIG.cvUrl },
            'projects':    dir(projects),
            // Hidden easter egg — only visible with `ls -a`.
            '.bashrc': file([
                '# ~/.bashrc — you found the hidden file. nice.',
                "export PS1='\\u@\\h:\\w\\$ '",
                "alias ll='ls -la'",
                "alias please='sudo'",
                '# curiosity is a feature, not a bug.',
            ].join('\n')),
        });
    }
    const FS = buildFs();
    const HOME_ABS = '/home/' + CONFIG.user;

    // Current directory as a list of names below ~ ([] = home).
    let cwd = [];

    function nodeAt(parts) {
        let n = FS;
        for (const s of parts) n = n.children[s];
        return n;
    }

    // Resolve a path string to { node, parts } or { error }.
    // Supports ~, ~/x, /home/<user>/x, relative paths, `.` and `..`.
    function resolve(p) {
        if (p == null || p === '') p = '.';
        let parts;
        if (p === '~' || p.startsWith('~/')) {
            parts = []; p = p.slice(1);
        } else if (p.startsWith('/')) {
            if (p !== HOME_ABS && !p.startsWith(HOME_ABS + '/')) return { error: 'Permission denied' };
            parts = []; p = p.slice(HOME_ABS.length);
        } else {
            parts = cwd.slice();
        }
        for (const seg of p.split('/')) {
            if (!seg || seg === '.') continue;
            if (seg === '..') { parts.pop(); continue; } // `..` at ~ stays at ~
            const here = nodeAt(parts);
            if (here.type !== 'dir') return { error: 'Not a directory' };
            if (!has(here.children, seg)) return { error: 'No such file or directory' };
            parts.push(seg);
        }
        return { node: nodeAt(parts), parts };
    }

    // Sorted [name, node] pairs of a directory; dotfiles only if asked.
    function entries(node, showHidden) {
        return Object.keys(node.children)
            .filter(n => showHidden || !n.startsWith('.'))
            .sort()
            .map(n => [n, node.children[n]]);
    }

    // How a name is displayed in listings: [text, cssClass].
    function decorate(name, node) {
        if (node.type === 'dir')  return [name + '/', 'dir'];
        if (node.type === 'link') return [name + '@', 'symlink'];
        return [name, name.startsWith('.') ? 'dotfile' : ''];
    }

    // ----- prompt + shell state -------------------------------------------
    function cwdDisplay() { return '~' + (cwd.length ? '/' + cwd.join('/') : ''); }
    function promptStr()  { return `${CONFIG.user}@${CONFIG.host}:${cwdDisplay()}$ `; }
    function refreshPrompt() {
        promptPre.textContent = promptStr();
        // Window title bar (desktop only; hidden by CSS below 700px).
        const t = document.getElementById('win-title');
        if (t) t.textContent = `${CONFIG.user}@${CONFIG.host}: ${cwdDisplay()}`;
    }

    // Backdrop flyover pauses while the tab is hidden (CSS reads the class).
    document.addEventListener('visibilitychange', () => {
        document.documentElement.classList.toggle('tab-hidden', document.hidden);
    });

    const history = [];
    // -1 means "we're showing the live draft, not a history entry yet".
    let historyIdx = -1;
    // Saves the user's in-progress input when they start scrolling history.
    let liveDraft  = '';
    // True after `exit` / `logout` until the user reconnects.
    let dead = false;

    // ----- output ----------------------------------------------------------

    function scrollToBottom() {
        // Use rAF so layout has settled before measuring scrollHeight.
        requestAnimationFrame(() => {
            window.scrollTo(0, document.body.scrollHeight);
        });
    }

    function lineEl(text, cls) {
        const div = document.createElement('div');
        div.className = 'line' + (cls ? ' ' + cls : '');
        // textContent ensures any markup the visitor types is rendered as
        // text, not parsed as HTML. Do not change this to innerHTML.
        div.textContent = text;
        return div;
    }

    // Append text to the scrollback, splitting on newline so each visual line
    // is its own element (predictable spacing, easier to style).
    function print(text, cls) {
        const lines = (text == null ? '' : String(text)).split('\n');
        for (const l of lines) scrollback.appendChild(lineEl(l, cls));
        scrollToBottom();
    }

    // One line made of differently-styled pieces: [[text, cls, style?], ...].
    // Same safety rule as print(): every piece goes through textContent.
    function printParts(parts) {
        scrollback.appendChild(partsEl(parts));
        scrollToBottom();
    }

    function partsEl(parts) {
        const div = document.createElement('div');
        div.className = 'line';
        for (const [text, cls, style] of parts) {
            const span = document.createElement('span');
            if (cls) span.className = cls;
            // Optional inline colours (theme swatches only — values come
            // from THEMES, never from visitor input).
            if (style) {
                if (style.color) span.style.color = style.color;
                if (style.background) span.style.backgroundColor = style.background;
            }
            span.textContent = text;
            div.appendChild(span);
        }
        return div;
    }

    // A line with a real link in it. href/label come from CONFIG, never from
    // visitor input.
    function printLink(prefix, href, label) {
        const div = document.createElement('div');
        div.className = 'line';
        div.appendChild(document.createTextNode(prefix));
        const a = document.createElement('a');
        a.href = href;
        a.textContent = label;
        div.appendChild(a);
        scrollback.appendChild(div);
        scrollToBottom();
    }

    // Echo a command into scrollback exactly as it appears at the live prompt.
    // Built via DOM nodes (not innerHTML) since the command string is user-typed.
    function echoCommand(cmd) {
        printParts([[promptStr(), 'prompt-prefix'], [cmd, '']]);
        scrollback.lastChild.classList.add('echo');
    }

    // ----- parsing ---------------------------------------------------------

    function parse(raw) {
        const trimmed = (raw || '').trim();
        if (!trimmed) return { name: '', args: [], raw, trimmed };
        // Whitespace split — no quoting/escaping. Adequate for these commands.
        const parts = trimmed.split(/\s+/);
        return { name: parts[0], args: parts.slice(1), raw, trimmed };
    }

    // Split args into single-letter flags and positional operands.
    // `-la` and `-l -a` both give flags {l, a}.
    function splitFlags(args) {
        const flags = new Set();
        const rest = [];
        for (const a of args) {
            if (a.length > 1 && a.startsWith('-')) for (const ch of a.slice(1)) flags.add(ch);
            else rest.push(a);
        }
        return { flags, rest };
    }

    // ----- command registry ------------------------------------------------
    // Adding a command = adding one entry here. Each handler gets
    // ({ name, args, raw }) and prints output via `print`.
    // Object.create(null) so names like `constructor` or `toString` don't
    // resolve to Object.prototype members.
    const commands = Object.create(null);

    commands.help = {
        desc: 'list available commands',
        run: () => {
            const names = Object.keys(commands).sort();
            const w = Math.max.apply(null, names.map(n => n.length));
            print('Available commands:');
            for (const n of names) print('  ' + n.padEnd(w + 2) + commands[n].desc);
            print('');
            print('Tips: ↑/↓ history · Tab autocomplete · Ctrl+L clear · Ctrl+C cancel', 'muted');
        },
    };

    commands.whoami = {
        desc: 'short bio',
        run: () => print(CONFIG.bio),
    };

    commands.about = {
        desc: 'longer about-me text',
        run: () => print(CONFIG.about),
    };

    commands.contact = {
        desc: 'contact info',
        run: () => print(CONFIG.contact),
    };

    // Fixed timestamp for `ls -l`, taken at page load.
    const STAMP = (() => {
        const d = new Date();
        const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${mon} ${String(d.getDate()).padStart(2)} ${hh}:${mm}`;
    })();

    function longRow(name, node) {
        const perms = node.type === 'dir' ? 'drwxr-xr-x' : node.type === 'link' ? 'lrwxrwxrwx' : '-rw-r--r--';
        const size  = node.type === 'dir' ? 4096 : node.type === 'link' ? node.target.length : node.content.length;
        const meta  = `${perms} 1 ${CONFIG.user} ${CONFIG.user} ${String(size).padStart(5)} ${STAMP} `;
        const [text, cls] = decorate(name, node);
        const parts = [[meta, 'muted'], [node.type === 'link' ? name : text, cls]];
        if (node.type === 'link') parts.push([' -> ' + node.target, '']);
        printParts(parts);
    }

    commands.ls = {
        desc: 'list directory contents (-a hidden, -l long)',
        usage: 'ls [-la] [path]',
        run: ({ args }) => {
            const { flags, rest } = splitFlags(args);
            const target = rest[0] || '.';
            const r = resolve(target);
            if (r.error) {
                print(`ls: cannot access '${target}': ${r.error}`);
                return;
            }
            if (r.node.type !== 'dir') {
                const name = r.parts[r.parts.length - 1];
                if (flags.has('l')) longRow(name, r.node); else printParts([decorate(name, r.node)]);
                return;
            }
            let list = entries(r.node, flags.has('a'));
            if (flags.has('a')) list = [['.', dir({})], ['..', dir({})]].concat(list);
            if (flags.has('l')) {
                print('total ' + list.length * 4);
                for (const [n, node] of list) longRow(n, node);
                return;
            }
            if (!list.length) return;
            const parts = [];
            list.forEach(([n, node], i) => {
                if (i) parts.push(['  ', '']);
                parts.push(n === '.' || n === '..' ? [n + '/', 'dir'] : decorate(n, node));
            });
            printParts(parts);
        },
    };

    // From .bashrc: alias ll='ls -la'
    commands.ll = {
        desc: "alias for 'ls -la'",
        usage: 'll [path]',
        run: ({ args }) => commands.ls.run({ name: 'ls', args: ['-la'].concat(args), raw: '' }),
    };

    // "Follow" a symlink: the fake FS has one (cv -> cv/), and it points to
    // a real page outside the terminal. Print a line, then go there in the
    // same tab. The address always comes from the link node in the fake
    // filesystem (i.e. from CONFIG), never from what the visitor typed.
    function openLink(name, node) {
        printParts([[name, 'symlink'], [' -> ' + node.target, ''], ['  (symlink leaves the sandbox) — opening…', 'muted']]);
        // Short pause so the line is visible before the page changes.
        setTimeout(() => window.location.assign(node.target), 400);
    }

    commands.cd = {
        desc: 'change directory',
        usage: 'cd [dir]',
        run: ({ args }) => {
            const target = args[0] || '~';
            const r = resolve(target);
            if (r.error) { print(`cd: ${target}: ${r.error}`); return; }
            // `cd cv` follows the symlink out to the real CV page.
            if (r.node.type === 'link') { openLink(r.parts[r.parts.length - 1], r.node); return; }
            if (r.node.type !== 'dir') { print(`cd: ${target}: Not a directory`); return; }
            cwd = r.parts;
            refreshPrompt();
        },
    };

    commands.pwd = {
        desc: 'print working directory',
        run: () => print(HOME_ABS + (cwd.length ? '/' + cwd.join('/') : '')),
    };

    commands.tree = {
        desc: 'show the directory tree',
        usage: 'tree [-a] [path]',
        run: ({ args }) => {
            const { flags, rest } = splitFlags(args);
            const target = rest[0] || '.';
            const r = resolve(target);
            if (r.error || r.node.type !== 'dir') {
                print(`${target} [error opening dir]`);
                return;
            }
            let dirs = 0, files = 0;
            printParts([[target === '.' ? '.' : target, 'dir']]);
            (function walk(node, indent) {
                const list = entries(node, flags.has('a'));
                list.forEach(([n, child], i) => {
                    const last = i === list.length - 1;
                    printParts([[indent + (last ? '└── ' : '├── '), 'muted'], decorate(n, child)]);
                    if (child.type === 'dir') { dirs++; walk(child, indent + (last ? '    ' : '│   ')); }
                    else files++;
                });
            })(r.node, '');
            print('');
            print(`${dirs} director${dirs === 1 ? 'y' : 'ies'}, ${files} file${files === 1 ? '' : 's'}`);
        },
    };

    commands.projects = {
        desc: 'list projects with one-line blurbs',
        run: () => {
            if (!CONFIG.projects.length) { print('(no projects yet)'); return; }
            const w = Math.max.apply(null, CONFIG.projects.map(p => p.name.length));
            for (const p of CONFIG.projects) {
                printParts([['  ' + p.name.padEnd(w + 2), 'dir'], [p.blurb, '']]);
            }
            print('');
            print('Tip: `cat <name>` for details, or `cd projects` and look around.', 'muted');
        },
    };

    commands.cat = {
        desc: 'print contents of a file',
        usage: 'cat <file>...',
        run: ({ args }) => {
            if (!args.length) { print('cat: missing operand'); return; }
            for (const name of args) {
                const r = resolve(name);
                if (r.error) {
                    // Shortcut kept from v1: `cat project-one` from anywhere.
                    const proj = CONFIG.projects.find(p => p.name === name);
                    if (proj) { print(proj.body); continue; }
                    print(`cat: ${name}: ${r.error}`);
                    continue;
                }
                if (r.node.type === 'dir') {
                    // A project dir? Be helpful and show its README.
                    if (has(r.node.children, 'README.md') && r.node.children['README.md'].type === 'file') {
                        print(r.node.children['README.md'].content);
                    } else {
                        print(`cat: ${name}: Is a directory`);
                    }
                    continue;
                }
                if (r.node.type === 'link') { commands.cv.run({ name: 'cv', args: [], raw: '' }); continue; }
                print(r.node.content);
            }
        },
    };

    commands.clear = {
        desc: 'clear the screen',
        run: () => {
            while (scrollback.firstChild) scrollback.removeChild(scrollback.firstChild);
        },
    };

    // A theme's preview chip: its swatch colours as blocks on its own bg.
    function themeSwatch(t) {
        const [bg, ...fgs] = t.swatch;
        return fgs.map((c, i) => [(i ? '' : ' ') + '██' + (i === fgs.length - 1 ? ' ' : ''), '', { color: c, background: bg }]);
    }

    function listThemes() {
        const cur = currentTheme().id;
        const w = Math.max.apply(null, THEMES.map(t => t.id.length));
        for (const t of THEMES) {
            const mark = t.id === cur ? '* ' : '  ';
            printParts([[mark + t.id.padEnd(w + 2), t.id === cur ? 'accent' : 'dir']]
                .concat(themeSwatch(t), [['  ' + t.label + ' — ' + t.desc, '']]));
        }
        print('');
        print('usage: theme <name> · theme random · theme auto (shuffle on each visit) · Tab completes names', 'muted');
        if (themeMode === 'auto') print(`mode: auto — a random ${systemKind()} theme per visit`, 'muted');
    }

    function setTheme(t) {
        applyTheme(t);
        themeMode = 'saved';
        // Persist so a refresh keeps the visitor's choice. localStorage may
        // be unavailable in some embeds — swallow that quietly.
        try { localStorage.setItem('term-theme', t.id); } catch (_) {}
        print(`theme: ${t.id} (${t.label})`);
    }

    // Forget the saved choice and shuffle within the system's kind.
    function autoTheme() {
        try { localStorage.removeItem('term-theme'); } catch (_) {}
        themeMode = 'auto';
        const kind = systemKind();
        const t = pickTheme(themesOfKind(kind), currentTheme());
        applyTheme(t);
        print(`theme: auto — ${t.id} (${t.label}); a new random ${kind} theme on every visit`);
    }

    commands.theme = {
        desc: 'list or switch color themes: theme list | theme <name> | theme auto',
        usage: 'theme [list | random | auto | <name>]',
        help: [
            'theme <name>     switch to a theme and remember it on this device',
            'theme random     one-off random theme of any kind (not remembered)',
            'theme auto       forget the saved theme: every visit gets a random',
            '                 theme matching your system dark/light setting',
            '                 (alias: theme shuffle) — this is the default',
        ],
        run: ({ args }) => {
            const a = (args[0] || 'list').toLowerCase();
            if (a === 'list' || a === 'ls') { listThemes(); return; }
            if (a === 'auto' || a === 'shuffle') { autoTheme(); return; }
            if (a === 'random') {
                // Deliberately not persisted: the next visit falls back to
                // the saved choice, or to auto.
                const t = pickTheme(THEMES, currentTheme());
                applyTheme(t);
                themeMode = 'random';
                print(`theme: ${t.id} (${t.label}) — just for now; 'theme ${t.id}' keeps it`);
                return;
            }
            const t = findTheme(a);
            if (!t) { print(`theme: unknown theme '${args[0]}' — try 'theme list'`, 'error'); return; }
            setTheme(t);
        },
    };

    commands.crt = {
        desc: 'toggle the CRT scanline effect',
        run: () => {
            document.body.classList.toggle('crt');
            const on = document.body.classList.contains('crt');
            try { localStorage.setItem('term-crt', on ? '1' : '0'); } catch (_) {}
            print('crt: ' + (on ? 'on' : 'off'));
        },
    };

    commands.echo = {
        desc: 'echo arguments back',
        usage: 'echo [text...]',
        // Strip only the command word, so inner spacing survives.
        run: ({ raw }) => print(raw.replace(/^\s*\S+\s?/, '')),
    };

    commands.cv = {
        desc: 'CV summary + link to the full CV',
        run: () => {
            print(CONFIG.cvSummary);
            print('');
            printLink('full CV → ', CONFIG.cvUrl, CONFIG.cvUrl);
            print('tip: `cd cv` or `./cv` opens it directly', 'muted');
        },
    };

    // `open <path>`: like the desktop "open" / xdg-open. Only symlinks lead
    // anywhere (the CV page); everything else gets a terminal-style hint.
    function openPath(cmdName, args) {
        if (!args.length) { print(`${cmdName}: missing operand`); return; }
        const target = args[0];
        const r = resolve(target);
        if (r.error) { print(`${cmdName}: ${target}: ${r.error}`); return; }
        if (r.node.type === 'link') { openLink(r.parts[r.parts.length - 1], r.node); return; }
        if (r.node.type === 'dir') { print(`${cmdName}: ${target}: Is a directory — try \`cd ${target}\``); return; }
        print(`${cmdName}: ${target}: no app to open this here — try \`cat ${target}\``);
    }

    commands.open = {
        desc: 'open a link (e.g. open cv)',
        usage: 'open <path>',
        run: ({ args }) => openPath('open', args),
    };

    commands['xdg-open'] = {
        desc: "alias for 'open'",
        usage: 'xdg-open <path>',
        run: ({ args }) => openPath('xdg-open', args),
    };

    // ----- legal: Offenlegung + Datenschutz -------------------------------
    // Single source for the terminal version. legal/index.html is a
    // hand-written duplicate (works without JS) — keep both in sync.
    const LEGAL = {
        offenlegung: {
            title: 'Offenlegung gem. § 25 MedienG',
            note: 'This page is in German because Austrian law requires it. '
                + 'Summary: this is the personal website of ' + CONFIG.name + '.',
            href: 'legal/#offenlegung',
            sections: [
                ['', [
                    'Medieninhaber : ' + CONFIG.name,
                    'Wohnort       : ' + CONFIG.wohnort,
                    'Kontakt       : ' + CONFIG.email,
                    'Zweck         : Persönliche Website zur Selbstdarstellung.',
                ]],
            ],
        },
        datenschutz: {
            title: 'Datenschutzerklärung',
            note: 'This page is in German because Austrian law requires it. '
                + 'Summary: no cookies, no tracking; GitHub Pages hosts the site '
                + 'and logs IP addresses; your theme setting stays in your browser.',
            href: 'legal/#datenschutz',
            sections: [
                ['Verantwortlicher', [
                    CONFIG.name + ', ' + CONFIG.email,
                ]],
                ['Hosting', [
                    'Diese Website wird über GitHub Pages bereitgestellt (GitHub Inc., USA).',
                    'GitHub verarbeitet beim Aufruf technisch notwendige Daten, insbesondere',
                    'die IP-Adresse, und speichert diese zu Sicherheitszwecken in Logs.',
                    'Rechtsgrundlage: Art 6 Abs 1 lit f DSGVO (berechtigtes Interesse an',
                    'einem sicheren und stabilen Betrieb). Die Übermittlung in die USA',
                    'erfolgt auf Grundlage des EU-US Data Privacy Framework, unter dem',
                    'GitHub zertifiziert ist.',
                ]],
                ['Cookies, Tracking, externe Inhalte', [
                    'Diese Website verwendet keine Cookies, kein Tracking, keine Analyse-',
                    'Tools und bindet keine Inhalte Dritter ein. Die Schriftart wird von',
                    'dieser Website selbst ausgeliefert; es besteht keine Verbindung zu Google.',
                ]],
                ['Lokale Einstellungen', [
                    'Das gewählte Farbschema und die CRT-Einstellung werden ausschließlich',
                    'im Browser der Besucherin bzw. des Besuchers gespeichert (localStorage)',
                    'und niemals übertragen. Dies ist technisch erforderlich, um die eigene',
                    'Einstellung zu merken.',
                ]],
                ['Kontakt per E-Mail', [
                    'Wenn Sie mir eine E-Mail schreiben, verwende ich Ihre Daten',
                    'ausschließlich zur Beantwortung Ihrer Anfrage.',
                ]],
                ['Ihre Rechte', [
                    'Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung',
                    'der Verarbeitung, Datenübertragbarkeit und Widerspruch. Wenden Sie sich',
                    'dazu an ' + CONFIG.email + '.',
                    'Sie haben außerdem das Recht, sich bei der Österreichischen',
                    'Datenschutzbehörde zu beschweren (dsb.gv.at).',
                ]],
                ['', ['Stand: Dezember 2026']],
            ],
        },
    };

    function printLegal(doc) {
        print(doc.title, 'accent');
        print(doc.note, 'muted');
        for (const [heading, lines] of doc.sections) {
            print('');
            if (heading) printParts([[heading, 'dir']]);
            print(lines.join('\n'));
        }
        print('');
        printLink('full page → ', doc.href, doc.href);
    }

    commands.impressum = {
        desc: 'Offenlegung gem. § 25 MedienG (legal notice)',
        run: () => printLegal(LEGAL.offenlegung),
    };
    commands.offenlegung = {
        desc: "alias for 'impressum'",
        run: () => printLegal(LEGAL.offenlegung),
    };
    commands.datenschutz = {
        desc: 'Datenschutzerklärung (privacy policy)',
        run: () => printLegal(LEGAL.datenschutz),
    };
    commands.privacy = {
        desc: "alias for 'datenschutz'",
        run: () => printLegal(LEGAL.datenschutz),
    };

    commands.man = {
        desc: 'fake manpage for a command',
        usage: 'man <command>',
        run: ({ args }) => {
            const name = args[0];
            if (!name) { print('What manual page do you want?'); return; }
            const c = commands[name];
            if (!c) { print(`No manual entry for ${name}`); return; }
            print('NAME');
            print(`    ${name} — ${c.desc}`);
            print('');
            print('SYNOPSIS');
            print(`    ${c.usage || name}`);
            print('');
            print('DESCRIPTION');
            print(`    ${c.desc}.`);
            if (Array.isArray(c.help)) for (const l of c.help) print('    ' + l);
            print('    See `help` for the full command list.');
        },
    };

    // --- easter eggs -------------------------------------------------------

    commands.sudo = {
        desc: 'pretend to be root',
        usage: 'sudo <command>',
        run: ({ args }) => {
            const rest = args.join(' ');
            if (rest === 'rm -rf /' || rest === 'rm -rf /*') {
                print('rm: it is dangerous to operate recursively on /');
                print('rm: removing /bin …');
                print('rm: removing /etc …');
                print('rm: removing /home …');
                print('rm: removing /usr …');
                print('rm: removing /var …');
                print('');
                print('*** kernel panic: VFS: Unable to mount root fs on unknown-block(0,0) ***', 'error');
                print('');
                print('Just kidding. Your filesystem is fine.', 'accent');
                return;
            }
            print('Permission denied: nice try.');
        },
    };

    // From .bashrc: alias please='sudo'
    commands.please = {
        desc: "alias for 'sudo' (manners matter)",
        usage: 'please <command>',
        run: (p) => commands.sudo.run(p),
    };

    commands.vim = {
        desc: 'open vim (jokingly)',
        run: () => {
            print('~');
            print('~  VIM - Vi IMproved');
            print('~');
            print('~  to exit:  type  :q<Enter>           — quit');
            print('~            type  :qa!<Enter>          — quit, discard changes');
            print('~            type  "how do I exit vim"  into a search engine,');
            print('~                                       like everyone else');
            print('');
            print('(this is a joke — you never actually entered vim.)', 'muted');
        },
    };

    commands.nano = {
        desc: 'open nano (jokingly)',
        run: () => {
            print('  GNU nano 6.0                  New Buffer');
            print('');
            print('  ^X Exit   ^O Write Out   ^W Where Is   ^K Cut');
            print('');
            print('(this is a joke — there is no buffer.)', 'muted');
        },
    };

    commands.exit   = { desc: 'close the session', run: () => doExit() };
    commands.logout = { desc: 'close the session', run: () => doExit() };

    // The classic Linux easter egg: `sl` for when you mistype `ls`.
    commands.sl = {
        desc: 'steam locomotive — the classic typo easter egg',
        run: () => {
            const train = [
                "      ====        ________                ___________ ",
                "  _D _|  |_______/        \\__I_I_____===__|_________| ",
                "   |(_)---  |   H\\________/ |   |        =|___ ___|   ",
                "   /     |  |   H  |  |     |   |         ||_| |_||   ",
                "  |      |  |   H  |__--------------------| [___] |   ",
                "  | ________|___H__/__|_____/[][]~\\_______|       |   ",
                "  |/ |   |-----------I_____I [][] []  D   |=======|__ ",
                "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
                " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
                "  \\_/      \\O=====O=====O=====O_/      \\_/            ",
            ];
            for (const row of train) print(row, 'accent');
        },
    };

    // ----- fastfetch -------------------------------------------------------
    // A fake system-info block: logo on the left, info rows on the right.
    // Reads CONFIG.logo / CONFIG.fetch if present, with safe fallbacks.
    const LOADED_AT = Date.now();

    const FALLBACK_LOGO = [
        '┌────────────────────┐',
        '│ $ whoami           │',
        '│ visitor            │',
        '│ $ _                │',
        '│                    │',
        '│                    │',
        '└─────────┬┬─────────┘',
        '          ││          ',
        '     ─────┴┴─────     ',
    ];

    function uptimeStr() {
        const mins = Math.floor((Date.now() - LOADED_AT) / 60000);
        const h = Math.floor(mins / 60), m = mins % 60;
        const mStr = m + (m === 1 ? ' min' : ' mins');
        return h ? `${h} hour${h === 1 ? '' : 's'}, ${mStr}` : mStr;
    }

    // Each info row is a printParts-style array of [text, cls] pieces.
    function fetchInfoRows() {
        const title = `${CONFIG.user}@${CONFIG.host}`;
        const rows = [
            [[title, 'ff-title']],
            [['-'.repeat(title.length), 'ff-sep']],
        ];
        const pairs = (Array.isArray(CONFIG.fetch) ? CONFIG.fetch : []).concat([
            ['Uptime', uptimeStr()],
            ['Theme', currentTheme().label + (themeMode === 'auto' ? ' (auto)' : '')],
            ['Resolution', `${window.innerWidth}x${window.innerHeight}`],
            ['Commands', String(Object.keys(commands).length)],
        ]);
        for (const [label, value] of pairs) {
            rows.push([[String(label), 'ff-label'], [': ' + String(value), '']]);
        }
        rows.push([]); // blank line before the palette, like fastfetch
        const palette = [];
        for (let i = 1; i <= 6; i++) palette.push(['███', 'ff-c' + i]);
        rows.push(palette);
        return rows;
    }

    function renderFetch() {
        const logo = Array.isArray(CONFIG.logo) && CONFIG.logo.length ? CONFIG.logo.map(String) : FALLBACK_LOGO;
        const info = fetchInfoRows();

        // Two columns in one flex box: the logo is its own <pre> with
        // line-height 1.56 (the font's block-glyph height) so the half-block rows (▄ ▀ █) touch without gaps;
        // the info rows keep the normal terminal line-height. When the box
        // is too narrow, flex-wrap drops the info below the logo (CSS).
        const box = document.createElement('div');
        box.className = 'ff';
        const art = document.createElement('pre');
        art.className = 'ff-logo';
        art.setAttribute('aria-hidden', 'true'); // decorative
        art.textContent = logo.join('\n');
        const col = document.createElement('div');
        col.className = 'ff-info';
        for (const row of info) col.appendChild(partsEl(row));
        box.appendChild(art);
        box.appendChild(col);
        scrollback.appendChild(box);
        scrollToBottom();
    }

    commands.fastfetch = {
        desc: 'show system info (fastfetch-style)',
        usage: 'fastfetch',
        run: () => renderFetch(),
    };

    commands.neofetch = {
        desc: "alias for 'fastfetch'",
        usage: 'neofetch',
        run: () => renderFetch(),
    };

    // ----- runner ----------------------------------------------------------
    function run(rawLine) {
        const parsed = parse(rawLine);
        if (!parsed.trimmed) return;
        const cmd = commands[parsed.name];
        if (!cmd) {
            // A path typed as a command (./cv, ~/cv, /home/<user>/cv) is
            // "run" like in bash: the cv symlink opens; nothing else is
            // executable here.
            const n = parsed.name;
            if (n.startsWith('./') || n.startsWith('~/') || n.startsWith('/')) {
                const r = resolve(n);
                if (r.error) print(`bash: ${n}: ${r.error}`);
                else if (r.node.type === 'link') openLink(r.parts[r.parts.length - 1], r.node);
                else if (r.node.type === 'dir') print(`bash: ${n}: Is a directory`);
                else print(`bash: ${n}: Permission denied`);
                return;
            }
            print(`${parsed.name}: command not found`);
            return;
        }
        try {
            cmd.run(parsed);
        } catch (err) {
            const msg = err && err.message ? err.message : String(err);
            print(`${parsed.name}: error: ${msg}`, 'error');
        }
    }

    // ----- exit / reconnect -----------------------------------------------
    function doExit() {
        print('logout');
        print('Connection to ' + CONFIG.host + ' closed.');
        dead = true;
        input.disabled = true;
        promptLine.classList.add('hidden');
        reconnect.classList.remove('hidden');
        scrollToBottom();
    }

    function reconnectSession() {
        dead = false;
        input.disabled = false;
        reconnect.classList.add('hidden');
        promptLine.classList.remove('hidden');
        print('');
        print('Reconnected.', 'accent');
        input.focus();
        syncCursor();
    }

    document.addEventListener('keydown', (e) => {
        if (dead) {
            // While dead, any keypress reconnects. Bound on document because
            // the input itself is disabled and not receiving keys.
            // Let modifier-only keys (e.g. Shift) not trigger reconnect.
            if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
            e.preventDefault();
            reconnectSession();
            return;
        }
        // Typing a printable key while focus is elsewhere (e.g. after
        // selecting scrollback text) sends it to the prompt, like a terminal.
        if (document.activeElement !== input && e.key.length === 1 &&
            !e.ctrlKey && !e.metaKey && !e.altKey) {
            input.focus();
        }
    });
    document.addEventListener('click', () => {
        if (dead) reconnectSession();
    });

    // ----- cursor + input sizing ------------------------------------------
    // The native caret is hidden in CSS; we render our own block cursor
    // absolutely positioned at `selectionStart * 1ch` inside #input-wrap.
    // The input is sized to (value.length + 1)ch so there's 1ch of room past
    // the last character. On narrow screens CSS caps it at the available
    // width and the input scrolls internally, so we subtract scrollLeft.
    function syncCursor() {
        const len = input.value.length;
        input.style.width = (len + 1) + 'ch';
        // rAF: scrollLeft is only up to date after the browser re-lays out.
        requestAnimationFrame(() => {
            const pos = input.selectionStart != null ? input.selectionStart : len;
            cursor.style.left = `calc(${pos}ch - ${input.scrollLeft}px)`;
        });
    }

    // Programmatic value setter for history nav / autocomplete. Critical: we
    // collapse the selection to the END of the value synchronously. Without
    // this, some browsers leave the whole value selected after `input.value =
    // ...`, so the user's first keystroke replaces the recalled command
    // instead of editing it.
    function setInputValue(v) {
        input.value = v;
        const end = input.value.length;
        try { input.setSelectionRange(end, end); } catch (_) {}
        syncCursor();
    }

    // Update cursor position on every event that can move the caret.
    input.addEventListener('input',  syncCursor);
    input.addEventListener('keyup',  syncCursor);
    input.addEventListener('click',  syncCursor);
    input.addEventListener('focus',  syncCursor);
    input.addEventListener('scroll', syncCursor);
    // selectionchange fires on caret moves (arrow keys, click, drag).
    document.addEventListener('selectionchange', () => {
        if (document.activeElement === input) syncCursor();
    });

    // ----- tab completion -------------------------------------------------
    function commonPrefix(list) {
        let p = list[0];
        for (const s of list) while (!s.startsWith(p)) p = p.slice(0, -1);
        return p;
    }

    function complete() {
        const v = input.value;
        const lead = v.match(/^\s*/)[0];
        const body = v.slice(lead.length);
        const sp = body.lastIndexOf(' ');

        // First word → complete against command names.
        if (sp === -1) {
            const matches = Object.keys(commands).filter(n => n.startsWith(body)).sort();
            if (matches.length === 1) {
                setInputValue(lead + matches[0] + ' ');
            } else if (matches.length > 1) {
                const cp = commonPrefix(matches);
                if (cp.length > body.length) { setInputValue(lead + cp); return; }
                echoCommand(v);
                print(matches.join('  '));
            }
            return;
        }

        const head = body.slice(0, sp + 1);
        const tok = body.slice(sp + 1);

        // `theme <partial>` → complete against theme names + subcommands.
        if (/^theme\s+$/.test(head)) {
            const names = THEMES.map(t => t.id).concat(['list', 'random', 'auto', 'shuffle']);
            const matches = names.filter(n => n.startsWith(tok.toLowerCase())).sort();
            if (matches.length === 1) {
                setInputValue(lead + head + matches[0] + ' ');
            } else if (matches.length > 1) {
                const cp = commonPrefix(matches);
                if (cp.length > tok.length) { setInputValue(lead + head + cp); return; }
                echoCommand(v);
                print(matches.join('  '));
            }
            return;
        }

        // Later words → complete against paths in the fake filesystem.
        const slash = tok.lastIndexOf('/');
        const dirPart = tok.slice(0, slash + 1);
        const base = tok.slice(slash + 1);
        const r = resolve(dirPart || '.');
        if (r.error || r.node.type !== 'dir') return;
        const matches = entries(r.node, base.startsWith('.')).filter(([n]) => n.startsWith(base));
        if (!matches.length) return;
        if (matches.length === 1) {
            const [n, node] = matches[0];
            setInputValue(lead + head + dirPart + n + (node.type === 'dir' ? '/' : ' '));
            return;
        }
        const cp = commonPrefix(matches.map(m => m[0]));
        if (cp.length > base.length) { setInputValue(lead + head + dirPart + cp); return; }
        echoCommand(v);
        const parts = [];
        matches.forEach(([n, node], i) => {
            if (i) parts.push(['  ', '']);
            parts.push(decorate(n, node));
        });
        printParts(parts);
    }

    // ----- key handling ---------------------------------------------------
    input.addEventListener('keydown', (e) => {
        if (dead) return;
        // Don't act on keys that are part of an IME composition (CJK input).
        if (e.isComposing) return;

        // Ctrl+L → clear, like a real shell.
        if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) {
            e.preventDefault();
            commands.clear.run({ name: 'clear', args: [], raw: '' });
            return;
        }

        // Ctrl+C → cancel current line. Echoes "<line>^C", clears, fresh prompt.
        if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
            // Don't override a real copy. Text selected inside the input isn't
            // reported by getSelection() in Firefox, so check both.
            if (input.selectionStart !== input.selectionEnd) return;
            if (window.getSelection && String(window.getSelection())) return;
            e.preventDefault();
            echoCommand(input.value + '^C');
            input.value = '';
            historyIdx = -1;
            liveDraft  = '';
            syncCursor();
            return;
        }

        if (e.key === 'Enter') {
            e.preventDefault();
            // Without this, `exit` sets dead=true and this same Enter event
            // then bubbles to the document "any key reconnects" handler.
            e.stopPropagation();
            const raw = input.value;
            echoCommand(raw);
            input.value = '';
            syncCursor();
            // Skip empties; dedupe only consecutive duplicates.
            const entry = raw.trim();
            if (entry && history[history.length - 1] !== entry) history.push(entry);
            historyIdx = -1;
            liveDraft  = '';
            run(raw);
            return;
        }

        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!history.length) return;
            if (historyIdx === -1) {
                liveDraft  = input.value;
                historyIdx = history.length - 1;
            } else if (historyIdx > 0) {
                historyIdx--;
            }
            setInputValue(history[historyIdx]);
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (historyIdx === -1) return;
            if (historyIdx < history.length - 1) {
                historyIdx++;
                setInputValue(history[historyIdx]);
            } else {
                historyIdx = -1;
                setInputValue(liveDraft);
            }
            return;
        }

        if (e.key === 'Tab') {
            e.preventDefault();
            complete();
            return;
        }
    });

    // Refocus the input on click anywhere — but don't break text selection.
    // We check on `click` (after mouseup) whether the user produced a non-empty
    // selection; if so they were copying, so leave focus alone.
    document.addEventListener('click', (e) => {
        if (dead) return;
        if (window.getSelection && String(window.getSelection()) !== '') return;
        // Allow native focus on real form controls / links.
        if (e.target.closest('a, button, input, textarea, select')) return;
        input.focus();
    });

    // Footer legal links: real hrefs (work without JS), but with JS they run
    // the matching command in the terminal as if it had been typed.
    // Modified clicks (new tab, etc.) keep the native link behaviour.
    const footer = document.getElementById('legal-footer');
    if (footer) footer.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-cmd]');
        if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        const cmd = a.getAttribute('data-cmd');
        if (!commands[cmd]) return;
        e.preventDefault();
        if (dead) reconnectSession();
        echoCommand(cmd);
        if (history[history.length - 1] !== cmd) history.push(cmd);
        historyIdx = -1;
        run(cmd);
        scrollToBottom();
        input.focus();
        syncCursor();
    });

    // ----- init -----------------------------------------------------------
    function banner() {
        renderFetch();
        print('');
        print('Type `help` for a list of commands, or `ls` to look around.');
        print('');
    }

    function init() {
        // Restore persisted preferences. localStorage can be disabled (Safari
        // private mode, embedded contexts) — swallow any error. The theme is
        // normally already applied by the inline script in <head>.
        const saved = savedTheme();
        if (saved) {
            themeMode = 'saved';
            applyTheme(saved);
        } else {
            // Auto: keep the <head> script's random pick if it matches the
            // system kind; otherwise (script missing/blocked) pick one now.
            themeMode = 'auto';
            const kind = systemKind();
            const cur = findTheme(document.documentElement.getAttribute('data-theme'));
            applyTheme(cur && cur.light === (kind === 'light') ? cur : pickTheme(themesOfKind(kind)));
        }
        try {
            const c = localStorage.getItem('term-crt');
            if (c === '0') document.body.classList.remove('crt');
        } catch (_) {}

        // Follow the system dark/light switch while in auto mode.
        try {
            const mq = window.matchMedia(SCHEME_QUERY);
            const onScheme = () => {
                if (themeMode !== 'auto') return;
                applyTheme(pickTheme(themesOfKind(systemKind()), currentTheme()));
            };
            if (mq.addEventListener) mq.addEventListener('change', onScheme);
            else if (mq.addListener) mq.addListener(onScheme);
        } catch (_) {}

        refreshPrompt();
        banner();
        syncCursor();
        input.focus();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
