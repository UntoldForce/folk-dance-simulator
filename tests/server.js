// The website, for the browser tests and the tools that draw the page: this folder, served from this computer, the way GitHub serves it.
//   const { url, close } = await require('./server')();          the page as it is
//   require('./server')({ page: () => text })                    another page in its place ({ '/a': …, '/b': … }: several, by address). Its parts still come from parts/.
// (Only the page, its parts and what the installed app needs: everything else is "not found", so a missing file shows.)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const KINDS = { '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
module.exports = async ({ page, on = () => {} } = {}) => {
  const server = require('http').createServer((req, res) => {
    const at = decodeURIComponent(req.url.split(/[?#]/)[0]); let file = null, body = null;
    if (/^\/(?:parts\/[\w-]+\.js|sw\.js|manifest\.webmanifest|app\/[\w-]+\.png)$/.test(at)) file = path.join(root, at); else if (page && typeof page === 'object' && page[at]) body = page[at]; else if (/^\/(index\.html)?$/.test(at)) body = typeof page === 'function' ? page(req) : fs.readFileSync(path.join(root, 'index.html'));
    if (on(req, res) === false) return; if (file && fs.existsSync(file)) body = fs.readFileSync(file); if (body == null) { res.statusCode = 404; res.end('Not found'); return; }
    res.setHeader('content-type', KINDS[file ? path.extname(file) : '.html']); res.end(body);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close(), server };
};
