import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const CRITICAL_FILES = [
  'index.html',
  'src/main.jsx',
  'src/App.jsx',
  'src/components/common/ErrorBoundary.jsx',
  'src/components/common/Loading.jsx',
  'src/components/common/Logo.jsx',
  'src/pages/auth/Login.jsx',
  'src/pages/auth/ForgotPassword.jsx',
  'src/pages/auth/ResetPassword.jsx',
  'src/pages/auth/Unauthorized.jsx',
];

const ALWAYS_KEEP_AT_RULES = new Set(['keyframes', '-webkit-keyframes', 'font-face', 'charset', 'property']);
const IGNORED_MODIFIER_CLASSES = new Set(['dark', 'group', 'peer']);

function collectCriticalTokens(rootDir) {
  const tokens = new Set(['dark', 'font-sans', 'antialiased', 'transition-colors', 'duration-200', 'opacity-100', 'opacity-0']);
  for (const relPath of CRITICAL_FILES) {
    const absPath = path.join(rootDir, relPath);
    if (!fs.existsSync(absPath)) continue;
    const content = fs.readFileSync(absPath, 'utf8');
    // Only extract tokens from string/template literals so JS identifiers do not bloat CSS
    for (const pattern of [/'((?:\\.|[^'\\])*)'/g, /"((?:\\.|[^"\\])*)"/g, /`((?:\\.|[^`\\])*)`/g]) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const inner = match[1].replace(/\$\{|\}/g, ' ');
        for (const word of inner.split(/[\s?:()]+/)) {
          if (word && word.length <= 80) {
            tokens.add(word);
          }
        }
      }
    }
  }
  return tokens;
}

function splitSelectors(selectorText) {
  const parts = [];
  let depth = 0;
  let inBracket = false;
  let current = '';
  for (let i = 0; i < selectorText.length; i++) {
    const ch = selectorText[i];
    if (ch === '[' && selectorText[i - 1] !== '\\') inBracket = true;
    else if (ch === ']' && selectorText[i - 1] !== '\\') inBracket = false;
    else if (!inBracket) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        if (current.trim()) parts.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function extractClassNames(singleSelector) {
  const classes = [];
  const regex = /\.((?:\\.|[^.\s,:+>~[\]()])+)/g;
  let match;
  while ((match = regex.exec(singleSelector)) !== null) {
    classes.push(match[1].replace(/\\(.)/g, '$1'));
  }
  return classes;
}

function shouldKeepSelector(singleSelector, tokens) {
  if (
    singleSelector.includes('.mpx-') ||
    singleSelector.includes('.floating-') ||
    singleSelector.includes('.sk-')
  ) {
    return true;
  }
  const classNames = extractClassNames(singleSelector);
  if (classNames.length === 0) {
    return true;
  }
  return classNames.every((cls) => {
    if (IGNORED_MODIFIER_CLASSES.has(cls) || cls.startsWith('group/') || cls.startsWith('peer/')) {
      return true;
    }
    return tokens.has(cls);
  });
}

function pruneNode(node, tokens) {
  if (node.type === 'atrule') {
    const name = (node.name || '').toLowerCase();
    if (ALWAYS_KEEP_AT_RULES.has(name)) return true;
    if (node.nodes && node.nodes.length > 0) {
      node.nodes = node.nodes.filter((child) => pruneNode(child, tokens));
      return node.nodes.length > 0;
    }
    return false;
  }
  if (node.type === 'rule') {
    const kept = splitSelectors(node.selector).filter((s) => shouldKeepSelector(s, tokens));
    if (kept.length === 0) return false;
    node.selector = kept.join(',');
    return true;
  }
  return false;
}

/**
 * Vite build plugin that inlines the critical preflight + unauthenticated route CSS
 * and loads the full stylesheet non-render-blocking via meta tag.
 * Uses writeBundle (post-write) to reliably patch after Vite has emitted all assets.
 */
export function criticalCssPlugin(rootDir) {
  let criticalCssStr = '';

  return {
    name: 'mpx-critical-css',
    apply: 'build',
    enforce: 'post',

    // Step 1: Extract critical CSS from the bundle during generation
    generateBundle(_opts, bundle) {
      const cssAsset = Object.values(bundle).find(
        (item) => item.type === 'asset' && item.fileName.endsWith('.css')
      );
      if (!cssAsset) return;

      const tokens = collectCriticalTokens(rootDir);
      const parsed = postcss.parse(String(cssAsset.source));
      parsed.nodes = parsed.nodes.filter((node) => pruneNode(node, tokens));
      criticalCssStr = parsed.toString();
    },

    // Step 2: After Vite writes dist/index.html, patch it directly on disk
    writeBundle(opts) {
      if (!criticalCssStr) return;

      const outDir = opts.dir || path.join(rootDir, 'dist');
      const htmlPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(htmlPath)) return;

      let html = fs.readFileSync(htmlPath, 'utf8');

      // Insert inline critical CSS before </head>
      const styleTag = `<style id="critical-css">${criticalCssStr}</style>`;
      html = html.replace('</head>', `  ${styleTag}\n  </head>`);

      // Defer the full CSS link: ANY <link rel="stylesheet" ... /assets/...css...>
      // Vite emits: <link rel="stylesheet" crossorigin href="/assets/index-XYZ.css">
      html = html.replace(
        /<link\b([^>]*?)rel="stylesheet"([^>]*?)href="([^"]*\/assets\/[^"]+\.css)"([^>]*)>/gi,
        (match, pre, mid, href, post) => {
          const attrs = (pre + mid + post).trim();
          return `<meta name="mpx-app-css" content="${href}">\n    <noscript><link rel="stylesheet" ${attrs} href="${href}"></noscript>`;
        }
      );

      fs.writeFileSync(htmlPath, html, 'utf8');
      console.log('[mpx-critical-css] ✓ Patched dist/index.html — CSS deferred, critical CSS inlined');
    },
  };
}

export default criticalCssPlugin;
